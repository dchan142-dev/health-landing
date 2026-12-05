export const CLIP_TRIM_SECONDS = Object.freeze({
  "03-q2-metabolic": 4.3,
  "04-q3-mito": 7.1,
  "05-q4-gut": 6.7,
  "06-q5-meds": 7.4,
});

export const AXES_META = {
  metabolic: {
    id: "metabolic",
    name: "三高糖脂代謝軸",
    color: "#0D9488",
    clip: "02a-q1-metabolic",
    q1Title: "講到血糖、血脂、血壓或脂肪肝，你依家最想搞清楚邊一項？",
    q1Opts: [
      { val: "手腳瘦肚腩大／驗出脂肪肝", short: "肚腩／脂肪肝", label: "手腳瘦肚腩大／驗出脂肪肝" },
      { val: "戒油食得清淡，血糖或血脂依然超標", short: "糖脂超標", label: "戒油食得清淡，血糖或血脂依然超標" },
      { val: "煮飯落極少鹽，血壓仍然時高時低", short: "血壓波動", label: "煮飯落極少鹽，血壓仍然時高時低" },
      { val: "睇嘢矇／小傷口慢好／擔心血管再塞", short: "微血管警號", label: "睇嘢矇／小傷口慢好／擔心血管再塞" },
      { val: "唔肯定", short: "唔肯定", label: "唔肯定", isNone: true },
    ],
    why: "飲食結構、糖脂代謝負荷同血管微循環互相牽動，單靠戒口未必解決底層負荷。",
  },
  mito: {
    id: "mito",
    name: "線粒體能量與肌力軸",
    color: "#F59E0B",
    clip: "02b-q1-mito",
    q1Title: "成日覺得唔夠電、或者行得多都無效，以下邊種情況最困擾你？",
    q1Opts: [
      { val: "瞓足八個鐘，起身依然散晒無精神", short: "瞓醒無神", label: "瞓足八個鐘，起身依然散晒無精神" },
      { val: "日日行公園萬步，肚腩同三高一啲無減", short: "行極唔瘦", label: "日日行公園萬步，肚腩同三高一啲無減" },
      { val: "過馬路越行越慢、扭樽蓋無力、行幾步就喘", short: "肌力下降", label: "過馬路越行越慢、扭樽蓋無力、行幾步就喘" },
      { val: "長新冠後成日攰／一入冷氣房手腳冰凍", short: "易攰手腳凍", label: "長新冠後成日攰／一入冷氣房手腳冰凍" },
      { val: "唔肯定", short: "唔肯定", label: "唔肯定", isNone: true },
    ],
    why: "細胞發電效率同肌肉儲備下降，令體力恢復變慢，亦令糖份同脂肪更難被消耗。",
  },
  gut: {
    id: "gut",
    name: "心腸軸與慢性發炎軸",
    color: "#8B5CF6",
    clip: "02c-q1-gut",
    q1Title: "腸胃、皮膚敏感或者關節痛成日翻發，呢類問題維持咗幾耐？",
    q1Opts: [
      { val: "少於 3 個月（近期先開始）", short: "少於3個月", label: "少於 3 個月（近期先開始）" },
      { val: "3 至 12 個月（時好時壞、反覆發作）", short: "3至12個月", label: "3 至 12 個月（時好時壞、反覆發作）" },
      { val: "超過 1 年（長年斷唔到尾）", short: "超過1年", label: "超過 1 年（長年斷唔到尾）" },
      { val: "照過腸胃鏡話無事，身體依然成日唔妥", short: "鏡檢無事仍唔妥", label: "照過腸胃鏡話無事，身體依然成日唔妥" },
      { val: "唔肯定", short: "唔肯定", label: "唔肯定", isNone: true },
    ],
    why: "腸道屏障同全身慢性發炎連成一線，單靠外塗藥膏或食胃藥只能暫時壓住表面反應。",
  },
  dual: {
    id: "dual",
    name: "雙軌用藥與安全配合軸",
    color: "#10B981",
    clip: "02d-q1-dual",
    q1Title: "講到長期食緊嘅處方西藥，你目前最想搞清楚邊一點？",
    q1Opts: [
      { val: "由最初一粒藥越加越多，唔想越食越虛", short: "藥越加越多", label: "由最初一粒藥越加越多，唔想越食越虛" },
      { val: "見指數食到正常，想知點先有本錢同醫生傾減藥", short: "想知點減藥", label: "見指數食到正常，想知點先有本錢同醫生傾減藥" },
      { val: "食降膽固醇藥後，大髀小腿成日痠軟無力", short: "膽固醇藥痠軟", label: "食降膽固醇藥後，大髀小腿成日痠軟無力" },
      { val: "長年食三高藥配胃藥，個胃依然唔妥兼無力", short: "長期配胃藥", label: "長年食三高藥配胃藥，個胃依然唔妥兼無力" },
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
    badge: "問題 2 / 7 · 三高代謝",
    groupTitle: "血糖血脂與血管訊號",
    axisKey: "metabolic",
    items: [
      { id: "q2_1", text: "手腳唔算肥，但有個明顯肚腩，或者驗出脂肪肝？", short: "肚腩／脂肪肝" },
      { id: "q2_2", text: "體檢驗過血糖、血脂或者膽固醇超標？", short: "血糖／血脂超標" },
      { id: "q2_3", text: "血壓偏高，或者時高時低唔穩定？", short: "血壓偏高唔穩" },
      { id: "q2_4", text: "食完飯特別易眼瞓，或者小傷口慢埋口、睇嘢轉矇？", short: "餐後眼瞓／微血管訊號" },
    ],
  },
  q3: {
    id: "q3",
    clip: "04-q3-mito",
    clipEndSec: CLIP_TRIM_SECONDS["04-q3-mito"],
    badge: "問題 3 / 7 · 能量肌力",
    groupTitle: "體力與肌肉表現",
    axisKey: "mito",
    items: [
      { id: "q3_1", text: "瞓足時間，起身依然散晒、日頭成日唔夠電？", short: "瞓醒依然無電" },
      { id: "q3_2", text: "過馬路越行越慢、行幾步就喘，或者扭樽蓋唔夠力？", short: "行慢氣喘／握力跌" },
      { id: "q3_3", text: "雙腳開始無力、行多兩步腳軟，擔心跌親？", short: "雙腳無力怕跌" },
      { id: "q3_4", text: "入冷氣房手腳冰凍，或者病完、食大餐後個人要攰幾日？", short: "手腳冰凍／恢復慢" },
    ],
  },
  q4: {
    id: "q4",
    clip: "05-q4-gut",
    clipEndSec: CLIP_TRIM_SECONDS["05-q4-gut"],
    badge: "問題 4 / 7 · 心腸發炎",
    groupTitle: "腸胃與慢性發炎",
    axisKey: "gut",
    items: [
      { id: "q4_1", text: "成日胃脹、消化唔好，或者排便唔暢順？", short: "胃脹／排便唔順" },
      { id: "q4_2", text: "濕疹皮膚痕、長年鼻敏感，反反覆覆斷唔到尾？", short: "濕疹／鼻敏感翻發" },
      { id: "q4_3", text: "無跌無扭親，朝早手指僵硬，或者肩頸腰背關節陰陰痛？", short: "手指僵／周身陰痛" },
    ],
  },
  q5: {
    id: "q5",
    clip: "06-q5-meds",
    clipEndSec: CLIP_TRIM_SECONDS["06-q5-meds"],
    badge: "問題 5 / 7 · 處方用藥",
    groupTitle: "每日固定處方西藥",
    axisKey: "dual",
    items: [
      { id: "q5_1", text: "目前每日固定食緊降血壓藥或者降血糖藥？", short: "血壓藥／血糖藥", crossAxis: "metabolic" },
      { id: "q5_2", text: "目前每日固定食緊降膽固醇藥（例如他汀類）？", short: "膽固醇藥（他汀）", crossAxis: "mito" },
      { id: "q5_3", text: "長期配緊胃藥／薄血藥，或者每日固定食緊 3 種或以上西藥？", short: "胃藥／薄血藥／3種以上", crossAxis: "gut" },
    ],
  },
  q6: {
    id: "q6",
    clip: "07-q6-safety",
    clipEndSec: undefined,
    badge: "問題 6 / 7 · 安全確認",
    groupTitle: "近三個月突發或惡化不適",
    axisKey: null,
    items: [
      { id: "q6_1", text: "過去三個月，靜止或行一層樓梯就胸痛、心翳或者氣促？", short: "胸痛心翳氣促", isDanger: true },
      { id: "q6_2", text: "過去三個月，試過起身突然一陣暈、險跌倒或者口齒不清？", short: "突暈／口齒不清", isDanger: true },
      { id: "q6_3", text: "過去三個月，試過大便帶血／黑便、視力驟變或者無故體重急跌？", short: "便血／視力驟變／急瘦", isDanger: true },
    ],
  },
};

export const Q7_GOAL = {
  id: "q7",
  clip: "09-q7-goal",
  badge: "問題 7 / 7",
  title: "如果線下同 Duncan 第一次見面傾，你最希望優先搞掂邊一件事？",
  opts: [
    { val: "搵出肚腩、三高或脂肪肝嘅真正火頭，唔再反彈", short: "搞掂三高脂肪肝", label: "搵出肚腩、三高或脂肪肝嘅真正火頭，唔再反彈" },
    { val: "幫身體細胞叉返電，改善易攰、手腳冰凍同肌力流失", short: "細胞叉電抗疲勞", label: "幫身體細胞叉返電，改善易攰、手腳冰凍同肌力流失" },
    { val: "從源頭處理腸胃唔妥、濕疹敏感或周身慢性痛症", short: "處理腸胃發炎", label: "從源頭處理腸胃唔妥、濕疹敏感或周身慢性痛症" },
    { val: "喺安全唔衝突前提下配合長期西藥，養好身體底氣", short: "配合西藥養底氣", label: "喺安全唔衝突前提下配合長期西藥，養好身體底氣" },
    { val: "想幫屋企人（父母／伴侶）一齊梳理情況", short: "幫屋企人梳理", label: "想幫屋企人（父母／伴侶）一齊梳理情況" },
  ],
};

export function evaluateAxesV2(axis, answers = {}) {
  const safeAxis = Object.hasOwn(AXES_META, axis) ? axis : "metabolic";
  const yesNo = answers.yesNo || {};
  const sc = { metabolic: 2, mito: 2, gut: 2, dual: 1 };
  sc[safeAxis] += 4;
  if (answers.q1 && answers.q1 !== "唔肯定") sc[safeAxis] += 3;

  const confirmedByGroup = {};
  let confirmedCount = 0;

  for (const [groupKey, group] of Object.entries(YES_NO_GROUPS)) {
    const hits = [];
    for (const item of group.items) {
      if (yesNo[item.id] === true) {
        hits.push(item);
        if (group.axisKey) {
          confirmedCount += 1;
          sc[group.axisKey] += 3;
          if (item.crossAxis) sc[item.crossAxis] += 1;
        }
      }
    }
    confirmedByGroup[groupKey] = hits;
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
    confirmedByGroup,
  };
}

export function hasRedFlagsV2(answers = {}) {
  const yesNo = answers.yesNo || {};
  return YES_NO_GROUPS.q6.items.some(item => item.isDanger && yesNo[item.id] === true);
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
  { t: "微電流檢測", s: "即時評估身體各部份功能及健康狀況" },
  { t: "身體成份分析", s: "掌握內臟脂肪、肌肉與水分分佈" },
  { t: "深入聆聽處境與訴求", s: "了解生活習慣、困擾與最想改善目標" },
  { t: "初步分析結果及見解", s: "即場梳理背後核心火頭與方向" },
  { t: "一週深入分析方案（自願）", s: "若同意，交低醫院報告及藥單做詳細評估" },
  { t: "再約下一次見面詳細解讀", s: "一對一講解專屬深度改善計劃" },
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
