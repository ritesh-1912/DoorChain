"""Rebuild bounded OSM footway graphs from local exports. See data/README.md."""
import json
import math
import sys
from pathlib import Path

import networkx as nx
from shapely.geometry import Point, LineString

source = Path(sys.argv[1])
# MTA street exits and OSM venue-frontage anchors, in latitude/longitude.
areas = {
    "124": ({"EL237": (40.7735889, -73.9820215), "EL238": (40.7737597, -73.9824364)},
            {"studio": (40.7730024, -73.982481), "lobby": (40.7724983, -73.9832136)}),
    "120": ({"house": (40.7940752, -73.9722294)},
            {"sharp": (40.7939619, -73.9726618), "thalia": (40.7941015, -73.9728744)}),
    "123": ({"house": (40.7791489, -73.9818312)}, {"beacon": (40.7804903, -73.9811314)}),
    "634": ({"EL298": (40.7401896, -73.9860916), "EL299": (40.7403755, -73.986545)},
            {"poster": (40.743354, -73.993511)}),
}


def load(name):
    return json.loads((source / (name + ".json")).read_text())


def xy(p):
    return (p[1] * 84300, p[0] * 111100)


def blocked(t):
    return (t.get("access") in ("no", "private", "customers", "permit")
            or t.get("foot") in ("no", "private") or t.get("wheelchair") == "no"
            or t.get("kerb") == "raised" or t.get("barrier") not in (None, "kerb", "bollard")
            or t.get("surface") in ("sand", "mud", "gravel", "cobblestone")
            or t.get("conveying") or t.get("construction")
            or t.get("crossing") == "no" or t.get("oneway:foot") in ("yes","-1"))


def compile_area(stop, exits, doors):
    objects = load(stop)["elements"]
    surveys = load(stop + "r")
    nodes = {r["id"]: (r["lat"], r["lon"]) for r in objects if r["type"] == "node"}
    tags = {r["id"]: r.get("tags", {}) for r in objects if r["type"] == "node"}
    ways = {r["id"]: r for r in objects if r["type"] == "way" and "highway" in r.get("tags", {})}
    roads = {}
    for w in ways.values():
        t = w["tags"]
        if t["highway"] in ("trunk","primary_link","secondary_link","primary","secondary","tertiary","residential","unclassified","service","living_street"):
            for v in w["nodes"]:
                roads[v] = t.get("name", "Service road")
    graph = nx.Graph()
    for key, w in ways.items():
        t = w["tags"]
        if (t["highway"] not in ("footway", "pedestrian", "path") or t.get("area") == "yes"
                or t.get("level", "0") != "0" or t.get("indoor") == "yes" or blocked(t)):
            continue
        for a, b in zip(w["nodes"], w["nodes"][1:]):
            if blocked(tags[a]) or blocked(tags[b]):
                continue
            graph.add_edge(a,b,way=key,weight=math.dist(xy(nodes[a]), xy(nodes[b])))

    anchors = {}
    for label, pt in {**exits, **doors}.items():
        if label in exits:
            assert any(r["gtfs_stop_id"] == stop and r["exit_allowed"] == "YES"
                       and r["entrance_type"] == ("Station House" if label=="house" else "Elevator")
                       and math.dist(xy(pt),xy((float(r["entrance_latitude"]),float(r["entrance_longitude"])))) < 1
                       for r in load("exits"))
        point = Point(xy(pt))
        options = []
        for a,b,key in graph.edges(data="way"):
            if ways[key]["tags"].get("footway") == "crossing":
                continue
            line = LineString([xy(nodes[a]), xy(nodes[b])])
            proj = line.interpolate(line.project(point))
            options.append((point.distance(proj),a,b,key,proj))
        distance,a,b,key,proj = min(options)
        assert distance <= 12, label
        v = min((a,b),key=lambda i:proj.distance(Point(xy(nodes[i]))))
        if proj.distance(Point(xy(nodes[v]))) > .6:
            v = -1-len(anchors)
            nodes[v] = (round(proj.y/111100,7), round(proj.x/84300,7))
            tags[v] = {}
            graph.remove_edge(a,b)
            for i in (a,b):
                graph.add_edge(i,v,way=key,weight=math.dist(xy(nodes[i]),xy(nodes[v])))
        anchors[label] = {"node":v,"gap":round(math.dist(xy(nodes[v]),xy(pt)),1),"point":pt}

    # Keep local alternatives within a 180 m detour budget around any shortest path.
    lengths = {k:nx.single_source_dijkstra_path_length(graph,a["node"]) for k,a in anchors.items()}
    keep = set()
    for start in exits:
        for end in doors:
            shortest = lengths[start][anchors[end]["node"]]
            keep.update(v for v,d in lengths[start].items() if d+lengths[end][v]<=shortest+180)
    graph = graph.subgraph(keep)
    crossings = {}
    paths = {}
    for key in set(k for _,_,k in graph.edges(data="way")):
        w = ways[key]
        t = w["tags"]
        if t.get("footway") != "crossing":
            paths[key] = [t.get("name") or t.get("footway") or "path", t.get("incline"), t.get("surface")]
            continue
        # One OSM way can wrap an entire intersection. Split at each path junction.
        start = 0
        for index,v in enumerate(w["nodes"][1:],1):
            if index<len(w["nodes"])-1 and v in graph and graph.degree[v]==2:
                continue
            part=w["nodes"][start:index+1]
            start=index
            segment=str(key)+"-"+str(index)
            if not all(graph.has_edge(a,b) and graph[a][b]["way"]==key for a,b in zip(part,part[1:])):
                continue
            for a,b in zip(part,part[1:]):
                graph[a][b]["way"]=segment
            ends = []
            for v in (part[0],part[-1]):
                gap,ramp = min(((math.dist(xy(nodes[v]),xy(r["the_geom"]["coordinates"][::-1])),r)
                               for r in surveys),key=lambda pair: pair[0])
                evidence = [ramp["rampid"],ramp.get("geocyclora","")[:4],round(gap,1)] if gap<=5 else None
                ends.append([tags[v].get("kerb","unknown"), evidence])
            names = list(dict.fromkeys(roads[v] for v in part if v in roads))
            crossings[segment] = {"way":key,"road":" / ".join(names) or "Unnamed crossing",
                              "type":t.get("crossing","unknown"),"ends":ends}
    return {"anchors":anchors,"points":{k:nodes[k] for k in graph},
            "edges":[[a,b,k] for a,b,k in graph.edges(data="way")],
            "paths":paths,"crossings":crossings}


if __name__ == "__main__":
    result = {k: compile_area(k,*v) for k,v in areas.items()}
    Path("data/streets.json").write_text(json.dumps(result,separators=(",",":"))+"\n")
