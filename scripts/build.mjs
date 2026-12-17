import { build } from "vite";
import { createHash } from "node:crypto";
import {
  cpSync,
  readdirSync,
  rmSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import "./networks.mjs";
// Keep the canonical runtime for discovery, but load one immutable module tree per build.
const base = process.env.DOORCHAIN_CLOUD ? "dist/public/" : "dist/";
function fingerprint(dir) {
  const hash = createHash("sha256");
  const files = readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile())
    .map((f) => f.parentPath + "/" + f.name)
    .sort();
  for (const file of files)
    hash
      .update(file.slice(dir.length))
      .update("\0")
      .update(readFileSync(file))
      .update("\0");
  return "runtime-" + hash.digest("hex").slice(0, 16);
}
const runtime = fingerprint(base + "planner/runtime");
await build({
  build: {
    outDir: "dist/ui",
    lib: {
      entry: "src/app.tsx",
      formats: ["es"],
      fileName: () => "app.js",
      cssFileName: "app",
    },
  },
  define: {
    "import.meta.env.VITE_RUNTIME_PATH": JSON.stringify("/" + runtime),
    "process.env.NODE_ENV": '"production"',
  },
});
const icon = encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 39 38"><rect width="39" height="38" rx="8" fill="#005b51"/><path d="M5 33V15a10 10 0 0120 0v18M15 33V24a9 9 0 0118 0v9" stroke="white" stroke-width="4" fill="none"/></svg>',
);
for (const role of ["planner", "transit", "venue"]) {
  const dir = base + role;
  if (fingerprint(dir + "/runtime") !== runtime)
    throw Error("Inconsistent runtime across sites");
  cpSync(dir + "/runtime", dir + "/" + runtime, { recursive: true });
  const frame = dir + "/bridge/action-bridge.html";
  writeFileSync(
    frame,
    readFileSync(frame, "utf8").replaceAll(
      "../runtime/",
      "../" + runtime + "/",
    ),
  );
  cpSync("dist/ui", dir, { recursive: true });
  const html = readFileSync(dir + "/index.html", "utf8")
    .replaceAll("/runtime/", "/" + runtime + "/")
    .replace(
      '<link rel="icon" href="data:," />',
      '<link rel="icon" href="data:image/svg+xml,' + icon + '">',
    )
    .replace(
      "</head>",
      '<script>try{const t=localStorage.getItem("dc-theme");if(t==="dark"||t==="light")document.documentElement.dataset.theme=t}catch{}</script><link rel="stylesheet" href="/app.css"></head>',
    )
    .replace(
      "<body>",
      '<body><div id="root"></div><script type="module">import {config} from "/config.js";window.doorchain=config;import("/app.js")</script>',
    );
  writeFileSync(dir + "/index.html", html);
  if (role !== "planner") continue;
  if (!process.env.DOORCHAIN_CLOUD && process.env.LOCAL_STUDY === "1") {
    cpSync("agents/study.html", dir + "/study.html");
    cpSync("study/tasks.mjs", dir + "/tasks.mjs");
  } else {
    for (const asset of ["study.html", "tasks.mjs"])
      rmSync(dir + "/" + asset, { force: true });
  }
}
