import { bootCloud } from "/daily-preview/cloud.mjs";
(async function () {
      const CLOUD = await bootCloud();
      const STORAGE_KEY = 'ms_lai_30d_5prod_meals_v2';
      const REMINDER_KEY = 'ms_lai_30d_reminders_v2';
      const START_DATE = '2026-11-23';
      const END_DATE = '2027-01-31';
      const V2_START_DATE = '2026-12-16';
      const BASELINE_WEIGHT = 39.0;
      const MEALS = [
        { key: 'breakfast', label: '🌅 早餐' },
        { key: 'lunch', label: '☀️ 午餐' },
        { key: 'snack', label: '🍵 加餐／小點' },
        { key: 'dinner', label: '🌙 晚餐' }
      ];
      const V2_TEXT_BINDINGS = [
        ['input-snack-time', 'snackTime'],
        ['input-meal-feeling', 'mealFeeling'],
        ['input-note-enzyme', 'noteEnzyme'],
        ['input-note-probiotic', 'noteProbiotic'],
        ['input-note-gut', 'noteGut'],
        ['input-note-asta', 'noteAsta'],
        ['input-note-q10', 'noteQ10'],
        ['input-ankle-note', 'ankleNote'],
        ['input-bedtime-breathing', 'bedtimeBreathing'],
        ['input-gratitude-1', 'gratitude1'],
        ['input-gratitude-2', 'gratitude2'],
        ['input-gratitude-3', 'gratitude3'],
        ['input-daily-share', 'dailyShare'],
        ['input-weight-note', 'weightNote'],
        ['input-edema-note', 'edemaNote'],
        ['input-nocturia-note', 'nocturiaNote'],
        ['input-stool-note', 'stoolNote'],
        ['input-bp-note', 'bpNote']
      ];
      const WEEKLY_LEVELS = [
        { lv: 1, stars: 7,  icon: '🌱', title: '暖胃起步星章',     msg: '好叻呀 Ms Lai！完成第一個 7 天打卡！你已經幫腸胃同生活建立咗一份好安穩嘅節奏，身體正慢慢儲返元氣！' },
        { lv: 2, stars: 14, icon: '🌿', title: '穩健長肉星章',     msg: '太出色啦！已經集齊 14 顆金星！兩星期嘅細心堅持好唔簡單，腸胃同體力都喺度一步步變穩陣！' },
        { lv: 3, stars: 21, icon: '🌸', title: '元氣綻放星章',     msg: '21 顆金星到手！三個星期從無偷懶，呢份自律同錫自己嘅心意真係好值得為自己大力拍掌！' },
        { lv: 4, stars: 28, icon: '👑', title: '30 天同行金冠',    msg: '嘩！28 顆金星・正式榮升金冠等級！一路咁用心分享每餐同照顧自己，腸胃、力氣同好氣色正慢慢返緊嚟！' },
        { lv: 5, stars: 35, icon: '💎', title: '黃金活力勳章',     msg: '35 顆金星閃閃發光！五個星期嘅穩步堅持，已經將好習慣變成你身體最自然嘅保護盾！' },
        { lv: 6, stars: 42, icon: '🏆', title: '守護心胃大師章',   msg: '42 顆金星超凡紀錄！你用行動證明慢慢行一樣可以行得好遠、好穩，真心好欣賞你！' },
        { lv: 7, stars: 49, icon: '🌟', title: '健康奇蹟滿星殿堂', msg: '49 顆金星大滿貫！七個星期滿滿用心照顧自己，你已經為身體累積咗非常紮實嘅健康底氣！' }
      ];
      const V2_FEEDBACK = {
        dietWarmBreakfast: {
          done: '✅ 好叻！暖胃熟食早餐最錫腸胃，安心又舒服！',
          missed: '💛 多謝你照實記低！唔使有壓力，輕鬆揀自己食得落嘅暖食就最啱。'
        },
        dietCalciumTiming: {
          done: '✅ 做得好好！鈣片同奶類避開朝早隻藥，吸收最安心！',
          missed: '💛 多謝你主動記低！完全唔使自責，得閒想飲奶可以試下搬去下午茶就自然隔開咗。'
        },
        ankleExercise: {
          full: '✅ 超出色！坐姿勾腳尖做齊 2–3 組，幫雙腳回暖消腫又慢慢長腿力！',
          partial: '🌱 有郁動就已經好叻！就算只係做咗幾下，雙腳血液循環都即刻受惠！',
          rest: '💛 今日畀雙腳唞下都係照顧自己！聽日睇電視坐穩順手勾幾下腳尖就得。'
        },
        breathing36: {
          done: '✅ 好溫柔嘅照顧！3–6 慢吐氣幫胸口放鬆又助好瞓！',
          missed: '💛 唔緊要呀！而家順手鼻輕吸 3 秒、嘟嘴慢吐 6 秒做兩次都已經好舒服。'
        },
        edema: {
          none: '✅ 太好啦！雙腳無腫無凹印，身體水分平衡好穩陣！',
          mild: '🌱 記低少少腫好有用！今日食得清淡少湯、坐穩做幾下勾腳尖，並對照埋血壓同體重。',
          moderate: '💛 多謝你即時記低明顯腳腫！請留意體重有否急升、血壓及呼吸狀況，必要時聯絡 Duncan／醫護。',
          unchecked: '💛 唔緊要呀！陣間坐低換衫或者浸腳嗰陣順手輕按腳踝睇一睇就得。'
        },
        nocturia: {
          '0': '✅ 一覺瞓到天光，夜間排水同睡眠都好平穩！',
          '1': '✅ 夜尿 1 次屬平穩範圍，有記錄就幫到我哋對照體重同血壓！',
          '2': '🌱 記低 2 次好清晰！幫手對照昨日飲水／湯水時間同血壓走勢。',
          '3+': '💛 辛苦你夜晚起身幾次啦！呢個記錄好重要，可以同血壓、體重一齊對照搵出原因。'
        }
      };

      let records = {};
      let chartInstance = null;
      let reminderTimer = null;
      let soundEnabled = true;
      let audioCtx = null;

      // Web Audio API 清脆溫馨音效（零外部音檔，完全離線可用）
      function ensureAudioCtx() {
        if (!soundEnabled) return null;
        try {
          const AudioContextClass = window.AudioContext || window.webkitAudioContext;
          if (!AudioContextClass) return null;
          if (!audioCtx) audioCtx = new AudioContextClass();
          if (audioCtx.state === 'suspended') audioCtx.resume();
          return audioCtx;
        } catch (e) {
          return null;
        }
      }

      // 輕點打卡／拍完相片的溫柔「叮」音效
      function playTapChime() {
        const ctx = ensureAudioCtx();
        if (!ctx) return;
        try {
          const now = ctx.currentTime;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(784, now); // G5
          osc.frequency.exponentialRampToValueAtTime(1046.5, now + 0.11); // C6
          gain.gain.setValueAtTime(0.001, now);
          gain.gain.linearRampToValueAtTime(0.14, now + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.24);
        } catch (e) {}
      }

      // 儲存打卡完成時的喜悅上行金星和弦音效
      function playCelebrationFanfare() {
        const ctx = ensureAudioCtx();
        if (!ctx) return;
        try {
          const now = ctx.currentTime;
          const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5]; // C5 E5 G5 C6 E6
          notes.forEach((freq, idx) => {
            const t = now + idx * 0.095;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = idx === notes.length - 1 ? 'triangle' : 'sine';
            osc.frequency.setValueAtTime(freq, t);
            gain.gain.setValueAtTime(0.001, t);
            gain.gain.linearRampToValueAtTime(0.18, t + 0.025);
            gain.gain.exponentialRampToValueAtTime(0.001, t + (idx === notes.length - 1 ? 0.65 : 0.32));
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(t);
            osc.stop(t + 0.7);
          });
        } catch (e) {}
      }

      // 完成一週打卡的華麗多聲部豎琴升級音效
      function playWeeklyUpgradeFanfare() {
        const ctx = ensureAudioCtx();
        if (!ctx) return;
        try {
          const now = ctx.currentTime;
          const chord = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.5, 1567.98, 2093.0];
          chord.forEach((freq, idx) => {
            const t = now + idx * 0.085;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = idx >= 5 ? 'triangle' : 'sine';
            osc.frequency.setValueAtTime(freq, t);
            gain.gain.setValueAtTime(0.001, t);
            gain.gain.linearRampToValueAtTime(0.18, t + 0.03);
            gain.gain.exponentialRampToValueAtTime(0.001, t + (idx === chord.length - 1 ? 1.15 : 0.55));
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(t);
            osc.stop(t + 1.2);
          });
        } catch (e) {}
      }

      function formatChineseFullDate(dateStr) {
        const d = new Date(dateStr + 'T00:00:00');
        const weekdays = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
        const y = d.getFullYear();
        const m = d.getMonth() + 1;
        const day = d.getDate();
        return `${y}年${m}月${day}日（${weekdays[d.getDay()]}）`;
      }

      function shiftDate(dateStr, deltaDays) {
        const d = new Date(dateStr + 'T00:00:00');
        d.setDate(d.getDate() + deltaDays);
        const yyyy = d.getFullYear();
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        const dd = String(d.getDate()).padStart(2, '0');
        const nextStr = `${yyyy}-${mm}-${dd}`;
        if (nextStr < START_DATE) return START_DATE;
        if (nextStr > END_DATE) return END_DATE;
        return nextStr;
      }

      function loadStorage(key, fallback) { return key === STORAGE_KEY ? CLOUD.records : (CLOUD.reminder || fallback); }
      function saveStorage(key, val) {
        if (key === REMINDER_KEY) { CLOUD.reminder = val; if (CLOUD.ready) scheduleCloudSave(); }
        return true;
      }

      let toastTimeout = null;
      function showToast(msg) {
        const el = document.getElementById('toast');
        el.textContent = msg;
        el.classList.remove('hidden');
        if (toastTimeout) clearTimeout(toastTimeout);
        toastTimeout = setTimeout(() => el.classList.add('hidden'), 2800);
      }

      function getDayNumber(dateStr) {
        const start = new Date(START_DATE + 'T00:00:00');
        const cur = new Date(dateStr + 'T00:00:00');
        const diff = Math.round((cur - start) / 86400000) + 1;
        return Math.max(1, diff);
      }

      function getDefaultDate() {
        const now = new Date();
        const yyyy = now.getFullYear();
        const mm = String(now.getMonth() + 1).padStart(2, '0');
        const dd = String(now.getDate()).padStart(2, '0');
        const todayStr = `${yyyy}-${mm}-${dd}`;
        if (todayStr >= START_DATE && todayStr <= END_DATE) return todayStr;
        return START_DATE;
      }

      function createEmptyV2() {
        return {
          completed: false,
          dietWarmBreakfast: '',
          dietCalciumTiming: '',
          dietLowSaltNoTrigger: '',
          dietMidMorningMilk: '',
          ankleExercise: '',
          breathing36: '',
          dailyShare: '',
          snackTime: '',
          mealFeeling: '',
          noteEnzyme: '',
          noteProbiotic: '',
          noteGut: '',
          noteAsta: '',
          noteQ10: '',
          ankleNote: '',
          bedtimeBreathing: '',
          gratitude1: '',
          gratitude2: '',
          gratitude3: '',
          weightNote: '',
          edemaNote: '',
          nocturiaNote: '',
          stoolNote: '',
          bpNote: '',
          edema: '',
          nocturia: '',
          weightSkipped: false,
          bpSkipped: false
        };
      }

      function isRecordCompleted(r) {
        if (!r) return false;
        if (!r.v2) return true; // 完整保留 12/16 前所有過往打卡星星
        return Boolean(r.v2.completed);
      }

      function createEmptyRecord(dateStr) {
        return {
          date: dateStr,
          enzymeMl: null,
          probioticDone: false,
          gutDone: false,
          astaDone: false,
          q10Done: false,
          probioticStatus: '',
          gutStatus: '',
          astaStatus: '',
          q10Status: '',
          weight: '',
          sbp: '',
          dbp: '',
          intakePct: null,
          comfort: '',
          stoolCount: '',
          stoolType: '',
          notes: '',
          v2: createEmptyV2(),
          meals: {
            breakfast: { note: '', photos: [] },
            lunch: { note: '', photos: [] },
            snack: { note: '', photos: [] },
            dinner: { note: '', photos: [] }
          }
        };
      }

      let formState = createEmptyRecord(getDefaultDate());
      records = loadStorage(STORAGE_KEY, {});
      const defaultReminder = {
        morning: '08:00',
        evening: '20:30',
        phoneEnabled: true,
        phone: '',
        emailEnabled: true,
        email: '',
        tasksEnabled: true,
        onboarded: false
      };
      let savedReminder = { ...defaultReminder, ...loadStorage(REMINDER_KEY, {}) };
      document.getElementById('input-morning-time').value = savedReminder.morning || '08:00';
      document.getElementById('input-evening-time').value = savedReminder.evening || '20:30';
      document.getElementById('chk-phone-remind').checked = Boolean(savedReminder.phoneEnabled);
      document.getElementById('input-user-phone').value = savedReminder.phone || '';
      document.getElementById('chk-email-remind').checked = Boolean(savedReminder.emailEnabled);
      document.getElementById('input-user-email').value = savedReminder.email || '';
      document.getElementById('chk-tasks-remind').checked = Boolean(savedReminder.tasksEnabled);
      updateReminderBadge(savedReminder);
      updateGoogleCalLinks(savedReminder.morning, savedReminder.evening);

      function loadDateToForm(dateStr) {
        if (!CLOUD.loading && CLOUD.ready && dateStr !== formState.date) { switchCloudDay(dateStr); return; }
        const existing = records[dateStr];
        if (existing) {
          const base = createEmptyRecord(dateStr);
          const mergedV2 = existing.v2 ? { ...createEmptyV2(), ...existing.v2 } : { ...createEmptyV2(), completed: true };
          formState = {
            ...base,
            ...existing,
            date: dateStr,
            probioticStatus: existing.probioticStatus || (existing.probioticDone ? 'done' : ''),
            gutStatus: existing.gutStatus || (existing.gutDone ? 'done' : ''),
            astaStatus: existing.astaStatus || (existing.astaDone ? 'done' : ''),
            q10Status: existing.q10Status || (existing.q10Done ? 'done' : ''),
            v2: mergedV2,
            meals: {
              breakfast: { note: existing.meals?.breakfast?.note || '', photos: [...(existing.meals?.breakfast?.photos || [])] },
              lunch: { note: existing.meals?.lunch?.note || '', photos: [...(existing.meals?.lunch?.photos || [])] },
              snack: { note: existing.meals?.snack?.note || '', photos: [...(existing.meals?.snack?.photos || [])] },
              dinner: { note: existing.meals?.dinner?.note || '', photos: [...(existing.meals?.dinner?.photos || [])] }
            }
          };
        } else {
          formState = createEmptyRecord(dateStr);
        }
        clearMissingHighlights();
        renderFormUI(getDayNumber(dateStr));
      }

      function getTotalPhotosForRecord(r) {
        if (!r || !r.meals) return 0;
        return MEALS.reduce((sum, m) => sum + ((r.meals[m.key]?.photos || []).length), 0);
      }

      function updateFluidHint() {
        let ml = 0;
        if (formState.enzymeMl > 0) ml += formState.enzymeMl * 3; // 原液配兩倍水 = 3倍總液體
        if (formState.gutDone) ml += 20;
        document.getElementById('fluid-product-hint').textContent = `產品流質估計：${ml} mL`;
      }

      function renderFormUI(dayNum) {
        if (!formState.v2) formState.v2 = createEmptyV2();
        document.getElementById('input-date').value = formState.date;
        document.getElementById('day-number-pill').textContent = `第 ${dayNum} 天`;
        document.getElementById('hero-date-display').textContent = formatChineseFullDate(formState.date);
        const todayReal = getDefaultDate();
        const todayTag = document.getElementById('day-today-tag');
        if (formState.date === todayReal) {
          todayTag.textContent = '今日';
          todayTag.className = 'px-2.5 py-0.5 rounded-full text-xs font-semibold bg-white/25 text-white';
        } else if (formState.date < todayReal) {
          todayTag.textContent = isRecordCompleted(records[formState.date]) ? '⭐ 已完成回顧' : '補填／回顧';
          todayTag.className = 'px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-200/30 text-amber-100';
        } else {
          todayTag.textContent = '預覽未來日子';
          todayTag.className = 'px-2.5 py-0.5 rounded-full text-xs font-semibold bg-white/15 text-teal-100';
        }
        document.getElementById('btn-prev-day').disabled = formState.date <= START_DATE;
        document.getElementById('btn-prev-day').classList.toggle('opacity-40', formState.date <= START_DATE);
        document.getElementById('btn-next-day').disabled = formState.date >= END_DATE;
        document.getElementById('btn-next-day').classList.toggle('opacity-40', formState.date >= END_DATE);

        const phaseBanner = document.getElementById('phase-banner');
        const enzymeHint = document.getElementById('enzyme-target-hint');
        if (formState.date >= V2_START_DATE) {
          phaseBanner.innerHTML = '12/30 新共識：日本果蔬綜合酵素微調至 <strong>15 mL／日</strong>（配溫水，目標 30 mL）；<strong>不勉強加餐</strong>（有食先自填時間與內容）；每晚加做<strong>睡前深呼吸＋三件小事感恩記錄</strong>。每一題都留咗空位畀你寫真實感受，完成後按底部「保存」即可 💛';
          enzymeHint.textContent = '12/30 共識上調至 15 mL/日（配微溫水小口飲），漸進朝 30 mL 目標滋養腸道生態與心腸軸';
        } else if (dayNum <= 14) {
          phaseBanner.textContent = '基礎期（11/23–12/06）：酵素 10 mL／日，其餘四品按正常份量服用，每餐拍照記錄。';
          enzymeHint.textContent = '基礎期紀錄：10 mL（配溫水計入限水）';
        } else {
          phaseBanner.textContent = '過渡期（12/07–12/15）：維持 10 mL 酵素觀察零咳嗽，同步完成三科覆診檢視。';
          enzymeHint.textContent = '維持 10 mL（配溫水隨餐／餐前小口飲）';
        }

        const visitText = document.getElementById('next-visit-text');
        if (formState.date === '2026-12-07') {
          visitText.textContent = '🏥 12月7日 內科覆診紀錄（已預約 2027/04/12 HSA 核子掃描）';
        } else if (formState.date === '2026-12-08') {
          visitText.textContent = '🥗 12月8日 營養部覆診紀錄';
        } else if (formState.date === '2026-12-11') {
          visitText.textContent = '🏥 12月11日 免疫科覆診紀錄';
        } else {
          visitText.textContent = '📅 重要備忘：伊利沙伯醫院 HSA 核子掃描（2027年4月12日 09:00）｜⚠️ 須於 2027年3月29日前交費，否則自動取消！';
        }

        // 酵素
        document.querySelectorAll('.enzyme-btn').forEach(btn => {
          const val = Number(btn.dataset.enzyme);
          const sel = formState.enzymeMl === val;
          btn.classList.toggle('choice-selected', sel && val > 0);
          btn.classList.toggle('choice-missed', sel && val === 0);
        });
        const badge = document.getElementById('enzyme-status-badge');
        const enzFb = document.getElementById('feedback-enzyme');
        if (formState.enzymeMl === null) {
          badge.textContent = '未選';
          badge.className = 'text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-200 text-slate-700 shrink-0';
          enzFb.className = 'hidden';
        } else if (formState.enzymeMl === 0) {
          badge.textContent = '今日未飲';
          badge.className = 'text-xs font-semibold px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 shrink-0';
          enzFb.textContent = '💛 記低今日未飲都好清楚，唔使有壓力，聽日再配溫水小口飲就得！';
          enzFb.className = 'warm-note-pill';
        } else {
          badge.textContent = `已飲 ${formState.enzymeMl} mL`;
          badge.className = 'text-xs font-semibold px-2.5 py-1 rounded-full bg-teal-100 text-teal-800 shrink-0';
          enzFb.textContent = `✅ 好叻！已飲 ${formState.enzymeMl} mL 日本果蔬綜合酵素，持續滋養腸道微生態與心腸軸！`;
          enzFb.className = 'done-note-pill';
        }

        // 其餘四品（無打勾符號，配各自備註與感受空位）
        setProductChoice('probiotic', formState.probioticStatus, '今日已食 1 包', '三效益生菌');
        setProductChoice('gut', formState.gutStatus, '今日已食 1 包', '腸快適');
        setProductChoice('asta', formState.astaStatus, '今日已服用', '蝦青素');
        setProductChoice('q10', formState.q10Status, '今日已服用', 'Q10');
        updateFluidHint();

        // 新項目：飲食提醒＋坐姿勾腳運動＋3-6呼吸＋水腫與夜尿
        document.querySelectorAll('.v2-btn').forEach(btn => {
          const k = btn.dataset.v2Key;
          const v = btn.dataset.v2Val;
          const cur = formState.v2[k] || '';
          const isDone = v === 'done' || v === 'full' || (k === 'edema' && v === 'none') || (k === 'nocturia' && (v === '0' || v === '1'));
          const isPartial = v === 'partial' || (k === 'edema' && v === 'mild') || (k === 'nocturia' && v === '2');
          const isMissed = v === 'missed' || v === 'rest' || (k === 'edema' && (v === 'moderate' || v === 'unchecked')) || (k === 'nocturia' && v === '3+');
          btn.classList.toggle('choice-done', cur === v && isDone);
          btn.classList.toggle('choice-partial', cur === v && isPartial);
          btn.classList.toggle('choice-missed', cur === v && isMissed);
        });
        Object.keys(V2_FEEDBACK).forEach(k => {
          const fbEl = document.getElementById(`feedback-${k}`);
          if (!fbEl) return;
          const val = formState.v2[k] || '';
          if (!val) {
            fbEl.className = 'hidden';
            fbEl.textContent = '';
          } else {
            fbEl.textContent = V2_FEEDBACK[k][val] || '';
            const isWarm = val === 'missed' || val === 'rest' || val === 'moderate' || val === 'unchecked' || val === '3+';
            fbEl.className = isWarm ? 'warm-note-pill' : 'done-note-pill';
          }
        });

        // 四餐文字與相片
        MEALS.forEach(m => {
          const noteVal = formState.meals[m.key].note || '';
          document.getElementById(`note-${m.key}`).value = noteVal;
          const skipBtn = document.querySelector(`[data-meal-skip="${m.key}"]`);
          if (skipBtn) skipBtn.classList.toggle('quick-chip-active', noteVal.includes('未食') || noteVal.includes('無加餐'));
          renderMealPhotoGrid(m.key);
        });
        document.getElementById('meal-photo-total-badge').textContent = `今日已傳 ${getTotalPhotosForRecord(formState)} 張`;

        // 食量與感受
        document.querySelectorAll('.intake-btn').forEach(btn => {
          btn.classList.toggle('choice-selected', Number(btn.dataset.intake) === formState.intakePct);
        });
        document.querySelectorAll('.comfort-btn').forEach(btn => {
          btn.classList.toggle('choice-selected', btn.dataset.comfort === formState.comfort);
        });

        // 體重與血壓
        document.getElementById('input-weight').value = formState.weight;
        const wSkipBtn = document.getElementById('btn-weight-skip');
        if (wSkipBtn) wSkipBtn.classList.toggle('quick-chip-active', Boolean(formState.v2.weightSkipped));
        updateWeightHint();

        document.getElementById('input-sbp').value = formState.sbp || '';
        document.getElementById('input-dbp').value = formState.dbp || '';
        const bpSkipBtn = document.getElementById('btn-bp-skip');
        if (bpSkipBtn) bpSkipBtn.classList.toggle('quick-chip-active', Boolean(formState.v2.bpSkipped));
        const bpSkipNote = document.getElementById('bp-skip-note');
        if (bpSkipNote) {
          if (formState.v2.bpSkipped) {
            bpSkipNote.textContent = '💛 已記錄今日未量血壓，唔緊要呀，聽朝舒服時再順手量度就得！';
            bpSkipNote.className = 'warm-note-pill';
          } else {
            bpSkipNote.className = 'hidden';
          }
        }
        checkBpWarning();

        // 排便
        document.querySelectorAll('.stool-count-btn').forEach(btn => {
          btn.classList.toggle('choice-selected', btn.dataset.stoolCount === formState.stoolCount);
        });
        document.querySelectorAll('.stool-type-btn').forEach(btn => {
          btn.classList.toggle('choice-selected', btn.dataset.stoolType === formState.stoolType);
        });

        // 全部短文字備註與身體感受欄
        V2_TEXT_BINDINGS.forEach(([id, key]) => {
          const el = document.getElementById(id);
          if (el) el.value = formState.v2[key] || '';
        });

        // 備註
        document.getElementById('input-notes').value = formState.notes || '';
        updateTopProgressUI();
      }

      function setProductChoice(key, status, doneText, label) {
        const doneBtn = document.getElementById(`toggle-${key}`);
        const skipBtn = document.getElementById(`skip-${key}`);
        const fbEl = document.getElementById(`feedback-${key}`);
        if (doneBtn) {
          doneBtn.textContent = doneText;
          doneBtn.classList.toggle('choice-done', status === 'done');
        }
        if (skipBtn) {
          skipBtn.classList.toggle('choice-missed', status === 'skip');
        }
        if (fbEl) {
          if (status === 'skip') {
            fbEl.textContent = `💛 唔緊要呀！誠實記低今日未食${label}已經好好，唔使自責，聽日再繼續！`;
            fbEl.className = 'warm-note-pill';
          } else {
            fbEl.className = 'hidden';
          }
        }
      }

      function setToggleBtn(id, active, doneText) {
        const el = document.getElementById(id);
        el.textContent = active ? doneText : '未完成';
        el.classList.toggle('choice-selected', active);
      }

      function updateWeightHint() {
        const w = parseFloat(document.getElementById('input-weight').value);
        const hint = document.getElementById('weight-diff-hint');
        if (formState.v2?.weightSkipped) {
          hint.textContent = '💛 已記錄今日未量體重，唔緊要呀，聽朝如廁後再輕鬆量！';
          return;
        }
        if (!isNaN(w) && w > 0) {
          const diff = (w - BASELINE_WEIGHT).toFixed(1);
          hint.textContent = `較基線 (39.0 kg)：${diff > 0 ? '+' : ''}${diff} kg（請同時留意腳腫有否增加）`;
        } else {
          hint.textContent = '如廁後、早餐前量度；如今日未量可按右上「今日未量體重」';
        }
      }

      function checkBpWarning() {
        const sbp = parseFloat(document.getElementById('input-sbp').value);
        const dbp = parseFloat(document.getElementById('input-dbp').value);
        const warn = document.getElementById('bp-warning');
        const lowSbp = !isNaN(sbp) && sbp > 0 && sbp <= 95;
        const lowDbp = !isNaN(dbp) && dbp > 0 && dbp < 45;
        if (lowSbp || lowDbp) {
          warn.classList.remove('hidden');
        } else {
          warn.classList.add('hidden');
        }
      }

      function compressImage(file, maxDim = 480, quality = 0.62) {
        return new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = (e) => {
            const img = new Image();
            img.onload = () => {
              let w = img.width;
              let h = img.height;
              if (w > maxDim || h > maxDim) {
                if (w > h) {
                  h = Math.round((h * maxDim) / w);
                  w = maxDim;
                } else {
                  w = Math.round((w * maxDim) / h);
                  h = maxDim;
                }
              }
              const canvas = document.createElement('canvas');
              canvas.width = w;
              canvas.height = h;
              canvas.getContext('2d').drawImage(img, 0, 0, w, h);
              const compressed = canvas.toDataURL('image/jpeg', quality);
              if (compressed.length > 100000) { reject(new Error('相片較大，請選擇另一張相片或截圖。')); return; }
              resolve(compressed);
            };
            img.onerror = reject;
            img.src = e.target.result;
          };
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
      }

      function renderMealPhotoGrid(mealKey) {
        const grid = document.getElementById(`grid-${mealKey}`);
        grid.innerHTML = '';
        const photos = formState.meals[mealKey].photos || [];
        photos.forEach((src, idx) => {
          const wrap = document.createElement('div');
          wrap.className = 'relative aspect-square rounded-lg overflow-hidden border border-slate-200 bg-white';

          const img = document.createElement('img');
          img.src = src;
          img.alt = `${mealKey} 相片 ${idx + 1}`;
          img.className = 'w-full h-full object-cover cursor-pointer';
          img.addEventListener('click', () => {
            document.getElementById('modal-image-src').src = src;
            document.getElementById('modal-image').classList.remove('hidden');
          });

          const del = document.createElement('button');
          del.type = 'button';
          del.textContent = '✕';
          del.className = 'absolute top-1 right-1 w-6 h-6 rounded-full bg-slate-900/75 text-white text-xs font-bold flex items-center justify-center';
          del.addEventListener('click', () => {
            formState.meals[mealKey].photos.splice(idx, 1);
            renderMealPhotoGrid(mealKey);
            document.getElementById('meal-photo-total-badge').textContent = `今日已傳 ${getTotalPhotosForRecord(formState)} 張`;
          });

          wrap.appendChild(img);
          wrap.appendChild(del);
          grid.appendChild(wrap);
        });
      }

      // 事件綁定
      document.getElementById('input-date').addEventListener('change', (e) => {
        if (e.target.value) {
          playTapChime();
          loadDateToForm(e.target.value);
        }
      });
      document.getElementById('btn-prev-day').addEventListener('click', () => {
        playTapChime();
        loadDateToForm(shiftDate(formState.date, -1));
      });
      document.getElementById('btn-next-day').addEventListener('click', () => {
        playTapChime();
        loadDateToForm(shiftDate(formState.date, 1));
      });
      document.getElementById('btn-toggle-sound').addEventListener('click', () => {
        soundEnabled = !soundEnabled;
        document.getElementById('sound-icon').textContent = soundEnabled ? '🔊' : '🔇';
        document.getElementById('sound-label').textContent = soundEnabled ? '音效開' : '已靜音';
        if (soundEnabled) {
          playTapChime();
          showToast('已開啟打卡獎勵音效 🔊');
        } else {
          showToast('已暫時靜音 🔇');
        }
      });

      document.getElementById('btn-toggle-schedule').addEventListener('click', () => {
        document.getElementById('daily-schedule-box').classList.toggle('hidden');
      });

      document.querySelectorAll('.meal-photo-input').forEach(inp => {
        inp.addEventListener('change', async (e) => {
          const mealKey = inp.dataset.meal;
          const files = Array.from(e.target.files || []);
          if (!files.length) return;
          showToast('正在壓縮並加入膳食相片...');
          CLOUD.photosBusy = true;
          let added = 0;
          for (const f of files) {
            if (formState.meals[mealKey].photos.length >= 8) { showToast("每餐最多八張相片，請先移除相片再加入。"); break; }
            try {
              const dataUrl = await compressImage(f);
              formState.meals[mealKey].photos.push(dataUrl);
              added++;
            } catch (err) {
              showToast('有相片未能讀取，請重試');
            }
          }
          renderMealPhotoGrid(mealKey);
          document.getElementById('meal-photo-total-badge').textContent = `今日已傳 ${getTotalPhotosForRecord(formState)} 張`;
          e.target.value = '';
          CLOUD.photosBusy = false;
          markCloudDirty();
          const saved = await saveDraftForPhotos();
          playTapChime();
          if (saved && added) showToast(`好叻！已暫存 ${added} 張膳食相；全部項目填齊按底部即可領金星⭐`);
        });
      });

      document.querySelectorAll('[data-meal-note]').forEach(inp => {
        inp.addEventListener('input', (e) => {
          formState.meals[inp.dataset.mealNote].note = e.target.value;
          markCloudDirty();
          updateTopProgressUI();
        });
      });

      document.querySelectorAll('[data-meal-skip]').forEach(btn => {
        btn.addEventListener('click', () => {
          const mealKey = btn.dataset.mealSkip;
          formState.meals[mealKey].note = mealKey === 'snack' ? '今日無加餐（唔緊要）' : '今餐未食／暫無紀錄';
          playTapChime();
          markCloudDirty();
          renderFormUI(getDayNumber(formState.date));
          showToast('💛 已清楚記錄，唔使有壓力！');
        });
      });

      document.querySelectorAll('.enzyme-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          formState.enzymeMl = Number(btn.dataset.enzyme);
          playTapChime();
          markCloudDirty();
          renderFormUI(getDayNumber(formState.date));
        });
      });

      function setProd(key, status) {
        formState[`${key}Status`] = status;
        formState[`${key}Done`] = status === 'done';
        playTapChime();
        markCloudDirty();
        renderFormUI(getDayNumber(formState.date));
      }
      document.getElementById('toggle-probiotic').addEventListener('click', () => setProd('probiotic', 'done'));
      document.getElementById('toggle-gut').addEventListener('click', () => setProd('gut', 'done'));
      document.getElementById('toggle-asta').addEventListener('click', () => setProd('asta', 'done'));
      document.getElementById('toggle-q10').addEventListener('click', () => setProd('q10', 'done'));
      document.querySelectorAll('[data-prod-skip]').forEach(btn => {
        btn.addEventListener('click', () => setProd(btn.dataset.prodSkip, 'skip'));
      });

      document.querySelectorAll('.v2-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          if (!formState.v2) formState.v2 = createEmptyV2();
          formState.v2[btn.dataset.v2Key] = btn.dataset.v2Val;
          playTapChime();
          markCloudDirty();
          renderFormUI(getDayNumber(formState.date));
        });
      });

      document.getElementById('btn-weight-skip').addEventListener('click', () => {
        if (!formState.v2) formState.v2 = createEmptyV2();
        formState.v2.weightSkipped = !formState.v2.weightSkipped;
        if (formState.v2.weightSkipped) formState.weight = '';
        playTapChime();
        markCloudDirty();
        renderFormUI(getDayNumber(formState.date));
      });

      document.getElementById('btn-weight-minus').addEventListener('click', () => {
        if (!formState.v2) formState.v2 = createEmptyV2();
        formState.v2.weightSkipped = false;
        const cur = parseFloat(document.getElementById('input-weight').value) || BASELINE_WEIGHT;
        const next = Math.max(25, cur - 0.1).toFixed(1);
        document.getElementById('input-weight').value = next;
        formState.weight = next;
        markCloudDirty();
        renderFormUI(getDayNumber(formState.date));
      });
      document.getElementById('btn-weight-plus').addEventListener('click', () => {
        if (!formState.v2) formState.v2 = createEmptyV2();
        formState.v2.weightSkipped = false;
        const cur = parseFloat(document.getElementById('input-weight').value) || BASELINE_WEIGHT;
        const next = Math.min(80, cur + 0.1).toFixed(1);
        document.getElementById('input-weight').value = next;
        formState.weight = next;
        markCloudDirty();
        renderFormUI(getDayNumber(formState.date));
      });
      document.getElementById('input-weight').addEventListener('input', (e) => {
        if (!formState.v2) formState.v2 = createEmptyV2();
        formState.weight = e.target.value;
        if (e.target.value.trim()) formState.v2.weightSkipped = false;
        markCloudDirty();
        updateWeightHint();
        updateTopProgressUI();
      });

      document.getElementById('btn-bp-skip').addEventListener('click', () => {
        if (!formState.v2) formState.v2 = createEmptyV2();
        formState.v2.bpSkipped = !formState.v2.bpSkipped;
        if (formState.v2.bpSkipped) { formState.sbp = ''; formState.dbp = ''; }
        playTapChime();
        markCloudDirty();
        renderFormUI(getDayNumber(formState.date));
      });

      document.getElementById('input-sbp').addEventListener('input', (e) => {
        if (!formState.v2) formState.v2 = createEmptyV2();
        formState.sbp = e.target.value;
        if (e.target.value.trim()) formState.v2.bpSkipped = false;
        markCloudDirty();
        checkBpWarning();
        updateTopProgressUI();
      });
      document.getElementById('input-dbp').addEventListener('input', (e) => {
        if (!formState.v2) formState.v2 = createEmptyV2();
        formState.dbp = e.target.value;
        if (e.target.value.trim()) formState.v2.bpSkipped = false;
        markCloudDirty();
        checkBpWarning();
        updateTopProgressUI();
      });

      document.querySelectorAll('.intake-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          formState.intakePct = Number(btn.dataset.intake);
          playTapChime();
          markCloudDirty();
          renderFormUI(getDayNumber(formState.date));
        });
      });
      document.querySelectorAll('.comfort-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          formState.comfort = btn.dataset.comfort;
          playTapChime();
          markCloudDirty();
          renderFormUI(getDayNumber(formState.date));
        });
      });
      document.querySelectorAll('.stool-count-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          formState.stoolCount = btn.dataset.stoolCount;
          if (formState.stoolCount === '0次' && !formState.stoolType) formState.stoolType = '今日無排便';
          playTapChime();
          markCloudDirty();
          renderFormUI(getDayNumber(formState.date));
        });
      });
      document.querySelectorAll('.stool-type-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          formState.stoolType = btn.dataset.stoolType;
          playTapChime();
          markCloudDirty();
          renderFormUI(getDayNumber(formState.date));
        });
      });
      V2_TEXT_BINDINGS.forEach(([id, key]) => {
        const el = document.getElementById(id);
        if (!el) return;
        el.addEventListener('input', (e) => {
          if (!formState.v2) formState.v2 = createEmptyV2();
          formState.v2[key] = e.target.value;
          markCloudDirty();
          updateTopProgressUI();
        });
      });
      document.getElementById('input-notes').addEventListener('input', (e) => {
        formState.notes = e.target.value;
        markCloudDirty();
        updateTopProgressUI();
      });

      document.getElementById('btn-open-trophies').addEventListener('click', () => {
        playTapChime();
        switchTab('progress');
        document.getElementById('weekly-trophy-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });

      function getCompletedDaysCount() {
        return Object.values(records).filter(isRecordCompleted).length;
      }

      function getCurrentStreak() {
        const keys = Object.keys(records).filter(k => isRecordCompleted(records[k])).sort();
        if (!keys.length) return 0;
        let streak = 1;
        for (let i = keys.length - 1; i > 0; i--) {
          const d1 = new Date(keys[i] + 'T00:00:00');
          const d0 = new Date(keys[i - 1] + 'T00:00:00');
          if (Math.round((d1 - d0) / 86400000) === 1) {
            streak++;
          } else {
            break;
          }
        }
        return streak;
      }

      function pickEncouragementMessage(dayNum, doneCount, photoCount, intakePct) {
        if (doneCount === 1) {
          return '欣賞你踏出第一步！由今日起每日記低少少，我哋一齊睇住身體慢慢穩返上嚟。';
        }
        if (doneCount === 7) {
          return '唔經唔覺已經完成第一個星期！你呢份準時同細心，已經幫腸胃同生活建立咗好穩嘅節奏。';
        }
        if (doneCount === 14) {
          return '完成頭兩星期適應期，真係好唔簡單！好欣賞你每日都咁認真配合，我哋準備好一齊檢視進階啦。';
        }
        if (doneCount === 30) {
          return '30天全部打卡完成！好多謝你呢一個月每日嘅堅持，你已經為自己累積咗一份非常紮實嘅健康底氣。';
        }
        if (photoCount >= 2) {
          return `今日影低咗 ${photoCount} 張膳食相，睇得出你好用心照顧自己每一餐。呢份認真已經幫身體行前一大步！`;
        }
        if (intakePct && intakePct >= 90) {
          return `今日食量去到 ${intakePct}%，好值得欣賞！身體慢慢儲緊營養同材料，繼續保持呢個舒服嘅節奏。`;
        }
        const pool = [
          '多謝你今日又準時照顧好自己，每一步小堅持都真係算數。',
          '身體修復需要時間，你每日穩穩陣陣跟住做，已經做得好好。',
          '又儲多一顆星星！欣賞你一直無放棄、默默為自己累積力氣。',
          '每一日嘅紀錄都幫我哋更了解你嘅身體，你好抵讚！',
          '唔使急、唔使勉強，似今日咁穩步完成，已經係最好嘅進步。',
          '睇住你一日一日儲起呢啲星星，好欣賞你對自己健康嘅這份用心。'
        ];
        return pool[(dayNum + doneCount) % pool.length];
      }

      const TOTAL_REQUIRED_ITEMS = 32;
      function validateCompleteForStar(state) {
        const v2 = state.v2 || createEmptyV2();
        const missing = [];
        const mealNames = { breakfast: '🌅 早餐', lunch: '☀️ 午餐', snack: '🍵 加餐飲食紀錄（無加餐寫「無」即可）', dinner: '🌙 晚餐' };
        for (const m of MEALS) {
          const info = state.meals?.[m.key] || { note: '', photos: [] };
          const hasNote = Boolean((info.note || '').trim());
          const hasPhoto = Boolean(info.photos && info.photos.length > 0);
          if (!hasNote && !hasPhoto) missing.push({ label: mealNames[m.key], selector: `[data-meal-card="${m.key}"]` });
        }
        if (!String(v2.snackTime || '').trim()) missing.push({ label: '⏰ 加餐時間（無加餐寫「無」即可）', selector: '[data-meal-card="snack"]' });
        if (state.intakePct === null || state.intakePct === undefined) missing.push({ label: '🍽️ 今日整體食量', selector: '#field-intake' });
        if (!state.comfort) missing.push({ label: '🫧 餐後腸胃感受', selector: '#field-comfort' });
        if (String(v2.mealFeeling || '').trim().length < 2) missing.push({ label: '📝 胃口與餐後感受備註', selector: '#field-comfort' });
        if (state.enzymeMl === null || state.enzymeMl === undefined) missing.push({ label: '① 日本果蔬綜合酵素份量', selector: '#field-enzyme' });
        if (String(v2.noteEnzyme || '').trim().length < 2) missing.push({ label: '① 酵素 15 mL 備註與身體感受', selector: '#field-enzyme' });
        if (!state.probioticStatus) missing.push({ label: '② 三效益生菌', selector: '#card-probiotic' });
        if (!state.gutStatus) missing.push({ label: '③ 腸快適', selector: '#card-gut' });
        if (!state.astaStatus) missing.push({ label: '④ 蝦青素', selector: '#card-asta' });
        if (!state.q10Status) missing.push({ label: '⑤ Q10', selector: '#card-q10' });
        if (!v2.ankleExercise) missing.push({ label: '🦶 坐姿勾腳尖運動', selector: '#card-v2-ankleExercise' });
        if (String(v2.ankleNote || '').trim().length < 2) missing.push({ label: '🦶 坐姿勾腳尖雙腳感受備註', selector: '#card-v2-ankleExercise' });
        if (String(v2.bedtimeBreathing || '').trim().length < 2) missing.push({ label: '🌬️ 睡前深呼吸練習紀錄', selector: '#card-v2-bedtimeBreathing' });
        if (String(v2.gratitude1 || '').trim().length < 2) missing.push({ label: '✨ 感恩小事第 1 件', selector: '#card-v2-gratitude' });
        if (String(v2.gratitude2 || '').trim().length < 2) missing.push({ label: '✨ 感恩小事第 2 件', selector: '#card-v2-gratitude' });
        if (String(v2.gratitude3 || '').trim().length < 2) missing.push({ label: '✨ 感恩小事第 3 件', selector: '#card-v2-gratitude' });
        if (String(v2.dailyShare || '').trim().length < 2) missing.push({ label: '📝 用藥時間與飲食配合小記', selector: '#card-v2-dailyShare' });
        const hasWeight = Boolean(String(state.weight || '').trim());
        if (!hasWeight && !v2.weightSkipped) missing.push({ label: '⚖️ 晨起體重', selector: '#field-weight' });
        if (!v2.edema) missing.push({ label: '🦶 下肢水腫檢查', selector: '#field-edema' });
        if (String(v2.edemaNote || '').trim().length < 2) missing.push({ label: '🦶 下肢水腫雙腳感受備註', selector: '#field-edema' });
        if (!v2.nocturia) missing.push({ label: '🌙 昨晚夜尿次數', selector: '#field-nocturia' });
        if (String(v2.nocturiaNote || '').trim().length < 2) missing.push({ label: '🌙 昨晚夜尿與睡眠感受備註', selector: '#field-nocturia' });
        if (!state.stoolCount) missing.push({ label: '🚽 排便次數', selector: '#field-stool-count' });
        if (!state.stoolType) missing.push({ label: '🚽 排便狀態', selector: '#field-stool-type' });
        if (String(v2.stoolNote || '').trim().length < 2) missing.push({ label: '🚽 排便與腹部感受備註', selector: '#field-stool-type' });
        const hasSbp = Boolean(String(state.sbp || '').trim());
        const hasDbp = Boolean(String(state.dbp || '').trim());
        if (!(hasSbp && hasDbp) && !v2.bpSkipped) missing.push({ label: '💓 血壓（上壓及下壓）', selector: '#field-bp' });
        if (String(v2.bpNote || '').trim().length < 2) missing.push({ label: '💓 血壓量度與身體感受備註', selector: '#field-bp' });
        if (String(state.notes || '').trim().length < 2) missing.push({ label: '💬 今日整體身體感受與給 Duncan 的話', selector: '#field-notes' });
        return missing;
      }

      function clearMissingHighlights() {
        document.querySelectorAll('.field-missing').forEach(el => el.classList.remove('field-missing'));
        const box = document.getElementById('missing-fields-box');
        if (box) box.classList.add('hidden');
      }

      function showMissingFeedback(missing) {
        clearMissingHighlights();
        if (!missing.length) return;
        const box = document.getElementById('missing-fields-box');
        const title = document.getElementById('missing-fields-title');
        const pills = document.getElementById('missing-fields-pills');
        title.textContent = `💛 保存前溫馨提醒：仲有 ${missing.length} 處留空未填好，補寫後再按「保存」即可領金星⭐！`;
        pills.innerHTML = '';
        missing.forEach((item, idx) => {
          const targetEl = document.querySelector(item.selector);
          if (targetEl) targetEl.classList.add('field-missing');
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'quick-chip quick-chip-active';
          btn.textContent = `👉 ${item.label}`;
          btn.addEventListener('click', () => {
            const el = document.querySelector(item.selector);
            if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          });
          pills.appendChild(btn);
          if (idx === 0 && targetEl) targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        });
        box.classList.remove('hidden');
      }

      function computeTodayCompletion() {
        const snapshot = captureCurrentDay();
        const total = TOTAL_REQUIRED_ITEMS;
        const missing = validateCompleteForStar(snapshot);
        const pts = Math.max(0, total - missing.length);
        return { pts, total, missingCount: missing.length, pct: Math.round((pts / total) * 100) };
      }

      function getCurrentLevel(doneCount) {
        let cur = null;
        for (const lvl of WEEKLY_LEVELS) {
          if (doneCount >= lvl.stars) cur = lvl;
        }
        return cur;
      }

      function updateTopProgressUI() {
        const doneCount = getCompletedDaysCount();
        const curLvl = getCurrentLevel(doneCount);
        const nextMilestone = (Math.floor(doneCount / 7) + 1) * 7;
        const weekCount = doneCount % 7;
        const pct = Math.min(100, Math.round((doneCount / Math.max(30, nextMilestone)) * 100));

        document.getElementById('top-progress-text').textContent = `⭐ 已累積 ${doneCount} 顆同行金星`;
        document.getElementById('top-remaining-text').textContent = `距離下一級仲差 ${7 - weekCount} 日`;
        document.getElementById('top-progress-pct').textContent = `${doneCount}⭐`;
        document.getElementById('top-progress-bar').style.width = `${pct}%`;

        const heroLvl = document.getElementById('hero-level-pill');
        if (heroLvl) {
          heroLvl.textContent = curLvl ? `${curLvl.icon} Lv.${curLvl.lv} ${curLvl.title}` : '🌱 Lv.0 暖胃起步中';
        }
        const wkLbl = document.getElementById('weekly-progress-label');
        const wkHint = document.getElementById('weekly-progress-hint');
        const wkPips = document.getElementById('weekly-pip-row');
        if (wkLbl && wkHint && wkPips) {
          const showingFullWeek = doneCount > 0 && weekCount === 0;
          const filledPips = showingFullWeek ? 7 : weekCount;
          wkLbl.textContent = showingFullWeek
            ? `🏆 剛完成第 ${doneCount / 7} 週滿星升級（7 / 7 日）！`
            : `🏆 週升級進度：${weekCount} / 7 日`;
          wkHint.textContent = showingFullWeek
            ? '開啟新一週 7 日旅程！'
            : `再完成 ${7 - weekCount} 日即解鎖下一個華麗升級畫面 ✨`;
          wkPips.innerHTML = '';
          for (let i = 0; i < 7; i++) {
            const pip = document.createElement('span');
            pip.className = i < filledPips
              ? 'inline-flex items-center justify-center w-6 h-6 rounded-full bg-amber-300 text-amber-950 text-xs font-extrabold shadow-sm'
              : 'inline-flex items-center justify-center w-6 h-6 rounded-full bg-white/15 text-teal-100/70 text-xs font-semibold border border-white/20';
            pip.textContent = i < filledPips ? '⭐' : String(i + 1);
            wkPips.appendChild(pip);
          }
        }

        const todayComp = computeTodayCompletion();
        document.getElementById('today-live-score').textContent = `今日已填 ${todayComp.pts}/${todayComp.total}`;
        const cheerTitle = document.getElementById('cheer-card-title');
        const topEnc = document.getElementById('top-encouragement');
        if (todayComp.missingCount === 0) {
          clearMissingHighlights();
          cheerTitle.textContent = '好叻呀 Ms Lai！今日全部項目寫齊啦 🎉';
          topEnc.textContent = '記得按底部「💾 保存今日紀錄・領取金星 ⭐」，把今日份真實記錄穩穩保存好！';
        } else if (todayComp.pts > 0) {
          cheerTitle.textContent = `做得好好！今日已記咗 ${todayComp.pct}%（仲有 ${todayComp.missingCount} 處未填）`;
          topEnc.textContent = '每一題都可以用自己說話寫備註與感受，不勉強加餐；全部寫好記得按底部「保存」領取金星⭐！';
        } else if (doneCount === 0) {
          cheerTitle.textContent = 'Ms Lai，歡迎開啟每日養身打卡！';
          topEnc.textContent = '每一項只需輕按一下，未做都可以揀「今日未做到」，全部填好按儲存就會點亮金星⭐，滿 7 日更有華麗升級畫面！';
        } else {
          cheerTitle.textContent = `你已經儲到 ${doneCount} 顆金星，非常值得拍掌！`;
          topEnc.textContent = '今日一樣唔使急、唔使追求一百分，逐項輕按紀錄（未做都照實記低），填齊就拎多一顆金星⭐！';
        }
      }

      function launchStarParticles() {
        const stage = document.getElementById('star-burst-stage');
        stage.querySelectorAll('.star-particle').forEach(el => el.remove());
        const mainStar = document.getElementById('reward-main-star');
        mainStar.classList.remove('star-hero');
        void mainStar.offsetWidth;
        mainStar.classList.add('star-hero');

        const icons = ['⭐', '✨', '🌟', '💛', '🎉', '⭐'];
        const count = 24;
        for (let i = 0; i < count; i++) {
          const p = document.createElement('span');
          p.className = 'star-particle text-xl sm:text-2xl';
          p.textContent = icons[i % icons.length];
          const angle = (Math.PI * 2 * i) / count + (Math.random() * 0.3 - 0.15);
          const dist = 58 + Math.random() * 48;
          const tx = Math.round(Math.cos(angle) * dist) + 'px';
          const ty = Math.round(Math.sin(angle) * dist - 10) + 'px';
          const rot = Math.round(Math.random() * 180 - 90) + 'deg';
          p.style.setProperty('--tx', tx);
          p.style.setProperty('--ty', ty);
          p.style.setProperty('--rot', rot);
          stage.appendChild(p);
        }
      }

      function showRewardModal(dayNum) {
        const doneCount = getCompletedDaysCount();
        const pct = Math.min(100, Math.round((doneCount / 30) * 100));
        const streak = getCurrentStreak();
        const photoCount = getTotalPhotosForRecord(formState);
        const msg = pickEncouragementMessage(dayNum, doneCount, photoCount, formState.intakePct);

        document.getElementById('reward-badge').textContent = `第 ${dayNum} 日打卡完成・獲得 1 顆星星 ⭐`;
        document.getElementById('reward-title').textContent = `做得好！已累積 ${doneCount} 顆同行金星`;
        document.getElementById('reward-message').textContent = msg;
        document.getElementById('reward-progress-label').textContent = `30天總進度：${doneCount} / 30 天`;
        document.getElementById('reward-progress-pct').textContent = `${pct}%`;
        document.getElementById('reward-streak-text').textContent =
          streak > 1 ? `已連續打卡 ${streak} 天，保持這個輕鬆穩定的節奏就很好！` : `每一次記錄都在為自己累積健康底氣，繼續加油！`;

        const bar = document.getElementById('reward-progress-bar');
        bar.style.width = '0%';
        document.getElementById('modal-reward').classList.remove('hidden');
        launchStarParticles();
        playCelebrationFanfare();
        setTimeout(() => { bar.style.width = `${pct}%`; }, 120);
      }

      function launchWeeklyConfetti() {
        const stage = document.getElementById('weekly-confetti-stage');
        if (!stage) return;
        stage.innerHTML = '';
        const colors = ['#f59e0b', '#10b981', '#0f766e', '#fbbf24', '#fb7185', '#38bdf8', '#a855f7'];
        for (let i = 0; i < 42; i++) {
          const c = document.createElement('span');
          c.className = 'confetti-piece';
          const isStar = i % 5 === 0;
          if (isStar) {
            c.textContent = i % 10 === 0 ? '⭐' : '✨';
            c.style.fontSize = `${12 + (i % 4) * 4}px`;
          } else {
            c.style.width = `${6 + (i % 4) * 3}px`;
            c.style.height = `${10 + (i % 3) * 5}px`;
            c.style.backgroundColor = colors[i % colors.length];
          }
          c.style.left = `${Math.round((i / 42) * 96 + (Math.random() * 6 - 3))}%`;
          c.style.setProperty('--cx', `${Math.round(Math.random() * 90 - 45)}px`);
          c.style.setProperty('--cy', `${340 + Math.round(Math.random() * 180)}px`);
          c.style.setProperty('--crot', `${Math.round(Math.random() * 720 - 360)}deg`);
          c.style.setProperty('--dur', `${(1.8 + Math.random() * 1.3).toFixed(2)}s`);
          c.style.setProperty('--delay', `${(Math.random() * 0.45).toFixed(2)}s`);
          stage.appendChild(c);
        }
      }

      function showWeeklyUpgradeModal(levelObj, totalStars) {
        const modal = document.getElementById('modal-weekly-upgrade');
        if (!modal) return;
        const lv = levelObj || WEEKLY_LEVELS[Math.min(WEEKLY_LEVELS.length - 1, Math.max(0, Math.floor(totalStars / 7) - 1))];
        const completedKeys = Object.keys(records).filter(k => isRecordCompleted(records[k])).sort();
        const recent7 = completedKeys.slice(-7).map(k => records[k]);
        const weekPhotos = recent7.reduce((s, r) => s + getTotalPhotosForRecord(r), 0);
        const weekAnkle = recent7.filter(r => r.v2 && (r.v2.ankleExercise === 'full' || r.v2.ankleExercise === 'partial')).length;

        document.getElementById('weekly-level-badge').textContent = `🎉 第 ${lv.lv} 週 7 日完成・華麗升級 LV.${lv.lv}！`;
        document.getElementById('weekly-crest-icon').textContent = lv.icon;
        document.getElementById('weekly-crest-lv').textContent = `LV.${lv.lv}`;
        document.getElementById('weekly-upgrade-title').textContent = `解鎖：${lv.title}！`;
        document.getElementById('weekly-upgrade-subtitle').textContent = `已累積 ${totalStars} 顆同行金星 ⭐`;
        document.getElementById('weekly-upgrade-message').textContent = lv.msg;
        document.getElementById('weekly-stat-photos').textContent = `${weekPhotos} 張`;
        document.getElementById('weekly-stat-ankle').textContent = `${weekAnkle} 日`;
        document.getElementById('weekly-stat-stars').textContent = `${totalStars} 顆`;

        const starRow = document.getElementById('weekly-seven-stars');
        starRow.innerHTML = '';
        for (let i = 0; i < 7; i++) {
          const sp = document.createElement('span');
          sp.className = 'weekly-star-pip';
          sp.style.animationDelay = `${0.12 + i * 0.09}s`;
          sp.textContent = '⭐';
          starRow.appendChild(sp);
        }

        modal.classList.remove('hidden');
        launchWeeklyConfetti();
        playWeeklyUpgradeFanfare();
      }

      function renderWeeklyTrophyCabinet() {
        const grid = document.getElementById('weekly-trophy-grid');
        if (!grid) return;
        const doneCount = getCompletedDaysCount();
        const curLvl = getCurrentLevel(doneCount);
        const badge = document.getElementById('trophy-level-badge');
        if (badge) badge.textContent = curLvl ? `Lv.${curLvl.lv} ${curLvl.icon}` : 'Lv.0 起步中';

        grid.innerHTML = '';
        WEEKLY_LEVELS.forEach(lvl => {
          const unlocked = doneCount >= lvl.stars;
          const card = document.createElement('button');
          card.type = 'button';
          card.className = `rounded-2xl p-3 text-center space-y-1 transition ${unlocked ? 'trophy-card-unlocked' : 'trophy-card-locked'}`;
          card.innerHTML = `
            <div class="text-3xl leading-none">${unlocked ? lvl.icon : '🔒'}</div>
            <p class="text-xs font-extrabold ${unlocked ? 'text-amber-950' : 'text-slate-500'}">第 ${lvl.lv} 週 · Lv.${lvl.lv}</p>
            <p class="text-[11px] font-semibold ${unlocked ? 'text-teal-900' : 'text-slate-400'}">${lvl.title}</p>
            <p class="text-[10px] ${unlocked ? 'text-amber-700 font-bold' : 'text-slate-400'}">${unlocked ? '✨ 點擊重溫慶祝' : `需滿 ${lvl.stars} 顆星`}</p>
          `;
          if (unlocked) {
            card.addEventListener('click', () => {
              ensureAudioCtx();
              showWeeklyUpgradeModal(lvl, doneCount);
            });
          } else {
            card.addEventListener('click', () => {
              showToast(`儲滿 ${lvl.stars} 顆金星即解鎖「${lvl.title}」（仲差 ${lvl.stars - doneCount} 日）✨`);
            });
          }
          grid.appendChild(card);
        });
      }

      function renderStarCalendarWall() {
        const grid = document.getElementById('star-calendar-grid');
        if (!grid) return;
        const doneCount = getCompletedDaysCount();
        const totalSpan = 53; // 2026-11-23 至 2027-01-14（含原計劃＋新30天）
        const pct = Math.min(100, Math.round((doneCount / totalSpan) * 100));
        document.getElementById('progress-star-count').textContent = `⭐ ${doneCount} 顆`;
        document.getElementById('progress-wall-bar').style.width = `${pct}%`;

        grid.innerHTML = '';
        const start = new Date(START_DATE + 'T00:00:00');
        for (let i = 0; i < totalSpan; i++) {
          const d = new Date(start.getTime() + i * 86400000);
          const yyyy = d.getFullYear();
          const mm = String(d.getMonth() + 1).padStart(2, '0');
          const dd = String(d.getDate()).padStart(2, '0');
          const dateStr = `${yyyy}-${mm}-${dd}`;
          const rec = records[dateStr];
          const done = isRecordCompleted(rec);
          const isDraft = Boolean(rec && !done);

          const cell = document.createElement('button');
          cell.type = 'button';
          cell.className = done
            ? 'rounded-xl p-2 border border-amber-300 bg-amber-50 hover:bg-amber-100 flex flex-col items-center justify-center transition'
            : isDraft
              ? 'rounded-xl p-2 border border-teal-300 bg-teal-50 hover:bg-teal-100 flex flex-col items-center justify-center transition'
              : 'rounded-xl p-2 border border-slate-200 bg-slate-50 hover:bg-slate-100 flex flex-col items-center justify-center transition';
          cell.innerHTML = `
            <span class="text-[11px] font-semibold ${done ? 'text-amber-900' : isDraft ? 'text-teal-800' : 'text-slate-500'}">D${i + 1}</span>
            <span class="text-lg leading-tight my-0.5">${done ? '⭐' : isDraft ? '📝' : '☆'}</span>
            <span class="text-[10px] ${done ? 'text-amber-700' : isDraft ? 'text-teal-700' : 'text-slate-400'}">${mm}/${dd}</span>
          `;
          cell.addEventListener('click', () => {
            loadDateToForm(dateStr);
            switchTab('today');
          });
          grid.appendChild(cell);
        }
      }

      function captureCurrentDay() {
        formState.weight = document.getElementById('input-weight').value.trim();
        formState.sbp = document.getElementById('input-sbp').value.trim();
        formState.dbp = document.getElementById('input-dbp').value.trim();
        formState.notes = document.getElementById('input-notes').value.trim();
        MEALS.forEach(m => { formState.meals[m.key].note = document.getElementById(`note-${m.key}`).value.trim(); });
        if (!formState.v2) formState.v2 = createEmptyV2();
        V2_TEXT_BINDINGS.forEach(([id, key]) => {
          const el = document.getElementById(id);
          if (el) formState.v2[key] = el.value.trim();
        });
        return JSON.parse(JSON.stringify(formState));
      }
      let cloudTimer = null;
      let cloudRevision = 0;
      let cloudSavedRevision = 0;
      let cloudPending = null;
      function markCloudDirty() { cloudRevision++; CLOUD.status('有新內容尚未保存 · 完成後請按底部「💾 保存今日紀錄」'); }
      function scheduleCloudSave() {
        // 僅於提醒設定更新時同步雲端；未填齊的每日紀錄絕不自動偷存領星
        if (!CLOUD.ready || CLOUD.loading) return;
        const snapshot = captureCurrentDay();
        if (validateCompleteForStar(snapshot).length === 0 && isRecordCompleted(records[snapshot.date])) {
          markCloudDirty(); clearTimeout(cloudTimer);
          cloudTimer = setTimeout(() => saveCurrentDay(true), 1400);
        }
      }
      async function saveDraftForPhotos() {
        clearTimeout(cloudTimer);
        if (cloudPending) { const ok = await cloudPending; if (!ok) return false; }
        if (!CLOUD.ready || CLOUD.photosBusy) return false;
        const snapshot = captureCurrentDay(), sentRevision = cloudRevision;
        const alreadyDone = isRecordCompleted(records[snapshot.date]);
        snapshot.v2.completed = alreadyDone && validateCompleteForStar(snapshot).length === 0;
        cloudPending = (async () => {
          try {
            await CLOUD.save(snapshot, savedReminder);
            records[snapshot.date] = snapshot;
            cloudSavedRevision = sentRevision;
            if (!snapshot.v2.completed) CLOUD.status('已安全暫存相片草稿 · 全部項目填齊按底部即可領取今日金星 ⭐');
            updateTopProgressUI();
            return true;
          } catch (error) { showToast(error.message); return false; }
          finally { cloudPending = null; }
        })();
        return cloudPending;
      }
      async function saveCurrentDay(silent = false) {
        clearTimeout(cloudTimer);
        if (cloudPending) { const ok = await cloudPending; if (!ok) return false; }
        if (!CLOUD.ready || CLOUD.photosBusy) return false;
        const snapshot = captureCurrentDay(), sentRevision = cloudRevision;
        const missing = validateCompleteForStar(snapshot);
        if (missing.length > 0) {
          if (!silent) {
            playTapChime();
            showMissingFeedback(missing);
            showToast(`💛 仲差 ${missing.length} 項未點選，未做都可以揀「今日未做到」照樣拎星星！`);
          }
          return false;
        }
        const wasAlreadyCompleted = isRecordCompleted(records[snapshot.date]);
        snapshot.v2.completed = true;
        cloudPending = (async () => {
          try {
            await CLOUD.save(snapshot, savedReminder);
            records[snapshot.date] = snapshot;
            formState.v2.completed = true;
            cloudSavedRevision = sentRevision;
            clearMissingHighlights();
            updateTopProgressUI();
            if (sentRevision === cloudRevision && !silent) {
              const totalStars = getCompletedDaysCount();
              if (!wasAlreadyCompleted && totalStars > 0 && totalStars % 7 === 0) {
                const lvlObj = WEEKLY_LEVELS[Math.min(WEEKLY_LEVELS.length - 1, Math.floor(totalStars / 7) - 1)];
                showWeeklyUpgradeModal(lvlObj, totalStars);
              } else {
                showRewardModal(getDayNumber(snapshot.date));
              }
            }
            return true;
          } catch (error) { showToast(error.message); return false; }
          finally { cloudPending = null; }
        })().catch(error => { console.error("Preview connection failed"); const status = document.getElementById("cloud-status"); if (status) status.textContent = "預覽連線未完成，請重新登入後再試。"; });
        return cloudPending;
      }
      async function switchCloudDay(dateStr) {
        if (CLOUD.photosBusy || CLOUD.loading) { document.getElementById("input-date").value = formState.date; return; }
        if (cloudRevision !== cloudSavedRevision || cloudPending) {
          const snap = captureCurrentDay();
          if (validateCompleteForStar(snap).length === 0) {
            const ok = await saveCurrentDay(true);
            if (!ok) { document.getElementById('input-date').value = formState.date; return; }
          } else if (getTotalPhotosForRecord(snap) > 0) {
            await saveDraftForPhotos();
          }
        }
        CLOUD.loading = true; document.body.inert = true;
        try { await CLOUD.refreshDay(dateStr); loadDateToForm(dateStr); }
        catch(error) { showToast(error.message); document.getElementById('input-date').value = formState.date; }
        finally { CLOUD.loading = false; document.body.inert = false; }
      }

      document.getElementById('btn-save-day').addEventListener('click', () => { ensureAudioCtx(); saveCurrentDay(false); });

      function formatAnkleLabel(val) {
        if (val === 'full') return '做齊2–3組';
        if (val === 'partial') return '做咗少少';
        if (val === 'rest') return '今日唞下';
        return '未填';
      }
      function formatYNLabel(val) {
        if (val === 'done') return '✓';
        if (val === 'missed') return '今日未做到';
        return '未填';
      }
      function formatEdemaLabel(val) {
        if (val === 'none') return '無腫';
        if (val === 'mild') return '少少腫';
        if (val === 'moderate') return '明顯腫';
        if (val === 'unchecked') return '未檢查';
        return '未填';
      }
      function formatNocturiaLabel(val) {
        if (val === '0') return '0次';
        if (val === '1') return '1次';
        if (val === '2') return '2次';
        if (val === '3+') return '3次或以上';
        return '未填';
      }

      document.getElementById('btn-copy-whatsapp').addEventListener('click', () => {
        const d = captureCurrentDay();
        const dayNum = getDayNumber(d.date);
        const mealLines = MEALS.map(m => {
          const info = d.meals[m.key];
          const pCount = (info.photos || []).length;
          if (!info.note && pCount === 0 && !(m.key === 'snack' && d.v2?.snackTime)) return null;
          const timePrefix = m.key === 'snack' && d.v2?.snackTime ? `[${d.v2.snackTime}] ` : '';
          return `  ${m.label}：${timePrefix}${info.note || '已拍照'}${pCount ? `（${pCount}張相）` : ''}`;
        }).filter(Boolean);

        const v2 = d.v2 || createEmptyV2();
        const bpText = v2.bpSkipped ? '今日未量' : (d.sbp || d.dbp ? `${d.sbp || '--'}/${d.dbp || '--'} mmHg` : '未量');
        const wtText = v2.weightSkipped ? '今日未量' : (d.weight ? d.weight + ' kg' : '未量');
        const prodSym = st => st === 'done' ? '已服' : st === 'skip' ? '未服' : '未選';
        const prodNotes = [
          v2.noteEnzyme ? `酵素:${v2.noteEnzyme}` : '',
          v2.noteProbiotic ? `益生菌:${v2.noteProbiotic}` : '',
          v2.noteGut ? `腸快適:${v2.noteGut}` : '',
          v2.noteAsta ? `蝦青素:${v2.noteAsta}` : '',
          v2.noteQ10 ? `Q10:${v2.noteQ10}` : ''
        ].filter(Boolean).join('；');
        const gratList = [v2.gratitude1, v2.gratitude2, v2.gratitude3].filter(Boolean).map((g, i) => `${i + 1}.${g}`).join('｜');
        const lines = [
          `【Ms Lai 每日膳食與養身紀錄｜${d.date}（第${dayNum}日）】`,
          `• 五品：酵素 ${d.enzymeMl === null ? '未選' : d.enzymeMl + 'mL'}｜益生菌(${prodSym(d.probioticStatus)})｜腸快適(${prodSym(d.gutStatus)})｜蝦青素(${prodSym(d.astaStatus)})｜Q10(${prodSym(d.q10Status)})`,
          prodNotes ? `  五品感受：${prodNotes}` : '',
          `• 運動：坐姿勾腳(${formatAnkleLabel(v2.ankleExercise)})${v2.ankleNote ? ` — ${v2.ankleNote}` : ''}`,
          v2.bedtimeBreathing ? `• 睡前深呼吸：${v2.bedtimeBreathing}` : '',
          gratList ? `• 三件小事感恩：${gratList}` : '',
          v2.dailyShare ? `• 用藥與飲食小記：${v2.dailyShare}` : '',
          `• 晨起體重：${wtText}${v2.weightNote ? `（${v2.weightNote}）` : ''}｜血壓：${bpText}${v2.bpNote ? `（${v2.bpNote}）` : ''}`,
          `• 水分監察：下肢水腫(${formatEdemaLabel(v2.edema)}${v2.edemaNote ? `：${v2.edemaNote}` : ''})｜昨晚夜尿(${formatNocturiaLabel(v2.nocturia)}${v2.nocturiaNote ? `：${v2.nocturiaNote}` : ''})`,
          `• 食量：${d.intakePct ? d.intakePct + '%' : '未填'}｜餐後感受：${d.comfort || '未填'}${v2.mealFeeling ? `（${v2.mealFeeling}）` : ''}`,
          `• 排便：${d.stoolCount || '未填'}｜${d.stoolType || '未填'}${v2.stoolNote ? `（${v2.stoolNote}）` : ''}`,
          mealLines.length ? `• 今日膳食：\n${mealLines.join('\n')}` : '• 今日膳食：未填',
          d.notes ? `• 整體感受分享：${d.notes}` : ''
        ].filter(Boolean).join('\n');

        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(lines).then(() => {
            showToast('已複製今日摘要！可直接貼上 WhatsApp 傳給 Duncan');
          }).catch(() => fallbackCopy(lines));
        } else {
          fallbackCopy(lines);
        }
      });

      function fallbackCopy(text) {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        try {
          document.execCommand('copy');
          showToast('已複製今日摘要！可直接貼上 WhatsApp 傳給 Duncan');
        } catch (e) {
          showToast('請手動截圖或匯出 CSV');
        }
        document.body.removeChild(ta);
      }

      // 分頁切換
      function switchTab(target) {
        ['today', 'history', 'progress'].forEach(t => {
          const btn = document.getElementById(`tab-${t}`);
          const view = document.getElementById(`view-${t}`);
          btn.classList.toggle('tab-active', t === target);
          btn.classList.toggle('tab-inactive', t !== target);
          view.classList.toggle('hidden', t !== target);
        });
        if (target === 'history') renderHistory();
        if (target === 'progress') renderProgress();
      }
      document.getElementById('tab-today').addEventListener('click', () => switchTab('today'));
      document.getElementById('tab-history').addEventListener('click', () => switchTab('history'));
      document.getElementById('tab-progress').addEventListener('click', () => switchTab('progress'));

      // 過往相簿與紀錄
      function renderHistory() {
        const listEl = document.getElementById('history-list');
        const keys = Object.keys(records).sort((a, b) => b.localeCompare(a));
        if (!keys.length) {
          listEl.innerHTML = `<div class="bg-white rounded-2xl p-6 text-center text-slate-500 border border-slate-200 text-sm">暫時未有已儲存的紀錄，請先在「今日打卡」拍照或填寫並儲存。</div>`;
          return;
        }
        listEl.innerHTML = '';
        keys.forEach(dateStr => {
          const r = records[dateStr];
          const dayNum = getDayNumber(dateStr);
          const card = document.createElement('div');
          card.className = 'bg-white rounded-2xl p-4 shadow-sm border border-slate-200 space-y-2.5';

          const top = document.createElement('div');
          top.className = 'flex items-center justify-between gap-2';
          const done = isRecordCompleted(r);
          top.innerHTML = `
            <div class="flex items-center gap-2 flex-wrap">
              <span class="font-bold text-slate-800">${dateStr}</span>
              <span class="px-2 py-0.5 rounded-full text-xs font-semibold bg-teal-50 text-teal-800 border border-teal-200">第 ${dayNum} 日</span>
              <span class="px-2 py-0.5 rounded-full text-xs font-semibold ${done ? 'bg-amber-50 text-amber-800 border border-amber-200' : 'bg-slate-100 text-slate-600 border border-slate-200'}">${done ? '⭐ 已領金星' : '📝 相片草稿'}</span>
            </div>
            <button type="button" class="edit-day-btn px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700">編輯／補拍</button>
          `;
          top.querySelector('.edit-day-btn').addEventListener('click', () => {
            loadDateToForm(dateStr);
            switchTab('today');
          });

          const escapeText = value => String(value || '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
          const meta = document.createElement('div');
          meta.className = 'text-xs sm:text-sm text-slate-600 grid grid-cols-2 gap-1.5';
          meta.innerHTML = `
            <span>體重：<strong>${r.weight ? r.weight + ' kg' : '--'}</strong></span>
            <span>食量：<strong>${r.intakePct ? r.intakePct + '%' : '--'}</strong>（${escapeText(r.comfort) || '未填'}）</span>
            <span>排便：<strong>${escapeText(r.stoolCount) || '--'}</strong>（${escapeText(r.stoolType) || '--'}）</span>
            <span>血壓：<strong>${r.sbp ? r.sbp + '/' + (r.dbp || '--') : '--'}</strong></span>
            <span>下肢水腫：<strong>${r.v2?.edema ? formatEdemaLabel(r.v2.edema) : '--'}</strong></span>
            <span>昨晚夜尿：<strong>${r.v2?.nocturia ? formatNocturiaLabel(r.v2.nocturia) : '--'}</strong></span>
          `;

          const prods = document.createElement('p');
          prods.className = 'text-xs text-teal-900 bg-teal-50/70 rounded-lg px-2.5 py-1.5';
          prods.textContent = `五品：酵素 ${r.enzymeMl ?? '--'}mL｜益生菌${r.probioticDone ? '✓' : '✕'}｜腸快適${r.gutDone ? '✓' : '✕'}｜蝦青素${r.astaDone ? '✓' : '✕'}｜Q10${r.q10Done ? '✓' : '✕'}`;

          card.appendChild(top);
          card.appendChild(meta);
          card.appendChild(prods);

          if (r.v2 && (r.v2.ankleExercise || r.v2.dailyShare || r.v2.bedtimeBreathing || r.v2.gratitude1 || r.v2.dietWarmBreakfast || r.v2.breathing36)) {
            const habits = document.createElement('p');
            habits.className = 'text-xs text-amber-950 bg-amber-50/80 rounded-lg px-2.5 py-1.5 border border-amber-200/70 space-y-1';
            const parts = [];
            if (r.v2.ankleExercise) parts.push(`勾腳(${formatAnkleLabel(r.v2.ankleExercise)}${r.v2.ankleNote ? `：${r.v2.ankleNote}` : ''})`);
            if (r.v2.bedtimeBreathing) parts.push(`睡前深呼吸：${r.v2.bedtimeBreathing}`);
            const gItems = [r.v2.gratitude1, r.v2.gratitude2, r.v2.gratitude3].filter(Boolean);
            if (gItems.length) parts.push(`三件小事感恩：${gItems.join('；')}`);
            if (r.v2.dailyShare) parts.push(`用藥與飲食小記：${r.v2.dailyShare}`);
            if (!r.v2.dailyShare && !r.v2.bedtimeBreathing && r.v2.dietWarmBreakfast) parts.push(`暖胃早(${formatYNLabel(r.v2.dietWarmBreakfast)})｜鈣奶隔(${formatYNLabel(r.v2.dietCalciumTiming)})｜3–6呼吸(${formatYNLabel(r.v2.breathing36)})`);
            habits.textContent = parts.join('｜');
            card.appendChild(habits);
          }

          // 按餐次顯示相片與飲食文字
          MEALS.forEach(m => {
            const info = r.meals?.[m.key];
            const hasSnackTime = m.key === 'snack' && r.v2?.snackTime;
            if (!info || (!info.note && !hasSnackTime && !(info.photos && info.photos.length))) return;
            const mBox = document.createElement('div');
            mBox.className = 'bg-slate-50 rounded-xl p-2.5 space-y-1.5 border border-slate-200/70';
            const title = document.createElement('p');
            title.className = 'text-xs font-semibold text-slate-700';
            const tPrefix = hasSnackTime ? `[${r.v2.snackTime}] ` : '';
            title.textContent = `${m.label}：${tPrefix}${info.note || '（相片紀錄）'}`;
            mBox.appendChild(title);

            if (info.photos && info.photos.length) {
              const pRow = document.createElement('div');
              pRow.className = 'flex gap-2 overflow-x-auto';
              info.photos.forEach(src => {
                const img = document.createElement('img');
                img.src = src;
                img.className = 'w-16 h-16 rounded-lg object-cover border border-slate-200 shrink-0 cursor-pointer';
                img.addEventListener('click', () => {
                  document.getElementById('modal-image-src').src = src;
                  document.getElementById('modal-image').classList.remove('hidden');
                });
                pRow.appendChild(img);
              });
              mBox.appendChild(pRow);
            }
            card.appendChild(mBox);
          });

          listEl.appendChild(card);
        });
      }

      // 匯出 CSV
      document.getElementById('btn-export-csv').addEventListener('click', () => {
        const keys = Object.keys(records).sort();
        if (!keys.length) {
          showToast('暫時沒有紀錄可以匯出');
          return;
        }
        const headers = ['天數', '日期', '已領金星', '酵素(mL)', '酵素備註', '三效益生菌', '益生菌備註', '腸快適', '腸快適備註', '蝦青素', '蝦青素備註', 'Q10', 'Q10備註', '坐姿勾腳', '勾腳感受', '睡前深呼吸', '感恩1', '感恩2', '感恩3', '用藥與飲食小記', '早餐', '午餐', '加餐時間', '加餐內容', '晚餐', '食量(%)', '餐後感受', '胃口與餐後備註', '排便次數', '排便狀態', '排便感受', '晨起體重(kg)', '體重備註', '下肢水腫', '水腫感受', '昨晚夜尿', '夜尿感受', '上壓', '下壓', '血壓感受', '相片總數', '整體分享備註'];
        const rows = keys.map(k => {
          const r = records[k];
          const v2 = r.v2 || {};
          const esc = (v) => `"${String(v ?? '').replace(/^[=+@-]/, "'").replace(/"/g, '""')}"`;
          return [
            getDayNumber(k), k, isRecordCompleted(r) ? '是' : '草稿',
            r.enzymeMl ?? '', v2.noteEnzyme || '',
            r.probioticDone ? '是' : (r.probioticStatus === 'skip' ? '未食' : '否'), v2.noteProbiotic || '',
            r.gutDone ? '是' : (r.gutStatus === 'skip' ? '未食' : '否'), v2.noteGut || '',
            r.astaDone ? '是' : (r.astaStatus === 'skip' ? '未食' : '否'), v2.noteAsta || '',
            r.q10Done ? '是' : (r.q10Status === 'skip' ? '未食' : '否'), v2.noteQ10 || '',
            formatAnkleLabel(v2.ankleExercise), v2.ankleNote || '',
            v2.bedtimeBreathing || '', v2.gratitude1 || '', v2.gratitude2 || '', v2.gratitude3 || '', v2.dailyShare || '',
            r.meals?.breakfast?.note || '', r.meals?.lunch?.note || '', v2.snackTime || '', r.meals?.snack?.note || '', r.meals?.dinner?.note || '',
            r.intakePct || '', r.comfort || '', v2.mealFeeling || '',
            r.stoolCount || '', r.stoolType || '', v2.stoolNote || '',
            v2.weightSkipped ? '未量' : (r.weight || ''), v2.weightNote || '',
            v2.edema ? formatEdemaLabel(v2.edema) : '', v2.edemaNote || '',
            v2.nocturia ? formatNocturiaLabel(v2.nocturia) : '', v2.nocturiaNote || '',
            v2.bpSkipped ? '未量' : (r.sbp || ''), v2.bpSkipped ? '未量' : (r.dbp || ''), v2.bpNote || '',
            getTotalPhotosForRecord(r), r.notes || ''
          ].map(esc).join(',');
        });
        const csv = '\uFEFF' + [headers.join(','), ...rows].join('\n');
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Ms_Lai_30天五品與膳食紀錄_${new Date().toISOString().slice(0, 10)}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        showToast('已匯出 CSV 總表');
      });

      // 進度、週獎章與圖表
      function renderProgress() {
        renderWeeklyTrophyCabinet();
        renderStarCalendarWall();
        const keys = Object.keys(records).filter(k => isRecordCompleted(records[k])).sort();
        const totalDays = keys.length;
        document.getElementById('kpi-days').textContent = `${totalDays} 顆⭐`;

        const weights = keys.map(k => parseFloat(records[k].weight)).filter(v => !isNaN(v) && v > 0);
        if (weights.length) {
          const latest = weights[weights.length - 1];
          const diff = (latest - BASELINE_WEIGHT).toFixed(1);
          document.getElementById('kpi-weight').textContent = `${latest.toFixed(1)} kg`;
          document.getElementById('kpi-weight-diff').textContent = `較基線 ${diff > 0 ? '+' : ''}${diff} kg`;
        } else {
          document.getElementById('kpi-weight').textContent = '-- kg';
          document.getElementById('kpi-weight-diff').textContent = '基線 39.0 kg';
        }

        const intakes = keys.map(k => records[k].intakePct).filter(v => v !== null && !isNaN(v));
        document.getElementById('kpi-intake').textContent = intakes.length
          ? `${Math.round(intakes.reduce((a, b) => a + b, 0) / intakes.length)}%`
          : '--%';

        const totalPhotos = keys.reduce((sum, k) => sum + getTotalPhotosForRecord(records[k]), 0);
        document.getElementById('kpi-photos').textContent = `${totalPhotos} 張`;

        if (totalDays > 0) {
          let expected = 0;
          let done = 0;
          keys.forEach(k => {
            const r = records[k];
            expected += 5;
            if (r.enzymeMl > 0) done++;
            if (r.probioticDone) done++;
            if (r.gutDone) done++;
            if (r.astaDone) done++;
            if (r.q10Done) done++;
          });
          document.getElementById('kpi-products').textContent = `應服五品達成：${expected ? Math.round((done / expected) * 100) : 0}%`;
        } else {
          document.getElementById('kpi-products').textContent = '應服五品達成：--%';
        }

        const ctx = document.getElementById('progress-chart').getContext('2d');
        if (chartInstance) chartInstance.destroy();

        const labels = keys.length ? keys.map(k => k.slice(5)) : ['11-23 (基線)'];
        const weightSeries = keys.length ? keys.map(k => parseFloat(records[k].weight) || null) : [39.0];
        const intakeSeries = keys.length ? keys.map(k => records[k].intakePct || null) : [75];

        chartInstance = new Chart(ctx, {
          type: 'line',
          data: {
            labels,
            datasets: [
              {
                label: '晨起體重 (kg)',
                data: weightSeries,
                borderColor: '#0f766e',
                backgroundColor: 'rgba(15, 118, 110, 0.12)',
                yAxisID: 'yWeight',
                tension: 0.25,
                spanGaps: true,
                pointRadius: 4
              },
              {
                label: '食量比例 (%)',
                data: intakeSeries,
                borderColor: '#d97706',
                backgroundColor: 'rgba(217, 119, 6, 0.1)',
                yAxisID: 'yIntake',
                tension: 0.25,
                spanGaps: true,
                pointRadius: 4
              }
            ]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: { mode: 'index', intersect: false },
            scales: {
              yWeight: {
                type: 'linear',
                position: 'left',
                title: { display: true, text: '體重 (kg)' },
                suggestedMin: 37,
                suggestedMax: 42
              },
              yIntake: {
                type: 'linear',
                position: 'right',
                title: { display: true, text: '食量 (%)' },
                min: 0,
                max: 110,
                grid: { drawOnChartArea: false }
              }
            }
          }
        });
      }

      // 提醒 Modal 與圖片 Modal
      document.getElementById('btn-open-reminder').addEventListener('click', () => {
        document.getElementById('modal-reminder').classList.remove('hidden');
      });
      document.getElementById('btn-close-reminder').addEventListener('click', () => {
        document.getElementById('modal-reminder').classList.add('hidden');
      });
      document.getElementById('btn-close-image').addEventListener('click', () => {
        document.getElementById('modal-image').classList.add('hidden');
      });
      document.getElementById('btn-close-reward').addEventListener('click', () => {
        document.getElementById('modal-reward').classList.add('hidden');
      });
      document.getElementById('btn-reward-copy').addEventListener('click', () => {
        document.getElementById('modal-reward').classList.add('hidden');
        document.getElementById('btn-copy-whatsapp').click();
      });
      document.getElementById('btn-close-weekly')?.addEventListener('click', () => {
        document.getElementById('modal-weekly-upgrade').classList.add('hidden');
      });
      document.getElementById('btn-weekly-copy')?.addEventListener('click', () => {
        const doneCount = getCompletedDaysCount();
        const curLvl = getCurrentLevel(doneCount);
        const text = curLvl
          ? `🎉 【Ms Lai 週升級喜訊】已完成第 ${curLvl.lv} 週 7 日打卡（累積 ${doneCount} 顆金星⭐），成功解鎖「${curLvl.icon} ${curLvl.title}」！`
          : `⭐ Ms Lai 已累積 ${doneCount} 顆金星！`;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(() => showToast('已複製週升級喜訊！可貼上 WhatsApp 與 Duncan 分享 🎉')).catch(() => fallbackCopy(text));
        } else {
          fallbackCopy(text);
        }
        document.getElementById('modal-weekly-upgrade').classList.add('hidden');
      });

      function readReminderForm(markOnboarded = false) {
        const current = {
          morning: document.getElementById('input-morning-time').value || '08:00',
          evening: document.getElementById('input-evening-time').value || '20:30',
          phoneEnabled: document.getElementById('chk-phone-remind').checked,
          phone: document.getElementById('input-user-phone').value.trim(),
          emailEnabled: document.getElementById('chk-email-remind').checked,
          email: document.getElementById('input-user-email').value.trim(),
          tasksEnabled: document.getElementById('chk-tasks-remind').checked,
          onboarded: markOnboarded ? true : Boolean(savedReminder.onboarded)
        };
        savedReminder = current;
        saveStorage(REMINDER_KEY, current);
        updateReminderBadge(current);
        updateGoogleCalLinks(current.morning, current.evening);
        return current;
      }

      function updateGoogleCalLinks(mStr, eStr) {
        const mClean = (mStr || '08:00').replace(':', '') + '00';
        const eClean = (eStr || '20:30').replace(':', '') + '00';
        const mEnd = add15Min(mStr || '08:00').replace(':', '') + '00';
        const eEnd = add15Min(eStr || '20:30').replace(':', '') + '00';
        const mUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent('Ms Lai 早上打卡：體重＋早餐拍照＋酵素')}&details=${encodeURIComponent('打開 Ms Lai 每日網頁輸入晨起體重、拍早餐相並打卡五品。')}&dates=20261123T${mClean}/20261123T${mEnd}&ctz=Asia/Hong_Kong&recur=RRULE:FREQ=DAILY;COUNT=30`;
        const eUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent('Ms Lai 晚上打卡：晚餐拍照＋排便＋回報')}&details=${encodeURIComponent('打開 Ms Lai 每日網頁補齊晚餐相片、排便與食量，複製摘要傳給 Duncan。')}&dates=20261123T${eClean}/20261123T${eEnd}&ctz=Asia/Hong_Kong&recur=RRULE:FREQ=DAILY;COUNT=30`;
        document.getElementById('link-gcal-morning').href = mUrl;
        document.getElementById('link-gcal-evening').href = eUrl;
      }

      function add15Min(hhmm) {
        const [h, m] = hhmm.split(':').map(Number);
        const total = (h * 60 + m + 15) % (24 * 60);
        return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
      }

      function updateReminderBadge(rem) {
        document.getElementById('reminder-badge-text').textContent = `${rem.morning} / ${rem.evening}`;
      }

      document.getElementById('input-morning-time').addEventListener('change', () => readReminderForm(false));
      document.getElementById('input-evening-time').addEventListener('change', () => readReminderForm(false));

      document.getElementById('btn-save-onboarding').addEventListener('click', () => {
        const rem = readReminderForm(true);
        document.getElementById('onboarding-pill').textContent = '已設定自動提示';
        document.getElementById('modal-reminder').classList.add('hidden');
        const channels = [];
        if (rem.phoneEnabled) channels.push('手機');
        if (rem.emailEnabled) channels.push('電郵');
        if (rem.tasksEnabled) channels.push('Tasks');
        showToast(`已更新每日 ${rem.morning} / ${rem.evening} 自動提示（${channels.join('・') || '已記錄'}）`);
      });

      document.getElementById('btn-skip-onboarding').addEventListener('click', () => {
        readReminderForm(true);
        document.getElementById('modal-reminder').classList.add('hidden');
        showToast('可隨時按右上角「每日提醒」重新設定');
      });

      document.getElementById('btn-download-ics').addEventListener('click', () => {
        const mVal = document.getElementById('input-morning-time').value || '08:00';
        const eVal = document.getElementById('input-evening-time').value || '20:30';
        saveStorage(REMINDER_KEY, { morning: mVal, evening: eVal });
        updateReminderBadge({ morning: mVal, evening: eVal });

        const mTime = mVal.replace(':', '') + '00';
        const eTime = eVal.replace(':', '') + '00';
        const ics = [
          'BEGIN:VCALENDAR',
          'VERSION:2.0',
          'PRODID:-//MsLai//30DayMealTracker//ZH',
          'BEGIN:VEVENT',
          'UID:mslai-morning-v2@tracker',
          `DTSTART;TZID=Asia/Hong_Kong:20261123T${mTime}`,
          'RRULE:FREQ=DAILY;COUNT=30',
          'SUMMARY:量晨起體重＋拍早餐相＋飲酵素',
          'DESCRIPTION:打開 Ms Lai 每日網頁輸入體重、拍早餐相片並按階段打卡五品（益生菌與抗生素相隔2小時）。',
          'BEGIN:VALARM',
          'TRIGGER:PT0M',
          'ACTION:DISPLAY',
          'DESCRIPTION:Reminder',
          'END:VALARM',
          'END:VEVENT',
          'BEGIN:VEVENT',
          'UID:mslai-evening-v2@tracker',
          `DTSTART;TZID=Asia/Hong_Kong:20261123T${eTime}`,
          'RRULE:FREQ=DAILY;COUNT=30',
          'SUMMARY:拍晚餐相＋記排便與食量＋傳給 Duncan',
          'DESCRIPTION:打開 Ms Lai 每日網頁補齊今日三餐相片、排便與食量，按複製摘要傳給 Duncan。',
          'BEGIN:VALARM',
          'TRIGGER:PT0M',
          'ACTION:DISPLAY',
          'DESCRIPTION:Reminder',
          'END:VALARM',
          'END:VEVENT',
          'END:VCALENDAR'
        ].join('\r\n');

        const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'Ms_Lai_30天每餐拍照與五品提醒.ics';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        showToast('已下載行事曆檔，打開即可加入每日鬧鐘提醒');
      });

      document.getElementById('btn-enable-browser-notif').addEventListener('click', () => {
        const rem = {
          morning: document.getElementById('input-morning-time').value || '08:00',
          evening: document.getElementById('input-evening-time').value || '20:30'
        };
        saveStorage(REMINDER_KEY, rem);
        updateReminderBadge(rem);

        if ('Notification' in window) {
          Notification.requestPermission().then(perm => {
            if (perm === 'granted') {
              new Notification('Ms Lai 每日膳食拍照提醒已開啟', {
                body: `此頁開啟期間可提醒打卡；關閉頁面後請使用手機行事曆提醒。`
              });
              showToast('已更新提醒時間並發送測試通知');
            } else {
              showToast('已更新提醒時間（建議使用上方「加入手機行事曆」最穩定）');
            }
          });
        } else {
          showToast('已更新提醒時間（建議使用上方「加入手機行事曆」最穩定）');
        }
      });

      if (reminderTimer) clearInterval(reminderTimer);
      reminderTimer = setInterval(() => {
        const rem = loadStorage(REMINDER_KEY, { morning: '08:00', evening: '20:30' });
        const now = new Date();
        const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
        if ((hhmm === rem.morning || hhmm === rem.evening) && now.getSeconds() < 10) {
          if ('Notification' in window && Notification.permission === 'granted') {
            new Notification('Ms Lai 打卡時間到了', { body: '記得拍低今餐相片並記錄五品、體重與排便。' });
          } else {
            showToast('⏰ 記得拍低今餐相片並記錄今日五品與體重');
          }
        }
      }, 10000);

      CLOUD.ready = true;
      window.addEventListener('beforeunload', event => {
        if (cloudRevision !== cloudSavedRevision || CLOUD.photosBusy) { event.preventDefault(); event.returnValue = ''; }
      });
      window.addEventListener('online', () => {
        if (cloudRevision !== cloudSavedRevision) {
          const snap = captureCurrentDay();
          if (validateCompleteForStar(snap).length === 0) saveCurrentDay(true);
        }
      });
      document.getElementById('cloud-backup').addEventListener('click', () => CLOUD.backup(captureCurrentDay()));
      document.getElementById('cloud-logout').addEventListener('click', async () => {
        if (CLOUD.photosBusy) return;
        const snap = captureCurrentDay();
        if (cloudRevision !== cloudSavedRevision && validateCompleteForStar(snap).length === 0) {
          if (!(await saveCurrentDay(true))) return;
        }
        await CLOUD.logout();
      });
      loadDateToForm(formState.date);
      updateTopProgressUI();
      if (!savedReminder.onboarded) {
        document.getElementById('onboarding-pill').textContent = '首次使用設定（30秒完成）';
        document.getElementById('modal-reminder').classList.remove('hidden');
      } else {
        document.getElementById('onboarding-pill').textContent = '每日自動提示設定';
      }
    })().catch(error => { console.error("Preview connection failed"); const status = document.getElementById("cloud-status"); if (status) status.textContent = "預覽連線未完成，請重新登入後再試。"; });
