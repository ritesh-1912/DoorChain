import { relative } from "node:path";
import { fileURLToPath } from "node:url";
// Compare the actual production files, including the full vendored runtime.
import { readdir, readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { config } from "../dist/public/planner/config.js";
import { setTimeout as delay } from "node:timers/promises";
const origins = Object.entries(config.origins);
assert.equal(new Set(Object.values(config.origins)).size, 3);
for (const [role, origin] of origins) {
  assert.equal(
    origin,
    "https://doorchain-" + role + ".doorchain-1912.workers.dev",
  );
  const root = new URL("../dist/public/" + role + "/", import.meta.url);
  const files = (
    await readdir(root, { recursive: true, withFileTypes: true })
  ).filter((f) => f.isFile());
  assert.ok(files.length > 0);
  let done = 0;
  async function verify(file) {
    const disk = file.parentPath + "/" + file.name;
    const name = relative(fileURLToPath(root), disk);
    const url = origin + "/" + (name === "index.html" ? "" : name);
    const bytes = await readFile(disk);
    for (let i = 0; i < 3; i++) {
      try {
        const res = await fetch(url, {
          redirect: "error",
          cache: "no-store",
          signal: AbortSignal.timeout(15000),
        });
        assert.equal(res.status, 200, url + " HTTP " + res.status);
        assert.ok(
          bytes.equals(Buffer.from(await res.arrayBuffer())),
          url + " differs from build",
        );
        done++;
        return;
      } catch (e) {
        if (i === 2) throw e;
        await delay(2000);
      }
    }
  }
  for (let i = 0; i < files.length; i += 4)
    await Promise.all(files.slice(i, i + 4).map(verify));
  console.log(
    "PASS",
    role,
    done,
    "published files identical to local production build",
  );
}
