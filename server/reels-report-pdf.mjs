import { readFile } from "node:fs/promises";
import PDFDocument from "pdfkit";
import {
  AXES_META,
  OFFLINE_STEPS,
  YES_NO_GROUPS,
  normalizeAnswerState,
} from "../reels-quiz/quiz-v2-data.mjs";

const fontPath = new URL("./fonts/NotoSansCJKhk-Regular.otf", import.meta.url);

const COLORS = {
  ink: "#0F172A",
  subInk: "#475569",
  muted: "#64748B",
  teal: "#0D9488",
  tealBg: "#F0FDFA",
  tealBorder: "#99F6E4",
  tealTrack: "#CCFBF1",
  green: "#059669",
  greenBg: "#F0FDF4",
  greenBorder: "#10B981",
  red: "#DC2626",
  redBg: "#FEF2F2",
  redBorder: "#FCA5A5",
  redTrack: "#FEE2E2",
  amber: "#D97706",
  amberText: "#B45309",
  amberBg: "#FFFBEB",
  amberBorder: "#FCD34D",
  amberTrack: "#FEF3C7",
  grayBg: "#F8FAFC",
  grayBorder: "#CBD5E1",
  grayTrack: "#E2E8F0",
  grayFill: "#94A3B8",
  white: "#FFFFFF",
};

const MARGIN = 44;
const FOOTER_HEIGHT = 36;
const V1_ANSWER_SECTIONS = [
  "最關注嘅情況",
  "糖脂負荷",
  "體力與肌力",
  "腸胃與發炎",
  "長期處方藥",
  "安全排查",
  "首次會面目標",
];

const hkDate = new Intl.DateTimeFormat("zh-HK", {
  year: "numeric",
  month: "long",
  day: "numeric",
  timeZone: "Asia/Hong_Kong",
});

let fontBytes;

function contentWidth(doc) {
  return doc.page.width - 2 * MARGIN;
}

function maxBodyY(doc) {
  return doc.page.height - MARGIN - FOOTER_HEIGHT;
}

function drawText(doc, value, x, y, { size = 10, color = COLORS.ink, ...options } = {}) {
  doc.fontSize(size).fillColor(color).text(String(value ?? ""), x, y, { lineGap: 2, ...options });
}

function drawPill(doc, label, x, y, { bg, textColor = COLORS.white, size = 8, padX = 7, padY = 2.5 } = {}) {
  doc.fontSize(size);
  const w = doc.widthOfString(label) + padX * 2;
  const h = size + padY * 2 + 1;
  doc.roundedRect(x, y, w, h, h / 2).fill(bg);
  doc.fillColor(textColor).text(label, x + padX, y + padY, { lineBreak: false });
  return { width: w, height: h };
}

function drawHeader(doc, title, user, reportDate, shortId) {
  const w = contentWidth(doc);
  const topY = MARGIN;
  drawText(doc, "HEALTH DECODER", MARGIN, topY, { size: 9, color: COLORS.teal, characterSpacing: 1.5 });
  if (shortId) {
    drawText(doc, `查閱編號：${shortId}`, MARGIN, topY, {
      width: w,
      align: "right",
      size: 9,
      color: COLORS.muted,
      lineBreak: false,
    });
  }
  drawText(doc, title, MARGIN, topY + 15, { size: 20, color: COLORS.ink });
  const metaParts = [
    user?.name ? `姓名：${user.name}` : "",
    user?.ageRange || "",
    user?.gender || "",
    reportDate || "",
  ].filter(Boolean);
  drawText(doc, metaParts.join("　·　"), MARGIN, topY + 43, { size: 10, color: COLORS.subInk });
  const lineY = topY + 62;
  doc.strokeColor(COLORS.grayBorder).lineWidth(1).moveTo(MARGIN, lineY).lineTo(MARGIN + w, lineY).stroke();
  doc.x = MARGIN;
  doc.y = lineY + 12;
}

function drawSectionTitle(doc, title, subtitle = "") {
  const w = contentWidth(doc);
  if (doc.y + 42 > maxBodyY(doc)) doc.addPage();
  drawText(doc, title, MARGIN, doc.y, { size: 13.5, color: COLORS.teal });
  doc.y += 20;
  if (subtitle) {
    doc.fontSize(9.5);
    const h = doc.heightOfString(subtitle, { width: w, lineGap: 2 });
    drawText(doc, subtitle, MARGIN, doc.y, { width: w, size: 9.5, color: COLORS.subInk });
    doc.y += h + 6;
  }
}

function resolveV2Metrics(record) {
  const answers = record?.answers || {};
  const isV2 = Boolean(answers.yesNo && typeof answers.yesNo === "object");
  let confirmedCount = 0;
  let unsureCount = 0;
  const groups = [];

  if (isV2) {
    for (const [key, group] of Object.entries(YES_NO_GROUPS)) {
      const confirmed = [];
      const unsure = [];
      for (const item of group.items) {
        const state = normalizeAnswerState(answers.yesNo[item.id]);
        if (state === "yes") {
          confirmed.push(item);
          if (group.axisKey) confirmedCount += 1;
        } else if (state === "unsure") {
          unsure.push(item);
          if (group.axisKey) unsureCount += 1;
        }
      }
      groups.push({ key, group, confirmed, unsure });
    }
  }

  const isLowSignal = typeof record?.is_low_signal === "boolean"
    ? record.is_low_signal
    : (isV2 ? confirmedCount === 0 : false);

  const hasBloodThinner = isV2
    ? normalizeAnswerState(answers.yesNo?.q5_3) === "yes"
    : Array.isArray(answers.q5) && answers.q5.some(v => String(v).includes("薄血藥"));

  return { isV2, confirmedCount, unsureCount, groups, isLowSignal, hasBloodThinner };
}

function drawAxisCard(doc, meta, pct, rank, isLowSignal) {
  const w = contentWidth(doc);
  const y = doc.y;
  const cardH = 38;
  const isTopAlert = rank === 0 && !isLowSignal;
  const isSecondaryWatch = rank === 1 && !isLowSignal && pct >= 20;

  let bg = COLORS.grayBg;
  let border = COLORS.grayBorder;
  let accent = null;
  let trackColor = COLORS.grayTrack;
  let fillColor = COLORS.grayFill;
  let pctColor = COLORS.subInk;
  let badge = null;

  if (isTopAlert) {
    bg = COLORS.redBg;
    border = COLORS.redBorder;
    accent = COLORS.red;
    trackColor = COLORS.redTrack;
    fillColor = COLORS.red;
    pctColor = COLORS.red;
    badge = { label: "首要核心火頭", bg: COLORS.red };
  } else if (isSecondaryWatch) {
    bg = COLORS.amberBg;
    border = COLORS.amberBorder;
    accent = COLORS.amber;
    trackColor = COLORS.amberTrack;
    fillColor = COLORS.amber;
    pctColor = COLORS.amberText;
    badge = { label: "次要關注", bg: COLORS.amber };
  } else if (isLowSignal) {
    bg = COLORS.tealBg;
    border = COLORS.tealBorder;
    trackColor = COLORS.tealTrack;
    fillColor = COLORS.teal;
    pctColor = COLORS.teal;
  }

  doc.roundedRect(MARGIN, y, w, cardH, 6).fillAndStroke(bg, border);
  if (accent) {
    doc.roundedRect(MARGIN, y, 4, cardH, 2).fill(accent);
  }

  const innerX = MARGIN + 12;
  const innerW = w - 24;
  drawText(doc, meta.name, innerX, y + 6.5, { size: 11, color: COLORS.ink, lineBreak: false });
  if (badge) {
    doc.fontSize(11);
    const nameW = doc.widthOfString(meta.name);
    drawPill(doc, badge.label, innerX + nameW + 8, y + 6.5, { bg: badge.bg, size: 7.5, padX: 6, padY: 2 });
  }
  drawText(doc, `${pct}%`, innerX, y + 6.5, {
    width: innerW,
    align: "right",
    size: 11.5,
    color: pctColor,
    lineBreak: false,
  });

  const barY = y + 25;
  doc.roundedRect(innerX, barY, innerW, 5.5, 2.75).fill(trackColor);
  if (pct > 0) {
    const fillW = Math.max(6, (innerW * pct) / 100);
    doc.roundedRect(innerX, barY, Math.min(innerW, fillW), 5.5, 2.75).fill(fillColor);
  }
  doc.y = y + cardH + 6;
}

function drawInsightBox(doc, topMeta, isLowSignal, unsureCount) {
  const w = contentWidth(doc);
  const title = isLowSignal
    ? "暫未見明顯高負荷訊號"
    : `會面優先梳理方向：${topMeta.name}`;
  const body = isLowSignal
    ? (unsureCount > 0
      ? `你今次未有確認明顯高負荷症狀，但有 ${unsureCount} 項指標或用藥屬於「唔清楚／未驗過」。建議首次見面帶埋驗身報告同藥袋，現場逐項核對清楚。`
      : "你今次未有確認任何明顯高負荷症狀，現階段屬於日常預防與保養觀察期；如希望了解深層體質數據或為屋企人梳理，仍可預約線下交流。")
    : topMeta.why;

  doc.fontSize(9.5);
  const bodyH = doc.heightOfString(body, { width: w - 24, lineGap: 2 });
  const boxH = 24 + bodyH + 10;
  const y = doc.y + 2;
  const bg = isLowSignal ? COLORS.tealBg : COLORS.grayBg;
  const border = isLowSignal ? COLORS.tealBorder : COLORS.grayBorder;
  doc.roundedRect(MARGIN, y, w, boxH, 6).fillAndStroke(bg, border);
  drawText(doc, title, MARGIN + 12, y + 8, { size: 10, color: isLowSignal ? COLORS.teal : COLORS.ink });
  drawText(doc, body, MARGIN + 12, y + 24, { width: w - 24, size: 9.5, color: COLORS.subInk });
  doc.y = y + boxH + 10;
}

function drawBmiCard(doc, user, bmi) {
  const w = contentWidth(doc);
  const val = Number(bmi?.bmi);
  const isDanger = Number.isFinite(val) && val >= 25.0;
  const isWarn = Number.isFinite(val) && ((val >= 23.0 && val < 25.0) || val < 18.5);

  const bg = isDanger ? COLORS.redBg : isWarn ? COLORS.amberBg : COLORS.greenBg;
  const border = isDanger ? COLORS.red : isWarn ? COLORS.amber : COLORS.greenBorder;
  const pillBg = isDanger ? COLORS.red : isWarn ? COLORS.amber : COLORS.green;

  const riskText = String(bmi?.risk || "");
  doc.fontSize(9.5);
  const riskH = doc.heightOfString(riskText, { width: w - 24, lineGap: 2 });
  const cardH = 34 + riskH + 10;
  const y = doc.y;

  doc.roundedRect(MARGIN, y, w, cardH, 6).fillAndStroke(bg, border);
  const headline = `香港華人標準 BMI：${bmi?.bmi ?? "—"}`;
  drawText(doc, headline, MARGIN + 12, y + 9, { size: 12.5, color: COLORS.ink, lineBreak: false });
  doc.fontSize(12.5);
  const hw = doc.widthOfString(headline);
  drawText(doc, `身高 ${user?.heightCm ?? "—"} cm　體重 ${user?.weightKg ?? "—"} kg`, MARGIN + 22 + hw, y + 11, {
    size: 9.5,
    color: COLORS.subInk,
    lineBreak: false,
  });

  if (bmi?.status) {
    doc.fontSize(8.5);
    const pillW = doc.widthOfString(bmi.status) + 14;
    drawPill(doc, bmi.status, MARGIN + w - 12 - pillW, y + 9, { bg: pillBg, size: 8.5, padX: 7, padY: 2.5 });
  }

  drawText(doc, riskText, MARGIN + 12, y + 32, {
    width: w - 24,
    size: 9.5,
    color: isDanger || isWarn ? COLORS.ink : COLORS.subInk,
  });
  doc.y = y + cardH + 10;
}

function drawBookingCard(doc, booking) {
  const w = contentWidth(doc);
  const district = booking?.loc || booking?.district || booking?.store || "";
  const y = doc.y;

  if (booking && district) {
    const cleanDistrict = district.endsWith("區") ? district : `${district}區`;
    const line1 = `意向會面地區：${cleanDistrict}　｜　日期：${booking.date}（${booking.weekday || ""}）　｜　時段：${booking.timeSlot}`;
    const line2 = "以上只屬意向會面地區、日期同時段，須待團隊透過 WhatsApp 專人人工回覆確認，先算正式落實。";
    doc.fontSize(9.5);
    const h2 = doc.heightOfString(line2, { width: w - 24, lineGap: 2 });
    const cardH = 30 + h2 + 10;
    doc.roundedRect(MARGIN, y, w, cardH, 6).fillAndStroke(COLORS.grayBg, COLORS.grayBorder);
    drawText(doc, line1, MARGIN + 12, y + 10, { width: w - 24, size: 10.5, color: COLORS.ink });
    drawText(doc, line2, MARGIN + 12, y + 29, { width: w - 24, size: 9.5, color: COLORS.subInk });
    doc.y = y + cardH + 10;
  } else {
    const line1 = "暫未選擇會面地區、日期或時段。";
    const line2 = "如欲安排首次線下會面，可於完成預約意向後經 WhatsApp 與團隊確認。";
    const cardH = 48;
    doc.roundedRect(MARGIN, y, w, cardH, 6).fillAndStroke(COLORS.grayBg, COLORS.grayBorder);
    drawText(doc, line1, MARGIN + 12, y + 9, { width: w - 24, size: 10.5, color: COLORS.ink });
    drawText(doc, line2, MARGIN + 12, y + 26, { width: w - 24, size: 9.5, color: COLORS.subInk });
    doc.y = y + cardH + 10;
  }
}

function drawBloodThinnerAlert(doc) {
  const w = contentWidth(doc);
  const title = "安全用藥獨立提示：薄血藥／抗凝血藥";
  const body = "你於問卷中確認目前有固定服用薄血藥或抗凝血藥。由於部分強效血管配方與抗凝血藥物存在臨床衝突，會面時請務必帶同藥袋或處方紀錄，以便為你安排安全不衝突嘅心腸軸及日常調理配合方案（切勿自行停藥）。";
  doc.fontSize(9.5);
  const bodyH = doc.heightOfString(body, { width: w - 24, lineGap: 2 });
  const cardH = 26 + bodyH + 10;
  if (doc.y + cardH > maxBodyY(doc)) doc.addPage();
  const y = doc.y;
  doc.roundedRect(MARGIN, y, w, cardH, 6).fillAndStroke(COLORS.amberBg, COLORS.amber);
  doc.roundedRect(MARGIN, y, 4, cardH, 2).fill(COLORS.amber);
  drawText(doc, title, MARGIN + 12, y + 8, { size: 10.5, color: COLORS.amberText });
  drawText(doc, body, MARGIN + 12, y + 25, { width: w - 24, size: 9.5, color: COLORS.ink });
  doc.y = y + cardH + 10;
}

function drawV2Answers(doc, answers, metrics) {
  const w = contentWidth(doc);
  const q1Val = answers?.q1 || "—";
  const q7Val = answers?.q7 || "—";

  // Q1 + Q7 summary card
  doc.fontSize(9.5);
  const q1H = doc.heightOfString(`Q1 · 最關注情況：${q1Val}`, { width: w - 24, lineGap: 2 });
  const q7H = doc.heightOfString(`Q7 · 見面首要目標：${q7Val}`, { width: w - 24, lineGap: 2 });
  const summaryH = 12 + q1H + q7H + 8;
  if (doc.y + summaryH > maxBodyY(doc)) doc.addPage();
  const sy = doc.y;
  doc.roundedRect(MARGIN, sy, w, summaryH, 6).fillAndStroke(COLORS.tealBg, COLORS.tealBorder);
  drawText(doc, `Q1 · 最關注情況：${q1Val}`, MARGIN + 12, sy + 7, { width: w - 24, size: 9.5, color: COLORS.ink });
  drawText(doc, `Q7 · 見面首要目標：${q7Val}`, MARGIN + 12, sy + 10 + q1H, { width: w - 24, size: 9.5, color: COLORS.ink });
  doc.y = sy + summaryH + 6;

  for (const { group, confirmed, unsure } of metrics.groups) {
    const lines = [];
    if (confirmed.length) {
      lines.push({ label: "已確認（有）：", text: confirmed.map(i => i.short || i.text).join("、"), color: COLORS.ink });
    }
    if (unsure.length) {
      lines.push({ label: "待核對（唔清楚）：", text: unsure.map(i => i.short || i.text).join("、"), color: COLORS.amberText });
    }
    if (!lines.length) {
      lines.push({ label: "", text: "全部選擇「冇」", color: COLORS.muted });
    }

    doc.fontSize(9);
    let bodyH = 0;
    for (const line of lines) {
      bodyH += doc.heightOfString(`${line.label}${line.text}`, { width: w - 24, lineGap: 1.5 }) + 1;
    }
    const cardH = 20 + bodyH + 6;
    if (doc.y + cardH > maxBodyY(doc)) doc.addPage();

    const y = doc.y;
    doc.roundedRect(MARGIN, y, w, cardH, 5).fillAndStroke(COLORS.grayBg, COLORS.grayBorder);
    drawText(doc, `${group.badge}｜${group.groupTitle}`, MARGIN + 12, y + 6, { size: 9.2, color: COLORS.teal });
    let lineY = y + 20;
    for (const line of lines) {
      const content = `${line.label}${line.text}`;
      doc.fontSize(9);
      const lh = doc.heightOfString(content, { width: w - 24, lineGap: 1.5 });
      drawText(doc, content, MARGIN + 12, lineY, { width: w - 24, size: 9, lineGap: 1.5, color: line.color });
      lineY += lh + 1;
    }
    doc.y = y + cardH + 4.5;
  }

  if (metrics.unsureCount > 0) {
    const note = `提示：你共有 ${metrics.unsureCount} 項揀選「唔清楚／未驗過」，首次見面歡迎帶埋近期驗身報告同藥袋，現場逐項核對。`;
    doc.fontSize(9);
    const nh = doc.heightOfString(note, { width: w, lineGap: 2 });
    if (doc.y + nh + 8 > maxBodyY(doc)) doc.addPage();
    drawText(doc, note, MARGIN, doc.y + 2, { width: w, size: 9, color: COLORS.amberText });
    doc.y += nh + 8;
  }
}

function drawV1Answers(doc, answers) {
  const w = contentWidth(doc);
  V1_ANSWER_SECTIONS.forEach((label, index) => {
    const number = index + 1;
    const raw = answers?.[`q${number}`];
    const valueText = (Array.isArray(raw) ? raw.join("；") : raw) || "—";
    doc.fontSize(9.5);
    const bh = doc.heightOfString(valueText, { width: w - 24, lineGap: 2 });
    const cardH = 24 + bh + 8;
    if (doc.y + cardH > maxBodyY(doc)) doc.addPage();
    const y = doc.y;
    doc.roundedRect(MARGIN, y, w, cardH, 5).fillAndStroke(COLORS.grayBg, COLORS.grayBorder);
    drawText(doc, `第 ${number} 題　${label}`, MARGIN + 12, y + 7, { size: 9.5, color: COLORS.teal });
    drawText(doc, valueText, MARGIN + 12, y + 22, { width: w - 24, size: 9.5, color: COLORS.ink });
    doc.y = y + cardH + 6;
  });
}

function drawOfflineSteps(doc) {
  const w = contentWidth(doc);
  const gap = 6;
  const colW = (w - gap) / 2;
  const cardH = 38;
  const totalH = 22 + 3 * (cardH + gap);
  if (doc.y + totalH > maxBodyY(doc)) doc.addPage();

  drawSectionTitle(doc, "首次線下會面 6 步流程");
  const startY = doc.y;

  OFFLINE_STEPS.forEach(({ t: title, s: summary }, index) => {
    const col = index % 2;
    const row = Math.floor(index / 2);
    const x = MARGIN + col * (colW + gap);
    const y = startY + row * (cardH + gap);

    doc.roundedRect(x, y, colW, cardH, 5).fillAndStroke(COLORS.white, COLORS.grayBorder);
    doc.circle(x + 16, y + 14, 7.5).fill(COLORS.teal);
    drawText(doc, String(index + 1), x + 8.5, y + 9, {
      width: 15,
      align: "center",
      size: 8.5,
      color: COLORS.white,
      lineBreak: false,
    });
    drawText(doc, title, x + 28, y + 6, { width: colW - 36, size: 9.2, color: COLORS.ink, lineBreak: false });
    drawText(doc, summary, x + 28, y + 19, { width: colW - 36, size: 8, color: COLORS.subInk });
  });
  doc.y = startY + 3 * (cardH + gap);
}

function stampFooters(doc) {
  const range = doc.bufferedPageRange();
  const totalPages = range.count;
  const disclaimer = "呢份自評報告只供健康對話參考。身體不適、病情或處方藥問題，請向醫生或其他合資格醫護人員查詢。";

  for (let i = 0; i < totalPages; i++) {
    doc.switchToPage(range.start + i);
    const w = contentWidth(doc);
    const footerY = doc.page.height - MARGIN - 24;
    doc.strokeColor(COLORS.grayBorder).lineWidth(0.75).moveTo(MARGIN, footerY - 6).lineTo(MARGIN + w, footerY - 6).stroke();
    drawText(doc, disclaimer, MARGIN, footerY, { width: w - 82, size: 8, color: COLORS.muted });
    drawText(doc, `第 ${i + 1} 頁 / 共 ${totalPages} 頁`, MARGIN, footerY, {
      width: w,
      align: "right",
      size: 8.5,
      color: COLORS.subInk,
      lineBreak: false,
    });
  }
}

function writeReport(doc, record) {
  const { user = {}, bmi, ratios = {}, booking, answers = {} } = record;
  const submitted = new Date(record.submitted_at);
  const reportDate = Number.isFinite(submitted.getTime()) ? hkDate.format(submitted) : "";
  const shortId = typeof record.submission_id === "string" ? record.submission_id.slice(0, 8).toUpperCase() : "";
  const metrics = resolveV2Metrics(record);

  // Page 1
  drawHeader(doc, "個人健康自評分析報告", user, reportDate, shortId);

  const axisSubtitle = metrics.isV2
    ? `根據你確認嘅 ${metrics.confirmedCount} 項身體訊號${metrics.unsureCount > 0 ? `（另有 ${metrics.unsureCount} 項待核對）` : ""}計算，供首次見面梳理方向參考。`
    : "以上比例反映今次自評嘅相對重點，只供首次見面參考。";
  drawSectionTitle(doc, "四軸自評結果", axisSubtitle);

  const sortedAxes = Object.keys(AXES_META).sort(
    (a, b) => (Number(ratios[b]) || 0) - (Number(ratios[a]) || 0),
  );
  sortedAxes.forEach((axisKey, index) => {
    const pct = Math.max(0, Math.min(100, Number(ratios[axisKey]) || 0));
    drawAxisCard(doc, AXES_META[axisKey], pct, index, metrics.isLowSignal);
  });

  const topAxisKey = Object.hasOwn(AXES_META, record.top_axis) ? record.top_axis : sortedAxes[0];
  drawInsightBox(doc, AXES_META[topAxisKey], metrics.isLowSignal, metrics.unsureCount);

  if (bmi) {
    drawSectionTitle(doc, "身高、體重與 BMI 評估");
    drawBmiCard(doc, user, bmi);
  }

  drawSectionTitle(doc, "意向會面安排");
  drawBookingCard(doc, booking);

  // Page 2
  doc.addPage();
  drawHeader(doc, "問卷答案與首次會面安排", user, reportDate, shortId);

  if (metrics.hasBloodThinner) {
    drawBloodThinnerAlert(doc);
  }

  drawSectionTitle(doc, "問卷作答紀錄");
  if (metrics.isV2) {
    drawV2Answers(doc, answers, metrics);
  } else {
    drawV1Answers(doc, answers);
  }

  drawOfflineSteps(doc);
  stampFooters(doc);
}

export async function renderReelsReport(record) {
  const font = await (fontBytes ??= readFile(fontPath));
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: "A4",
      bufferPages: true,
      margins: { top: MARGIN, right: MARGIN, bottom: MARGIN, left: MARGIN },
      lang: "zh-HK",
      info: { Title: "Health Decoder 個人健康自評分析報告", Author: "Health Decoder" },
    });
    const chunks = [];
    doc.on("data", (chunk) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
    doc.font(font);
    writeReport(doc, record);
    doc.end();
  });
}
