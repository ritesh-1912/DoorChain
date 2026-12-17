import { build } from "vite";
import { cpSync, rmSync, readFileSync, writeFileSync } from "node:fs";
import "./networks.mjs";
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
  define: { "process.env.NODE_ENV": '"production"' },
});
for (const role of ["planner", "transit", "venue"]) {
  const dir = (process.env.DOORCHAIN_CLOUD ? "dist/public/" : "dist/") + role;
  cpSync("dist/ui", dir, { recursive: true });
  const html = readFileSync(dir + "/index.html", "utf8")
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
