// Q2–Q5 原片已由 Duncan 人手重剪並存放於 /reels-quiz-v2/media/，不再需要前端軟截尾
export const CLIP_TRIM_SECONDS = Object.freeze({});

export const AXES_META = {
  metabolic: {
    id: "metabolic",
    name: "三高糖脂代謝軸",
    color: "#0D9488",
    clip: "02a-q1-metabolic",
    q1Title: "講到三高或脂肪肝，最想搞清楚邊一項？",
    q1Opts: [
      { val: "血糖超標／餐後好易眼瞓", short: "血糖／眼瞓", label: "血糖超標／餐後好易眼瞓" },
      { val: "血脂或膽固醇超標", short: "血脂／膽固醇", label: "血脂或膽固醇超標" },
      { val: "血壓偏高／時高時低唔穩", short: "血壓波動", label: "血壓偏高／時高時低唔穩" },
      { val: "肚腩明顯／驗出脂肪肝", short: "肚腩／脂肪肝", label: "肚腩明顯／驗出脂肪肝" },
      { val: "唔肯定", short: "唔肯定", label: "唔肯定", isNone: true },
    ],
    why: "飲食結構、糖脂代謝負荷同血管微循環互相牽動，單靠戒口未必解決底層負荷。",
  },
  mito: {
    id: "mito",
    name: "線粒體能量與肌力軸",
    color: "#F59E0B",
    clip: "02b-q1-mito",
    q1Title: "唔夠電或行極無效，最困擾邊一種？",
    q1Opts: [
      { val: "瞓足時間起身依然散晒無電", short: "瞓醒無電", label: "瞓足時間起身依然散晒無電" },
      { val: "日頭好易攰、精神體力急跌", short: "易攰體力跌", label: "日頭好易攰、精神體力急跌" },
      { val: "行路變慢、上樓梯喘或無力", short: "行慢氣喘", label: "行路變慢、上樓梯喘或無力" },
      { val: "雙腳無力、抽筋或怕跌親", short: "腳軟／抽筋", label: "雙腳無力、抽筋或怕跌親" },
      { val: "唔肯定", short: "唔肯定", label: "唔肯定", isNone: true },
    ],
    why: "細胞發電效率同肌肉儲備下降，令體力恢復變慢，亦令糖份同脂肪更難被消耗。",
  },
  gut: {
    id: "gut",
    name: "心腸軸與慢性發炎軸",
    color: "#8B5CF6",
    clip: "02c-q1-gut",
    q1Title: "呢類反覆唔妥嘅情況，維持咗幾耐？",
    q1Opts: [
      { val: "少於 3 個月（近期先開始）", short: "少於3個月", label: "少於 3 個月（近期開始）" },
      { val: "3 至 12 個月（時好時壞、反覆發作）", short: "3至12個月", label: "3 至 12 個月（時好時壞）" },
      { val: "超過 1 年（長年斷唔到尾）", short: "超過1年", label: "超過 1 年（長年斷唔到尾）" },
      { val: "長年反覆，已經唔記得維持咗幾耐", short: "長年反覆", label: "長年反覆，唔記得幾耐" },
      { val: "唔肯定", short: "唔肯定", label: "唔肯定", isNone: true },
    ],
    why: "腸道屏障同全身慢性發炎連成一線，單靠外塗藥膏或食胃藥只能暫時壓住表面反應。",
  },
  dual: {
    id: "dual",
    name: "雙軌用藥與安全配合軸",
    color: "#10B981",
    clip: "02d-q1-dual",
    q1Title: "關於長期處方西藥，最想搞清楚邊一點？",
    q1Opts: [
      { val: "藥越加越多，唔想越食越虛", short: "藥越加越多", label: "藥越加越多，唔想越食越虛" },
      { val: "準時食藥，報告依然未穩定", short: "食藥仍唔穩", label: "準時食藥，報告依然未穩定" },
      { val: "食藥後有不適或覺得無力", short: "食藥不適無力", label: "食藥後有不適或覺得無力" },
      { val: "想知點樣安全配合生活改善", short: "安全配合改善", label: "想知點樣安全配合生活改善" },
      { val: "唔肯定", short: "唔肯定", label: "唔肯定", isNone: true },
    ],
    why: "藥物幫手穩住即時數字，同時要留意藥物對身體養份嘅消耗，絕不建議自行停藥。",
  },
};

export const YES_NO_GROUPS = {
  q2: {
    id: "q2",
    clip: "03-q2-metabolic",
    clipEndSec: CLIP_TRIM_SECONDS["03-q2-metabolic"],
    badge: "Q2 · 三高代謝",
    groupTitle: "血糖血脂與血管訊號",
    axisKey: "metabolic",
    items: [
      { id: "q2_1", text: "有明顯肚腩（手腳唔算肥），或者體檢驗出脂肪肝？", short: "肚腩／脂肪肝" },
      { id: "q2_2", text: "體檢驗過血糖、血脂或膽固醇，任何一項超標？", short: "血糖／血脂超標" },
      { id: "q2_3", text: "血壓偏高，或者成日上上落落唔穩定？", short: "血壓偏高唔穩" },
      { id: "q2_4", text: "食完飯特別易眼瞓，或者小傷口好慢埋口，或者睇嘢轉矇？", short: "餐後眼瞓／微血管訊號" },
    ],
  },
  q3: {
    id: "q3",
    clip: "04-q3-mito",
    clipEndSec: CLIP_TRIM_SECONDS["04-q3-mito"],
    badge: "Q3 · 能量肌力",
    groupTitle: "體力與肌肉表現",
    axisKey: "mito",
    items: [
      { id: "q3_1", text: "瞓足時間起身依然散晒無電，或者病完同食完大餐要攰幾日？", short: "長攰無電／恢復慢" },
      { id: "q3_2", text: "行路越行越慢，或者行幾步就喘，或者扭樽蓋唔夠力？", short: "行慢氣喘／握力跌" },
      { id: "q3_3", text: "雙腳開始無力腳軟，或者開始擔心容易跌親？", short: "雙腳無力怕跌" },
      { id: "q3_4", text: "一入冷氣房或者天氣轉涼，手腳就長期冰凍唔暖？", short: "手腳長期冰凍" },
    ],
  },
  q4: {
    id: "q4",
    clip: "05-q4-gut",
    clipEndSec: CLIP_TRIM_SECONDS["05-q4-gut"],
    badge: "Q4 · 慢性發炎",
    groupTitle: "腸胃與慢性發炎",
    axisKey: "gut",
    items: [
      { id: "q4_1", text: "成日胃脹消化唔好，或者排便長期唔暢順？", short: "胃脹／排便唔順" },
      { id: "q4_2", text: "濕疹皮膚痕，或者長年鼻敏感反反覆覆斷唔到尾？", short: "濕疹／鼻敏感翻發" },
      { id: "q4_3", text: "朝早起身手指僵硬屈唔埋，或者無跌親無扭親，肩頸腰背關節成日陰陰痛？", short: "手指僵／周身陰痛" },
    ],
  },
  q5: {
    id: "q5",
    clip: "06-q5-meds",
    clipEndSec: CLIP_TRIM_SECONDS["06-q5-meds"],
    badge: "Q5 · 處方用藥",
    groupTitle: "每日固定處方西藥",
    axisKey: "dual",
    items: [
      { id: "q5_1", text: "目前每日固定食緊降血壓藥，或者降血糖藥？", short: "血壓藥／血糖藥", crossAxis: "metabolic" },
      { id: "q5_2", text: "目前每日固定食緊降膽固醇藥（例如他汀類）？", short: "膽固醇藥（他汀）", crossAxis: "mito" },
      { id: "q5_3", text: "目前每日固定食緊薄血藥，或者抗凝血藥？", short: "薄血藥／抗凝血藥", crossAxis: "gut" },
      { id: "q5_4", text: "目前有長期食胃藥（抑制胃酸）？", short: "長期胃藥", crossAxis: "gut" },
    ],
  },
  q6: {
    id: "q6",
    clip: "07-q6-safety",
    clipEndSec: undefined,
    badge: "Q6 · 安全確認",
    groupTitle: "近三個月突發或惡化不適",
    axisKey: null,
    items: [
      { id: "q6_1", text: "近三個月，靜止或者行一層樓梯就胸痛，或者心翳氣促？", short: "胸痛心翳氣促", isDanger: true },
      { id: "q6_2", text: "近三個月，試過起身突然一陣暈，或者險啲跌倒，或者突然口齒不清？", short: "突暈／口齒不清", isDanger: true },
      { id: "q6_3", text: "近三個月，試過大便帶血或黑便，或者視力突然驟變，或者無故體重急跌？", short: "便血／視力驟變／急瘦", isDanger: true },
    ],
  },
};

export const Q7_GOAL = {
  id: "q7",
  clip: "09-q7-goal",
  badge: "Q7 · 見面首要目標",
  title: "首次見面，你最想優先搞掂邊件事？",
  opts: [
    { val: "搵出肚腩、三高或脂肪肝嘅真正火頭，唔再反彈", short: "搞掂三高脂肪肝", label: "搵出肚腩／三高／脂肪肝火頭" },
    { val: "幫身體細胞叉返電，改善易攰、手腳冰凍同肌力流失", short: "細胞叉電抗疲勞", label: "幫細胞叉電，改善易攰同肌力" },
    { val: "從源頭處理慢性發炎引發嘅敏感、濕疹及周身痛症", short: "慢性發炎（敏感／痛症）", label: "慢性發炎引發嘅敏感、濕疹及周身痛症" },
    { val: "喺安全唔衝突前提下配合長期西藥，養好身體底氣", short: "配合西藥養底氣", label: "安全配合西藥，養好身體底氣" },
    { val: "想幫屋企人（父母／伴侶）一齊梳理情況", short: "幫屋企人梳理", label: "幫屋企人（父母／伴侶）梳理" },
  ],
};

export function normalizeAnswerState(value) {
  if (value === true || value === "yes") return "yes";
  if (value === "unsure") return "unsure";
  if (value === false || value === "no") return "no";
  return "";
}

export function evaluateAxesV2(axis, answers = {}) {
  const safeAxis = Object.hasOwn(AXES_META, axis) ? axis : "metabolic";
  const yesNo = answers.yesNo || {};
  // 四軸統一起始底分 1，並降低入口偏置（入口 +2、Q1 有效作答 +2），確保由真實確認嘅症狀主導結果
  const sc = { metabolic: 1, mito: 1, gut: 1, dual: 1 };
  sc[safeAxis] += 2;
  if (answers.q1 && answers.q1 !== "唔肯定") sc[safeAxis] += 2;

  const confirmedByGroup = {};
  const unsureByGroup = {};
  let confirmedCount = 0;
  let unsureCount = 0;

  // 公平歸一化：每軸症狀滿分統一為 12（4 句軸每句「有」+3；3 句軸每句「有」+4；「唔清楚」計 +1 盲點觀察分）
  for (const [groupKey, group] of Object.entries(YES_NO_GROUPS)) {
    const hits = [];
    const unsures = [];
    const perItemWeight = group.axisKey ? Math.round(12 / group.items.length) : 0;
    for (const item of group.items) {
      const ans = normalizeAnswerState(yesNo[item.id]);
      if (ans === "yes") {
        hits.push(item);
        if (group.axisKey) {
          confirmedCount += 1;
          sc[group.axisKey] += perItemWeight;
          if (item.crossAxis) sc[item.crossAxis] += 1;
        }
      } else if (ans === "unsure") {
        unsures.push(item);
        if (group.axisKey) {
          unsureCount += 1;
          sc[group.axisKey] += 1;
        }
      }
    }
    confirmedByGroup[groupKey] = hits;
    unsureByGroup[groupKey] = unsures;
  }

  const total = Object.values(sc).reduce((a, b) => a + b, 0) || 1;
  const keys = ["metabolic", "mito", "gut", "dual"];
  const ratios = {};
  let acc = 0;
  keys.slice(0, 3).forEach(k => {
    ratios[k] = Math.round((sc[k] / total) * 100);
    acc += ratios[k];
  });
  ratios.dual = Math.max(0, 100 - acc);
  const sortedIds = [...keys].sort((a, b) => ratios[b] - ratios[a]);

  return {
    winnerId: sortedIds[0],
    winner: AXES_META[sortedIds[0]],
    ratios,
    sortedIds,
    confirmedCount,
    unsureCount,
    confirmedByGroup,
    unsureByGroup,
    isLowSignal: confirmedCount === 0,
  };
}

export function hasRedFlagsV2(answers = {}) {
  const yesNo = answers.yesNo || {};
  return YES_NO_GROUPS.q6.items.some(item => item.isDanger && normalizeAnswerState(yesNo[item.id]) === "yes");
}

export function computeBMI(heightCm, weightKg) {
  const h = Number(heightCm);
  const w = Number(weightKg);
  if (!isFinite(h) || !isFinite(w) || h < 130 || h > 210 || w < 30 || w > 180) return null;
  const bmi = Math.round((w / Math.pow(h / 100, 2)) * 10) / 10;
  if (bmi < 18.5) {
    return { bmi, status: "體重過輕", color: "#F59E0B", risk: "BMI 過低風險：肌肉儲備與營養底氣可能偏低，容易出現易攰、肌力下降或免疫力偏弱。" };
  }
  if (bmi < 23.0) {
    return { bmi, status: "體重正常", color: "#10B981", risk: "體重屬香港華人標準正常範圍（18.5–22.9）；如仍有肚腩或三高訊號，需留意隱性內臟脂肪（TOFI）與代謝負荷。" };
  }
  if (bmi < 25.0) {
    return { bmi, status: "體重過重", color: "#F59E0B", risk: "BMI 超標風險（過重 23.0–24.9）：糖脂代謝負荷、血壓波動同脂肪肝風險開始上升，建議及早從源頭調整。" };
  }
  return { bmi, status: "屬於肥胖", color: "#EF4444", risk: "BMI 超標風險（肥胖 ≥ 25.0）：二型糖尿病、高血壓、血脂異常、脂肪肝及心血管負荷風險顯著偏高，宜盡快梳理核心火頭。" };
}

export const OFFLINE_STEPS = [
  { t: "微電流檢測", s: "即時評估身體各部份功能及健康狀況", icon: "⚡" },
  { t: "身體成份分析", s: "掌握內臟脂肪、肌肉與水分分佈", icon: "📊" },
  { t: "深入聆聽處境與訴求", s: "了解生活習慣、困擾與最想改善目標", icon: "💬" },
  { t: "初步分析結果及見解", s: "即場梳理背後核心火頭與方向", icon: "🔍" },
  { t: "一週深入分析方案（自願）", s: "若同意，交低醫院報告及藥單做詳細評估", icon: "📋" },
  { t: "再約下一次見面詳細解讀", s: "一對一講解專屬深度改善計劃", icon: "🤝" },
];

export const DISTRICTS = ["灣仔", "荃灣", "屯門", "觀塘"];
export const AGE_RANGES = ["45以下", "45-54", "55-64", "65-74", "75以上"];
export const GENDERS = ["男", "女"];

const SLOT_DEFS = [
  { label: "11am-1pm", startHour: 11 },
  { label: "2pm-4pm", startHour: 14 },
  { label: "4pm-6pm", startHour: 16 },
];
const HOUR_MS = 60 * 60 * 1000;
const HK_UTC_OFFSET = 8;
const WEEKDAYS = ["日", "一", "二", "三", "四", "五", "六"];

export function buildBookingDates(now = new Date()) {
  const earliest = now.getTime() + 36 * HOUR_MS;
  const hkNow = new Date(now.getTime() + HK_UTC_OFFSET * HOUR_MS);
  const midnight = Date.UTC(hkNow.getUTCFullYear(), hkNow.getUTCMonth(), hkNow.getUTCDate());
  const dates = [];
  for (let i = 0; i <= 21 && dates.length < 9; i++) {
    const date = new Date(midnight + i * 24 * HOUR_MS);
    const dayOfWeek = date.getUTCDay();
    if (dayOfWeek === 0) continue;
    const slots = SLOT_DEFS
      .filter(({ startHour }) => date.getTime() + (startHour - HK_UTC_OFFSET) * HOUR_MS >= earliest)
      .map(({ label }) => label);
    if (!slots.length) continue;
    const day = WEEKDAYS[dayOfWeek];
    dates.push({
      iso: date.toISOString().slice(0, 10),
      weekday: `星期${day}`,
      label: `${date.getUTCMonth() + 1}/${date.getUTCDate()} (${day})`,
      slots,
    });
  }
  return dates;
}
