import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import pg from "pg";

async function loadLocalEnv() {
  for (const file of [".env.local", ".env"]) {
    if (!existsSync(file)) continue;
    const raw = await readFile(file, "utf8");
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eq = trimmed.indexOf("=");
      if (eq <= 0) continue;
      const key = trimmed.slice(0, eq).trim();
      let val = trimmed.slice(eq + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      if (!process.env[key]) process.env[key] = val;
    }
  }
}

await loadLocalEnv();

const args = process.argv.slice(2);
const confirmDelete = args.includes("--confirm-delete");
const idsArg = args.find(a => a.startsWith("--ids="))?.slice(6);
const fileArg = args.find(a => a.startsWith("--from-file="))?.slice(12);
const resetFunnel = args.includes("--reset-v1-funnel");
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function collectIds() {
  const list = [];
  if (idsArg) {
    list.push(...idsArg.split(",").map(s => s.trim()).filter(Boolean));
  }
  if (fileArg) {
    const raw = JSON.parse(await readFile(fileArg, "utf8"));
    for (const item of raw) {
      if (typeof item === "string") list.push(item);
      else if (item?.submission_id) list.push(item.submission_id);
    }
  }
  return [...new Set(list.map(id => id.toLowerCase()))].filter(id => UUID.test(id));
}

async function main() {
  const { DATABASE_URL } = process.env;
  if (!DATABASE_URL) {
    console.error("請先設定 DATABASE_URL 環境變數。");
    process.exit(1);
  }
  const ids = await collectIds();
  if (!ids.length && !resetFunnel) {
    console.error("請提供 --ids=<uuid1,uuid2> 或 --from-file=archives/.../suspected-test-records.json（或 --reset-v1-funnel）。");
    process.exit(1);
  }

  const pool = new pg.Pool({ connectionString: DATABASE_URL, max: 2 });
  try {
    if (ids.length) {
      const { rows } = await pool.query(
        "SELECT id, event_rank, client_submitted_at FROM hd_reels_submissions WHERE id = ANY($1::uuid[])",
        [ids],
      );
      console.log(`比對到 ${rows.length} 筆待刪除問卷紀錄：`);
      console.table(rows);
      if (confirmDelete && rows.length) {
        const res = await pool.query("DELETE FROM hd_reels_submissions WHERE id = ANY($1::uuid[])", [ids]);
        console.log(`已刪除 ${res.rowCount} 筆測試問卷紀錄。`);
      }
    }
    if (resetFunnel) {
      const { rows: [cnt] } = await pool.query("SELECT COUNT(*) AS total FROM hd_reels_funnel_events");
      console.log(`現有漏斗事件總數：${cnt.total} 筆`);
      if (confirmDelete) {
        await pool.query("TRUNCATE TABLE hd_reels_funnel_events");
        console.log("已清空 V1 漏斗統計表（hd_reels_funnel_events），準備以 V2 全新累計。");
      }
    }
    if (!confirmDelete) {
      console.log("\n（Dry-run 預覽模式，未作任何刪除。確認無誤請加上 --confirm-delete 再執行。）");
    }
  } finally {
    await pool.end();
  }
}

main().catch((error) => {
  console.error("執行失敗：", error.message);
  process.exit(1);
});
