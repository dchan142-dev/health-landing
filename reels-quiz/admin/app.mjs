const status = document.querySelector("#status");
const signIn = document.querySelector("#sign-in");
const signInForm = signIn.querySelector("form");
const signInButton = signInForm.querySelector("button");
const refresh = document.querySelector("#refresh");
const downloadCsv = document.querySelector("#download-csv");
const table = document.querySelector("#table");
const recordsList = document.querySelector("#records");
const search = document.querySelector("#record-search");
const reelFilter = document.querySelector("#record-reel-filter");
const searchWrap = document.querySelector("#search-wrap");
const funnel = document.querySelector("#funnel-analytics-card");
const funnelDays = document.querySelector("#funnel-days-select");
const funnelDay = document.querySelector("#funnel-day-select");
const funnelAxis = document.querySelector("#funnel-axis-select");
const funnelDates = document.querySelector("#funnel-custom-dates");
const funnelFrom = document.querySelector("#funnel-from-date");
const funnelTo = document.querySelector("#funnel-to-date");
const funnelStatus = document.querySelector("#funnel-summary-text");
const funnelStages = document.querySelector("#funnel-stages-list");
const funnelBreakdown = document.querySelector("#funnel-day-axis-tbody");
const funnelReelBreakdown = document.querySelector("#funnel-reel-tbody");
const funnelV2Events = document.querySelector("#funnel-v2-events-tbody");
const downloadFunnel = document.querySelector("#funnel-export-csv-btn");
const countFormat = new Intl.NumberFormat("zh-HK");
let funnelRequest;
for (let day = 1; day <= 30; day++) {
  const code = String(day).padStart(2, "0");
  funnelDay.add(new Option(`Day ${code}`, code));
}
let records = [];
const timestamp = new Intl.DateTimeFormat("zh-HK", {
  dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Hong_Kong",
});
const progressLabels = {
  booking_intent: "已記錄預約意向",
  quiz_unlocked: "已解鎖報告",
  triage_aborted_level1: "已顯示安全提醒",
};

function cell(row, label, content) {
  const td = row.insertCell();
  td.dataset.label = label;
  if (content instanceof Node) td.append(content);
  else td.textContent = content;
}

function recordRow(record) {
  const row = document.createElement("tr");
  const submitted = new Date(record.submitted_at);
  cell(row, "提交時間", Number.isFinite(submitted.getTime()) ? timestamp.format(submitted) : "—");

  const nameCell = document.createElement("div");
  nameCell.className = "hd-cell-stack";
  const nameText = document.createElement("span");
  nameText.textContent = record.name || "—";
  nameCell.append(nameText);
  if (record.reel_id) {
    const reelBadge = document.createElement("span");
    reelBadge.className = "hd-badge hd-badge-reel";
    reelBadge.textContent = record.reel_id;
    nameCell.append(reelBadge);
  }
  cell(row, "稱呼／來源", nameCell);

  const statusCell = document.createElement("div");
  statusCell.className = "hd-cell-stack";
  const statusText = document.createElement("span");
  statusText.textContent = progressLabels[record.event_type] || "—";
  statusCell.append(statusText);
  if (record.blood_thinner) {
    const medBadge = document.createElement("span");
    medBadge.className = "hd-badge hd-badge-warn";
    medBadge.textContent = "薄血藥";
    statusCell.append(medBadge);
  }
  if (record.is_low_signal) {
    const lowBadge = document.createElement("span");
    lowBadge.className = "hd-badge hd-badge-muted";
    lowBadge.textContent = "低訊號";
    statusCell.append(lowBadge);
  }
  cell(row, "進度／標記", statusCell);

  const booking = record.booking;
  const district = booking?.loc || booking?.district || booking?.store;
  cell(row, "會面地區意向", booking
    ? [district ? `${district.replace(/區$/, "")}區` : "", booking.date, booking.weekday, booking.timeSlot].filter(Boolean).join(" · ")
    : "—");

  if (record.report_url) {
    const link = document.createElement("a");
    link.href = "/api/report-pdf?" + new URLSearchParams({ id: record.submission_id });
    link.download = "";
    link.textContent = "下載 PDF";
    cell(row, "客人報告", link);
  } else {
    cell(row, "客人報告", "—");
  }
  return row;
}

function populateReelFilter() {
  if (!reelFilter) return;
  const current = reelFilter.value;
  const reelIds = [...new Set(records.map(r => r.reel_id).filter(Boolean))].sort();
  reelFilter.replaceChildren(
    new Option("全部來源與紀錄", ""),
    new Option("僅顯示：有服用薄血藥", "__blood_thinner__"),
    ...reelIds.map(id => new Option(`來源 Reel：${id}`, id)),
  );
  if ([...reelFilter.options].some(opt => opt.value === current)) reelFilter.value = current;
}

function renderRecords() {
  const term = search.value.trim().toLowerCase();
  const filterVal = reelFilter?.value || "";
  const matches = records.filter(record => {
    if (filterVal === "__blood_thinner__" && !record.blood_thinner) return false;
    if (filterVal && filterVal !== "__blood_thinner__" && record.reel_id !== filterVal) return false;
    return !term ||
      record.submission_id.toLowerCase().includes(term) ||
      record.name?.toLowerCase().includes(term) ||
      record.reel_id?.toLowerCase().includes(term);
  });
  recordsList.replaceChildren(...matches.map(recordRow));
  table.hidden = matches.length === 0;
  status.textContent = matches.length
    ? `共 ${matches.length} 筆紀錄。時間以香港時間顯示。`
    : (term || filterVal) ? "搵唔到符合條件嘅紀錄。" : "暫未有問卷紀錄。";
}

function renderFunnelStages(stages) {
  funnelStages.replaceChildren();
  for (const stage of stages) {
    const row = document.createElement("div");
    row.className = "hd-stage-row";
    const label = document.createElement("span");
    label.className = "hd-stage-label";
    label.textContent = stage.label;
    const bar = document.createElement("progress");
    bar.className = "hd-bar-track";
    bar.max = 100;
    bar.value = Math.min(100, stage.pct_of_landing);
    bar.setAttribute("aria-hidden", "true");
    const metrics = document.createElement("div");
    metrics.className = "hd-stage-metrics";
    metrics.textContent = `${countFormat.format(stage.sessions)} 次（佔入頁 ${stage.pct_of_landing.toFixed(1)}%）`;
    if (stage.event_name !== "page_view") {
      const retention = document.createElement("div");
      retention.textContent = `較上一步留存 ${stage.retention_from_prev.toFixed(1)}%`;
      if (stage.drop_from_prev) {
        const drop = document.createElement("span");
        drop.className = "hd-drop-badge";
        drop.textContent = `流失 -${countFormat.format(stage.drop_from_prev)}`;
        retention.append(drop);
      }
      metrics.append(retention);
    }
    row.append(label, bar, metrics);
    funnelStages.append(row);
  }
}

function renderFunnelBreakdown(rows) {
  funnelBreakdown.replaceChildren();
  if (!rows.length) {
    const empty = funnelBreakdown.insertRow().insertCell();
    empty.colSpan = 6;
    empty.textContent = "暫無分項明細";
    return;
  }
  for (const { day_code, axis_code, page_views, q7_completed, unlocked, wa_clicks } of rows) {
    const row = funnelBreakdown.insertRow();
    for (const text of [`Day ${day_code}`, axis_code, ...[page_views, q7_completed, unlocked, wa_clicks].map(value => countFormat.format(value))]) {
      row.insertCell().textContent = text;
    }
  }
}

function renderReelBreakdown(rows = []) {
  if (!funnelReelBreakdown) return;
  funnelReelBreakdown.replaceChildren();
  if (!rows.length) {
    const empty = funnelReelBreakdown.insertRow().insertCell();
    empty.colSpan = 6;
    empty.textContent = "暫無來源 Reel 分項明細";
    return;
  }
  for (const { reel_id, axis_code, page_views, q7_completed, unlocked, wa_clicks } of rows) {
    const row = funnelReelBreakdown.insertRow();
    for (const text of [reel_id, axis_code, ...[page_views, q7_completed, unlocked, wa_clicks].map(value => countFormat.format(value))]) {
      row.insertCell().textContent = text;
    }
  }
}

function renderV2Events(events = []) {
  if (!funnelV2Events) return;
  funnelV2Events.replaceChildren();
  if (!events.length) {
    const empty = funnelV2Events.insertRow().insertCell();
    empty.colSpan = 4;
    empty.textContent = "暫無 V2 細粒度事件紀錄";
    return;
  }
  for (const { event_name, label, sessions, pct_of_landing } of events) {
    const row = funnelV2Events.insertRow();
    row.insertCell().textContent = event_name;
    row.insertCell().textContent = label;
    row.insertCell().textContent = countFormat.format(sessions);
    row.insertCell().textContent = `${pct_of_landing.toFixed(1)}%`;
  }
}

async function loadFunnel() {
  funnelRequest?.abort();
  const request = funnelRequest = new AbortController();
  const custom = funnelDays.value === "custom";
  funnelDates.hidden = !custom;
  downloadFunnel.hidden = true;
  funnelStages.replaceChildren();
  funnelBreakdown.replaceChildren();
  funnelReelBreakdown?.replaceChildren();
  funnelV2Events?.replaceChildren();

  const filters = new URLSearchParams();
  if (custom) {
    if (!funnelFrom.value || !funnelTo.value || funnelFrom.value > funnelTo.value) {
      funnelStatus.textContent = "請選擇有效嘅香港開始日期同結束日期。";
      return;
    }
    filters.set("from", funnelFrom.value);
    filters.set("to", funnelTo.value);
  } else {
    filters.set("days", funnelDays.value);
  }
  if (funnelDay.value) filters.set("day", funnelDay.value);
  if (funnelAxis.value) filters.set("axis", funnelAxis.value);
  const statsUrl = "/api/admin/funnel-stats?" + filters;
  funnelStatus.textContent = "正在更新匿名漏斗數據…";
  try {
    const response = await fetch(statsUrl, { credentials: "same-origin", cache: "no-store", signal: request.signal });
    if (!response.ok) throw response;
    const { stages, by_day_axis, v2_events = [], by_reel = [] } = await response.json();
    if (request.signal.aborted) return;
    const visits = stages.find(stage => stage.event_name === "page_view")?.sessions ?? 0;
    const unlocked = stages.find(stage => stage.event_name === "step10_unlocked")?.sessions ?? 0;
    renderFunnelStages(stages);
    renderFunnelBreakdown(by_day_axis);
    renderReelBreakdown(by_reel);
    renderV2Events(v2_events);
    funnelStatus.textContent = stages.some(stage => stage.sessions)
      ? `總入頁 ${countFormat.format(visits)} 次，成功解鎖 ${countFormat.format(unlocked)} 次。`
      : "所選條件暫無漏斗事件紀錄。";
    downloadFunnel.href = statsUrl + "&format=csv";
    downloadFunnel.hidden = false;
  } catch (error) {
    if (!request.signal.aborted) {
      funnelStatus.textContent = error.status === 401 || error.status === 403
        ? "請用管理員帳戶登入查看漏斗統計。"
        : "暫時未能載入漏斗統計，請再試。";
    }
  }
}

async function load() {
  refresh.disabled = true;
  signIn.hidden = true;
  downloadCsv.hidden = true;
  funnelRequest?.abort();
  funnel.hidden = true;
  searchWrap.hidden = true;
  table.hidden = true;
  recordsList.replaceChildren();
  status.textContent = "正在載入紀錄…";
  try {
    const response = await fetch("/api/export?format=json", { credentials: "same-origin", cache: "no-store" });
    if (response.status === 401 || response.status === 403) {
      signIn.hidden = false;
      status.textContent = response.status === 401 ? "請先登入管理員帳戶。" : "目前帳戶未有管理員權限。";
      return;
    }
    funnel.hidden = false;
    void loadFunnel();
    if (!response.ok) throw new Error("Unable to load records");
    ({ records } = await response.json());
    downloadCsv.hidden = false;
    searchWrap.hidden = records.length === 0;
    populateReelFilter();
    renderRecords();
  } catch {
    status.textContent = "暫時未能載入紀錄，請重新載入。";
  } finally {
    refresh.disabled = false;
  }
}

refresh.addEventListener("click", load);
search.addEventListener("input", renderRecords);
reelFilter?.addEventListener("change", renderRecords);
for (const control of [funnelDays, funnelDay, funnelAxis, funnelFrom, funnelTo]) {
  control.addEventListener("change", loadFunnel);
}
document.querySelector("#funnel-refresh-btn").addEventListener("click", loadFunnel);
signInForm.addEventListener("submit", async event => {
  event.preventDefault();
  if (signInButton.disabled) return;
  signInButton.disabled = true;
  signInButton.textContent = "登入中…";
  status.textContent = "正在驗證管理員帳戶…";
  const { email, password } = signInForm.elements;
  try {
    const response = await fetch("/api/health-intake/auth/sign-in/email", {
      method: "POST",
      credentials: "same-origin",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: email.value.trim(), password: password.value }),
    });
    if (response.status === 401) {
      status.textContent = "電郵或密碼不正確，請重試。";
      password.focus();
      return;
    }
    if (!response.ok) throw new Error("Unable to sign in");
    password.value = "";
    await load();
  } catch {
    status.textContent = "暫時未能登入，請稍後再試。";
  } finally {
    signInButton.disabled = false;
    signInButton.textContent = "登入 Reels 問卷管理";
  }
});
load();
