import http from "node:http";
import fs from "node:fs/promises";
import path from "node:path";
export async function host(role, port, api, hostname = "127.0.0.1") {
  const root = path.resolve("dist", role);
  const server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url, "http://localhost");
      if (url.pathname.startsWith("/api/")) {
        await api(req, res, url);
        return;
      }
      const file = path.resolve(
        root,
        "." + (url.pathname === "/" ? "/index.html" : url.pathname),
      );
      if (!file.startsWith(root + path.sep)) throw Error();
      const content = await fs.readFile(file);
      res.setHeader("Access-Control-Allow-Origin", "*");
      res.setHeader(
        "Content-Type",
        {
          ".js": "text/javascript",
          ".mjs": "text/javascript",
          ".json": "application/json",
          ".html": "text/html",
          ".css": "text/css",
        }[path.extname(file)] || "application/octet-stream",
      );
      res.end(content);
    } catch {
      res.writeHead(404);
      res.end("Unavailable");
    }
  });
  await new Promise((resolve, reject) =>
    server.once("error", reject).listen(port, hostname, resolve),
  );
  return server;
}
