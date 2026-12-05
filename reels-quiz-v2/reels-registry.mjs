const VALID_AXES = new Set(["metabolic", "mito", "gut", "dual"]);

// 完整保留 V1 舊片（含原七大專頁轉向與舊 Day 01–30 ManyChat 連結）嘅 ?day= 映射，絕不撞車
export const LEGACY_DAY_TO_AXIS = Object.freeze({
  "01": "metabolic", "02": "metabolic", "03": "metabolic", "04": "metabolic", "05": "dual",
  "06": "mito", "07": "metabolic", "08": "metabolic", "09": "mito", "10": "gut",
  "11": "gut", "12": "dual", "13": "mito", "14": "gut", "15": "dual",
  "16": "mito", "17": "metabolic", "18": "gut", "19": "gut", "20": "metabolic",
  "21": "mito", "22": "metabolic", "23": "gut", "24": "mito", "25": "dual",
  "26": "metabolic", "27": "metabolic", "28": "mito", "29": "mito", "30": "gut",
});

const AXIS_DEFAULT_HINT = {
  metabolic: "先用 2 分鐘睇清你目前三高、血脂同代謝負荷嘅核心源頭。",
  dual: "先用 2 分鐘梳理長期用藥與日常代謝之間點樣安全配合。",
  mito: "先用 2 分鐘測清體力透支、肌力流失同細胞發電嘅真正突破口。",
  gut: "先用 2 分鐘排查腸道屏障同全身慢性發炎嘅底層訊號。",
};

export const REELS_REGISTRY = Object.freeze([
  // （一）三高（01–09）
  { id: "r01", day: "01", axis: "metabolic", category: "三高", title: "01｜準時食藥兼覆診，報告依然超標", hookHint: "準時食藥報告依然超標？先睇清平時生活漏咗邊一環。" },
  { id: "r02", day: "02", axis: "metabolic", category: "三高", title: "02｜驗出三高想自救，網上方法五花八門", hookHint: "唔使再自己撞彩，先測清你嘅第一步應該點行。" },
  { id: "r03", day: "03", axis: "metabolic", category: "三高", title: "03｜戒口戒到好苦，身體依然無起色", hookHint: "戒口好辛苦依然無起色？先找出真正拖住代謝嘅原因。" },
  { id: "r04", day: "04", axis: "metabolic", category: "三高", title: "04｜平時唔係大魚大肉，一樣有三高", hookHint: "食得清淡一樣超標？先梳理隱藏嘅糖脂與發炎負荷。" },
  { id: "r05", day: "05", axis: "metabolic", category: "三高", title: "05｜正式驗出超標，醫生提早講要準備食藥", hookHint: "想把握黃金調整期？先睇清最值得優先處理嘅指標。" },
  { id: "r06", day: "06", axis: "metabolic", category: "三高", title: "06｜三高超標想趁早止損，唔知排邊樣做先", hookHint: "一次改十樣好易散，先排清屬於你嘅優先次序。" },
  { id: "r07", day: "07", axis: "metabolic", category: "三高", title: "07｜戒晒口又做運動，數字都係反反覆覆", hookHint: "數字反覆唔代表你唔夠努力，先查清底層卡關位。" },
  { id: "r08", day: "08", axis: "metabolic", category: "三高", title: "08｜只係盯住報告一個紅字，忽略全身連動", hookHint: "紅字只係結果，先由整體代謝、睡眠同發炎一齊睇清。" },
  { id: "r09", day: "09", axis: "metabolic", category: "三高", title: "09｜見完醫生決心改，過幾日又打回原形", hookHint: "唔靠死忍意志力，先搵出最易落手嘅關鍵一步。" },

  // （二）三高用藥（10–16）
  { id: "r10", day: "10", axis: "dual", category: "用藥", title: "10｜加完藥半年又再加，擔心越食越多", hookHint: "唔想每隔半年就加藥？先梳理點樣由生活減輕血管壓力。" },
  { id: "r11", day: "11", axis: "dual", category: "用藥", title: "11｜跟足食藥，數字依然上上落落", hookHint: "跟足食藥數字仍波動？先測清藥以外拖住你嘅因素。" },
  { id: "r12", day: "12", axis: "dual", category: "用藥", title: "12｜食藥後有不適，唔知點同醫生講又唔敢停", hookHint: "絕不建議自行停藥，先理清身體訊號同安全配合方向。" },
  { id: "r13", day: "13", axis: "dual", category: "用藥", title: "13｜成疊藥袋越積越多，想改又無從入手", hookHint: "藥袋越多越要分清先後，先一步步梳理你嘅現況。" },
  { id: "r14", day: "14", axis: "dual", category: "用藥", title: "14｜準時食藥照舊過活，個人越嚟越無神", hookHint: "報告過關但個人無神？先查清身體底氣同養份消耗。" },
  { id: "r15", day: "15", axis: "dual", category: "用藥", title: "15｜覆診得幾分鐘，返屋企仲有一堆疑問", hookHint: "覆診時間太短？先用呢份評估幫你整理最核心嘅問題。" },
  { id: "r16", day: "16", axis: "dual", category: "用藥", title: "16｜食緊三高藥好驚相沖，乜都唔敢亂試", hookHint: "用藥期間最緊要安全無衝突，先記低你目前嘅處方情況。" },

  // （三）肌少症（17–24）
  { id: "r17", day: "17", axis: "mito", category: "肌少", title: "17｜一個人住，最怕第日行唔郁要靠人", hookHint: "想保持行動自如唔靠人？先測清肌力同體能儲備。" },
  { id: "r18", day: "18", axis: "mito", category: "肌少", title: "18｜兩老互相照應，最怕其中一個先跌低", hookHint: "守住雙腳力量先守得住生活自主，先做個初步檢視。" },
  { id: "r19", day: "19", axis: "mito", category: "肌少", title: "19｜年紀大想練返肌肉，又怕傷膝傷腰", hookHint: "保肌肉唔使盲目做劇烈運動，先睇清體力同營養底氣。" },
  { id: "r20", day: "20", axis: "mito", category: "肌少", title: "20｜一攰就坐低抖，點知越抖越無力", hookHint: "越抖越無力係肌力流失警號，先搵出扭轉嘅切入點。" },
  { id: "r21", day: "21", axis: "mito", category: "肌少", title: "21｜覺得腳力開始跌，想趁早拉返起", hookHint: "察覺腳力開始跌就係最好時機，先測清核心主軸。" },
  { id: "r22", day: "22", axis: "mito", category: "肌少", title: "22｜驚跌親少咗出街，腳越嚟越無力", hookHint: "唔想活動範圍越縮越細？先由肌力同能量代謝睇起。" },
  { id: "r23", day: "23", axis: "mito", category: "肌少", title: "23｜唔甘心老咗就自然無力，想保住行動力", hookHint: "年紀大唔等於要認命無力，先測清你嘅改善空間。" },
  { id: "r24", day: "24", axis: "mito", category: "肌少", title: "24｜日日散步耍太極，腳力依然越嚟越差", hookHint: "日日郁但腳力仍跌？先查清細胞發電同蛋白質吸收。" },

  // （四）線粒體／代謝（25–30）
  { id: "r25", day: "25", axis: "mito", category: "線粒體", title: "25｜照鏡發覺近年突然殘得好快", hookHint: "近年突然殘得快、精神跌？先排查線粒體與慢性發炎。" },
  { id: "r26", day: "26", axis: "mito", category: "線粒體", title: "26｜有三高之後，發覺自己越嚟越易攰", hookHint: "三高同易攰往往連埋一齊，先測清細胞發電同能量消耗狀態。" },
  { id: "r27", day: "27", axis: "mito", category: "線粒體", title: "27｜退休多咗時間，精神體力反而唔夠用", hookHint: "想有精神體力享受退休生活？先測清細胞發電狀態。" },
  { id: "r28", day: "28", axis: "mito", category: "線粒體", title: "28｜一攰就靠咖啡甜嘢頂，越頂越虛", hookHint: "靠咖啡甜品吊命越飲越虛？先查清長期無電嘅根源。" },
  { id: "r29", day: "29", axis: "mito", category: "線粒體", title: "29｜食一餐重口味，個人要攰足兩日", hookHint: "食餐豐富少少就斷電攰足兩日？先測清你嘅能量同代謝承受力。" },
  { id: "r30", day: "30", axis: "mito", category: "線粒體", title: "30｜過咗某個年紀，精神體力報告一齊急跌", hookHint: "精神、體力同報告一齊跌？先排清次序搵出突破口。" },

  // 戰線二：Live 01–09 直播精華入口
  { id: "live01", axis: "metabolic", category: "Live精華", title: "Live 01｜三高與糖脂代謝核心解析", hookHint: "由直播精華進入：先花 2 分鐘梳理你目前最迫切的健康主軸。" },
  { id: "live02", axis: "metabolic", category: "Live精華", title: "Live 02｜脂肪肝與隱性內臟脂肪", hookHint: "由直播精華進入：先花 2 分鐘梳理你目前最迫切的健康主軸。" },
  { id: "live03", axis: "dual", category: "Live精華", title: "Live 03｜長期西藥與身體底氣配合", hookHint: "由直播精華進入：先花 2 分鐘梳理長期用藥與日常安全配合。" },
  { id: "live04", axis: "mito", category: "Live精華", title: "Live 04｜線粒體發電與長期疲勞", hookHint: "由直播精華進入：先花 2 分鐘測清細胞能量與體力透支訊號。" },
  { id: "live05", axis: "mito", category: "Live精華", title: "Live 05｜肌少症與下肢行動力守護", hookHint: "由直播精華進入：先花 2 分鐘檢視肌力與行動力儲備。" },
  { id: "live06", axis: "gut", category: "Live精華", title: "Live 06｜心腸軸與慢性發炎源頭", hookHint: "由直播精華進入：先花 2 分鐘排查腸道屏障與慢性發炎訊號。" },
  { id: "live07", axis: "metabolic", category: "Live精華", title: "Live 07｜血壓波動與血管微循環", hookHint: "由直播精華進入：先花 2 分鐘梳理血壓與血管負荷。" },
  { id: "live08", axis: "dual", category: "Live精華", title: "Live 08｜覆診報告解讀與排優先次序", hookHint: "由直播精華進入：先花 2 分鐘幫你整理最迫切嘅改善次序。" },
  { id: "live09", axis: "mito", category: "Live精華", title: "Live 09｜50+ 全面抗衰與能量修復", hookHint: "由直播精華進入：先花 2 分鐘搵出扭轉現況嘅突破口。" },

  // 原七大專頁舊片（經 ManyChat 引導 Node 承接進入）
  { id: "s_foodcoma", axis: "metabolic", category: "七大徵狀", title: "舊片｜飯氣攻心／餐後眼瞓", hookHint: "飯氣攻心往往同血糖波動及糖脂代謝有關，先花 2 分鐘睇清你最迫切嘅主軸。" },
  { id: "s_numbness", axis: "metabolic", category: "七大徵狀", title: "舊片｜手腳麻痺", hookHint: "手腳麻痺有機會同微血管循環及代謝負荷相關，先做個初步評估梳理方向。" },
  { id: "s_cramps", axis: "mito", category: "七大徵狀", title: "舊片｜半夜抽筋", hookHint: "經常性抽筋好多時同細胞能量、循環養份及肌力狀態有關，先做評估排清次序。" },
  { id: "s_sarcopenia", axis: "mito", category: "七大徵狀", title: "舊片｜肌少症／腳力跌", hookHint: "肌力同行動力流失同細胞發電效率息息相關，先花 2 分鐘檢視體能底氣。" },
  { id: "s_diasthenia", axis: "mito", category: "七大徵狀", title: "舊片｜長期無力易攰", hookHint: "長期無力易攰係細胞能量透支嘅警號，先做評估搵出核心突破口。" },
  { id: "s_nocturia", axis: "mito", category: "七大徵狀", title: "舊片｜夜尿頻繁", hookHint: "夜尿唔止係膀胱問題，亦有機會同睡眠修復、循環及能量狀態相關，先做評估睇清根源。" },
  { id: "s_awakening", axis: "mito", category: "七大徵狀", title: "舊片｜半夜早醒難再瞓", hookHint: "早醒淺眠會拖低日間修復同細胞發電，先花 2 分鐘評估你嘅核心負荷。" },
]);

const BY_ID = new Map(REELS_REGISTRY.map(entry => [entry.id.toLowerCase(), entry]));

export function resolveEntry(searchInput = "") {
  const params = searchInput instanceof URLSearchParams
    ? searchInput
    : new URLSearchParams(typeof searchInput === "string" ? searchInput : "");

  const reelParam = (params.get("reel") || "").trim().toLowerCase();
  const axisParam = (params.get("axis") || "").trim().toLowerCase();
  const rawDay = (params.get("day") || "").trim();
  const dayParam = /^\d{1,2}$/.test(rawDay) ? rawDay.padStart(2, "0") : "";
  const srcParam = (params.get("src") || "").trim().toLowerCase();
  const entryParam = (params.get("entry") || "").trim();

  if (reelParam && BY_ID.has(reelParam)) {
    const entry = BY_ID.get(reelParam);
    const axis = VALID_AXES.has(axisParam) ? axisParam : entry.axis;
    return {
      reelId: entry.id,
      day: entry.day || "01",
      axis,
      title: entry.title,
      hookHint: entry.hookHint,
      sourceType: entry.id.startsWith("live") ? "live" : "reel",
      src: srcParam,
      entryId: entryParam,
    };
  }

  const hasLegacyDay = Boolean(dayParam && Object.hasOwn(LEGACY_DAY_TO_AXIS, dayParam));
  if (VALID_AXES.has(axisParam)) {
    return {
      reelId: hasLegacyDay ? `day${dayParam}` : "r01",
      day: hasLegacyDay ? dayParam : "01",
      axis: axisParam,
      title: hasLegacyDay ? `舊片入口 Day ${dayParam}` : `自訂主軸（${axisParam}）`,
      hookHint: AXIS_DEFAULT_HINT[axisParam],
      sourceType: hasLegacyDay ? "legacy" : "axis",
      src: srcParam,
      entryId: entryParam,
    };
  }

  if (hasLegacyDay) {
    const legacyAxis = LEGACY_DAY_TO_AXIS[dayParam];
    return {
      reelId: `day${dayParam}`,
      day: dayParam,
      axis: legacyAxis,
      title: `舊片入口 Day ${dayParam}`,
      hookHint: AXIS_DEFAULT_HINT[legacyAxis],
      sourceType: "legacy",
      src: srcParam,
      entryId: entryParam,
    };
  }

  const fallback = REELS_REGISTRY[0];
  return {
    reelId: fallback.id,
    day: fallback.day || "01",
    axis: fallback.axis,
    title: fallback.title,
    hookHint: fallback.hookHint,
    sourceType: "default",
    src: srcParam,
    entryId: entryParam,
  };
}
