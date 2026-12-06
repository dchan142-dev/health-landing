import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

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

const origin = (process.env.APP_ORIGIN || "https://health-decoder.com").replace(/\/$/, "");
const exportKey = process.env.ADMIN_EXPORT_KEY;
const adminEmail = process.env.ADMIN_EMAIL;
const adminPassword = process.env.ADMIN_PASSWORD;
const days = Number(process.env.ARCHIVE_DAYS || 30);
const stamp = new Date().toISOString().slice(0, 10);
const outDir = process.env.ARCHIVE_DIR || join("archives", `reels-v1-${stamp}`);
const pdfDir = join(outDir, "pdfs");
let sessionCookie = "";

const TEST_PATTERN = /(test|測試|demo|example\.test|qq\.com|dummy|fake)/i;

function isSuspectedTestRecord(record) {
  return TEST_PATTERN.test(record?.name || "") || TEST_PATTERN.test(record?.submission_id || "");
}

async function loginWithEmail() {
  const res = await fetch(`${origin}/api/health-intake/auth/sign-in/email`, {
    method: "POST",
    headers: { "content-type": "application/json", origin },
    body: JSON.stringify({ email: adminEmail, password: adminPassword }),
  });
  if (!res.ok) {
    throw new Error(`管理員登入失敗 (${res.status})，請檢查 ADMIN_EMAIL 與 ADMIN_PASSWORD。`);
  }
  const cookies = typeof res.headers.getSetCookie === "function"
    ? res.headers.getSetCookie()
    : [res.headers.get("set-cookie")].filter(Boolean);
  sessionCookie = cookies.map(c => c.split(";")[0]).join("; ");
  if (!sessionCookie) throw new Error("登入成功但未取得 Session Cookie。");
}

async function fetchAdmin(path) {
  const headers = exportKey
    ? { authorization: `Bearer ${exportKey}` }
    : { cookie: sessionCookie };
  const response = await fetch(`${origin}${path}`, { headers });
  if (!response.ok) {
    throw new Error(`Admin API failed (${response.status}) for ${path}`);
  }
  return response;
}

async function main() {
  if (!exportKey && (!adminEmail || !adminPassword)) {
    console.error("請於 .env.local 設定 ADMIN_EXPORT_KEY，或者設定 ADMIN_EMAIL 與 ADMIN_PASSWORD。");
    process.exit(1);
  }
  if (!exportKey) {
    await loginWithEmail();
  }

  await mkdir(pdfDir, { recursive: true });

  console.log(`正在從 ${origin} 匯出 Reels V1 資料至 ${outDir} ...`);

  const [jsonRes, csvRes, funnelJsonRes, funnelCsvRes] = await Promise.all([
    fetchAdmin("/api/export?format=json"),
    fetchAdmin("/api/export"),
    fetchAdmin(`/api/admin/funnel-stats?days=${days}`),
    fetchAdmin(`/api/admin/funnel-stats?days=${days}&format=csv`),
  ]);

  const { records = [] } = await jsonRes.json();
  const csvBuffer = Buffer.from(await csvRes.arrayBuffer());
  const funnelJson = await funnelJsonRes.json();
  const funnelCsvBuffer = Buffer.from(await funnelCsvRes.arrayBuffer());

  await Promise.all([
    writeFile(join(outDir, "records-summary.json"), JSON.stringify(records, null, 2)),
    writeFile(join(outDir, "submissions.csv"), csvBuffer),
    writeFile(join(outDir, `funnel-stats-${days}d.json`), JSON.stringify(funnelJson, null, 2)),
    writeFile(join(outDir, `funnel-stats-${days}d.csv`), funnelCsvBuffer),
  ]);

  let pdfCount = 0;
  const suspectedTests = [];
  for (const record of records) {
    if (isSuspectedTestRecord(record)) {
      suspectedTests.push({
        submission_id: record.submission_id,
        name: record.name,
        submitted_at: record.submitted_at,
        event_type: record.event_type,
      });
    }
    if (!record.report_url) continue;
    const pdfRes = await fetchAdmin(`/api/report-pdf?id=${encodeURIComponent(record.submission_id)}`);
    const pdfBytes = Buffer.from(await pdfRes.arrayBuffer());
    const safeName = String(record.name || "user").replace(/[^\p{L}\p{N}_-]+/gu, "_").slice(0, 32);
    const filename = `${record.submission_id.slice(0, 8)}-${safeName}.pdf`;
    await writeFile(join(pdfDir, filename), pdfBytes);
    pdfCount += 1;
  }

  console.log(`匯出完成！`);
  console.log(`- 問卷紀錄總數：${records.length} 筆（已儲存至 submissions.csv）`);
  console.log(`- 已下載客人 PDF 報告：${pdfCount} 份（已儲存至 ${pdfDir}）`);
  console.log(`- 近 ${days} 日漏斗統計：已儲存至 funnel-stats-${days}d.json / .csv`);

  if (suspectedTests.length) {
    console.log(`\n偵測到 ${suspectedTests.length} 筆疑似測試紀錄（供核對後刪除）：`);
    console.table(suspectedTests);
    await writeFile(join(outDir, "suspected-test-records.json"), JSON.stringify(suspectedTests, null, 2));
  } else {
    console.log("\n未偵測到明顯關鍵字（test/測試/example.test）的測試紀錄。");
  }
}

main().catch((error) => {
  console.error("匯出失敗：", error.message);
  process.exit(1);
});
