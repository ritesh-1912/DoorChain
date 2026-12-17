import { DurableObject } from "cloudflare:workers";
import { serve } from "./worker.js";
export { default } from "./worker.js";

// A single object serializes edits. No await between revision check and write.
export class Policies extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    const sql = ctx.storage.sql;
    sql.exec(
      "CREATE TABLE IF NOT EXISTS policies(id TEXT PRIMARY KEY, expires INTEGER, policy TEXT)",
    );
    this.store = {
      get size() {
        return sql.exec("SELECT count(*) AS n FROM policies").one().n;
      },
      get(id) {
        const row = sql
          .exec("SELECT policy FROM policies WHERE id=?", id)
          .toArray()[0];
        return row && JSON.parse(row.policy);
      },
      set(id, policy) {
        sql.exec(
          "INSERT OR REPLACE INTO policies VALUES (?,?,?)",
          id,
          policy.expires,
          JSON.stringify(policy),
        );
        ctx.storage.setAlarm(Date.now() + 60000);
      },
    };
  }
  async alarm() {
    const sql = this.ctx.storage.sql;
    sql.exec("DELETE FROM policies WHERE expires<=?", Date.now());
    if (this.store.size) await this.ctx.storage.setAlarm(Date.now() + 60000);
  }
  async fetch(request) {
    this.ctx.storage.sql.exec(
      "DELETE FROM policies WHERE expires<=?",
      Date.now(),
    );
    return serve(request, this.env, this.store);
  }
}
