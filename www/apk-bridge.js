/* ==========================================================================
   江上七楼 APK Bridge & Playability Enhancement Layer (V25 Mobile Edition)
   1. Android Native Polish:
      - Safe-area insets (notch / gesture bar) & Immersive StatusBar (#132e30)
      - Android Hardware Back Button interception (close modal -> double-tap exit)
      - Background Audio Auto-Pause & Auto-Resume (visibilitychange + appStateChange)
      - Native Save Export (Capacitor Filesystem + Share + Clipboard fallback)
   2. Playability Upgrades ("增加可玩性"):
      - 【雅集飞花令】60秒限时连击挑战 (4选1极速对句 + 连击暴击 ×2/×3/×5)
      - 【错题锦囊】自动收集薄弱名句，一键专攻重刷
      - 【江上称号体系】青衫书生 → 洪都墨客 → 落霞词宗 → 滕王阁主 + 每日打卡连胜
      - 【掌机触感反馈】微震动 (navigator.vibrate) 响应风帆冲刺与连击答对
   ========================================================================== */
(function () {
  'use strict';

  // --- 1. Inject Mobile Safe-Area & Challenge Modal CSS ---
  const style = document.createElement('style');
  style.textContent = `
    :root {
      --apk-sat: env(safe-area-inset-top, 0px);
      --apk-sab: env(safe-area-inset-bottom, 0px);
    }
    body {
      padding-top: var(--apk-sat);
      padding-bottom: var(--apk-sab);
      -webkit-tap-highlight-color: transparent;
      overscroll-behavior: none;
    }
    .apk-toast {
      position: fixed;
      left: 50%;
      bottom: calc(28px + var(--apk-sab));
      transform: translateX(-50%) translateY(16px);
      background: rgba(16, 43, 45, 0.94);
      color: #fff3d6;
      border: 1px solid #d4b068;
      padding: 10px 18px;
      border-radius: 999px;
      font: 600 13px/1.3 "Microsoft YaHei", system-ui, sans-serif;
      box-shadow: 0 10px 28px rgba(0, 0, 0, 0.45);
      opacity: 0;
      pointer-events: none;
      transition: all 0.25s ease;
      z-index: 99999;
      white-space: nowrap;
    }
    .apk-toast.show {
      opacity: 1;
      transform: translateX(-50%) translateY(0);
    }
    .headTools {
      gap: 4px !important;
      flex-wrap: nowrap !important;
      overflow-x: auto !important;
      scrollbar-width: none;
    }
    .headTools::-webkit-scrollbar { display: none; }
    .stage .headTools button {
      font-size: 12.5px !important;
      padding: 4px 7px !important;
      white-space: nowrap !important;
    }
    .apk-challenge-btn {
      color: #38280c !important;
      background: linear-gradient(135deg, #f8d581, #e0ab4f) !important;
      border: 1px solid #fff0c2 !important;
      font-weight: 700 !important;
      box-shadow: 0 2px 8px rgba(248, 213, 129, 0.35);
    }
    dialog.apk-modal {
      width: min(94vw, 520px);
      max-height: 88svh;
      border: 1.5px solid #c9a664;
      border-radius: 16px;
      padding: 0;
      background: #fcf8ed;
      color: #1f3935;
      box-shadow: 0 22px 54px rgba(0, 0, 0, 0.55);
      overflow: hidden;
      font-family: "Microsoft YaHei", system-ui, sans-serif;
    }
    dialog.apk-modal::backdrop {
      background: rgba(8, 24, 26, 0.72);
      backdrop-filter: blur(4px);
    }
    .apk-m-head {
      background: linear-gradient(135deg, #132e30, #1d4a4d);
      color: #fff3d6;
      padding: 14px 16px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-bottom: 2px solid #c9a664;
    }
    .apk-m-head h2 {
      margin: 0;
      font-size: 17px;
      letter-spacing: 1px;
    }
    .apk-m-close {
      background: rgba(255, 243, 214, 0.14);
      color: #fff3d6;
      border: 1px solid rgba(255, 243, 214, 0.35);
      border-radius: 8px;
      padding: 5px 11px;
      font-size: 13px;
      cursor: pointer;
    }
    .apk-m-body {
      padding: 16px;
      overflow-y: auto;
      max-height: calc(88svh - 58px);
    }
    .apk-kpi-row {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 8px;
      margin-bottom: 14px;
    }
    .apk-kpi {
      background: #f2ead8;
      border: 1px solid #d9cbb0;
      border-radius: 10px;
      padding: 8px 6px;
      text-align: center;
    }
    .apk-kpi b {
      display: block;
      font-size: 18px;
      color: #9e3426;
    }
    .apk-kpi span {
      font-size: 11px;
      color: #5c5347;
    }
    .apk-rank-badge {
      display: inline-block;
      background: #173b3b;
      color: #f8d581;
      border-radius: 999px;
      padding: 3px 11px;
      font-size: 12px;
      font-weight: 700;
      margin-bottom: 12px;
    }
    .apk-timer-bar {
      height: 8px;
      background: #e5dac5;
      border-radius: 999px;
      overflow: hidden;
      margin-bottom: 12px;
    }
    .apk-timer-fill {
      height: 100%;
      width: 100%;
      background: linear-gradient(90deg, #2d7a6e, #d99b38, #c43c2b);
      transition: width 0.2s linear;
    }
    .apk-q-box {
      background: #fffdf7;
      border: 1.5px solid #d4c4a6;
      border-radius: 12px;
      padding: 14px;
      text-align: center;
      margin-bottom: 12px;
    }
    .apk-q-hint {
      font-size: 12px;
      color: #8a5634;
      margin-bottom: 6px;
    }
    .apk-q-verse {
      font-size: 18px;
      font-weight: 700;
      color: #162e2c;
      line-height: 1.5;
    }
    .apk-opts {
      display: grid;
      grid-template-columns: 1fr;
      gap: 8px;
    }
    .apk-opt {
      text-align: left;
      padding: 11px 13px;
      border-radius: 10px;
      border: 1.2px solid #cbbba0;
      background: #fffcf4;
      color: #1f3532;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.15s ease;
    }
    .apk-opt:active { transform: scale(0.985); }
    .apk-opt.correct { background: #dff4ea; border-color: #21825c; color: #115238; }
    .apk-opt.wrong { background: #fbe4e1; border-color: #b83728; color: #7c1f16; }
    .apk-actions {
      display: flex;
      gap: 8px;
      margin-top: 14px;
      flex-wrap: wrap;
    }
    .apk-btn-primary {
      flex: 1;
      min-width: 120px;
      padding: 11px 14px;
      border-radius: 10px;
      border: none;
      background: linear-gradient(135deg, #174143, #235e61);
      color: #fff3d6;
      font-size: 14px;
      font-weight: 700;
      cursor: pointer;
    }
    .apk-btn-gold {
      flex: 1;
      min-width: 120px;
      padding: 11px 14px;
      border-radius: 10px;
      border: 1px solid #c9973b;
      background: linear-gradient(135deg, #f8d581, #e4b255);
      color: #38280c;
      font-size: 14px;
      font-weight: 700;
      cursor: pointer;
    }
  `;
  document.head.appendChild(style);

  // --- 2. Toast & Haptics Helpers ---
  let toastEl = null;
  let toastTimer = 0;
  function showToast(msg) {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'apk-toast';
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2100);
  }

  function vibrate(ms) {
    try {
      if (navigator.vibrate) navigator.vibrate(ms);
    } catch (_) {}
  }

  // Add subtle tactile feedback to game dash/action buttons
  document.addEventListener('pointerdown', (e) => {
    const btn = e.target && e.target.closest && e.target.closest('#dash, button.primary, .apk-opt');
    if (btn) vibrate(12);
  }, { passive: true });

  // --- 3. Native Save Export Bridge (Capacitor Filesystem + Share + Clipboard fallback) ---
  window.apkExportSave = async function (filename, jsonText, onStatus) {
    const report = (m) => {
      if (typeof onStatus === 'function') onStatus(m);
      showToast(m);
    };
    try {
      const cap = window.Capacitor;
      if (cap && cap.isNativePlatform && cap.isNativePlatform()) {
        const Plugins = cap.Plugins || {};
        if (Plugins.Filesystem && Plugins.Share) {
          const writeRes = await Plugins.Filesystem.writeFile({
            path: filename,
            data: jsonText,
            directory: 'CACHE',
            encoding: 'utf8'
          });
          await Plugins.Share.share({
            title: '滕王阁序 · 进度存档',
            text: '滕王阁序离线进度备份（JSON）',
            url: writeRes.uri,
            dialogTitle: '保存或分享存档文件'
          });
          report('已调用系统分享导出存档：' + filename);
          return;
        }
      }
      // Browser / fallback: copy to clipboard + trigger blob download
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(jsonText).catch(() => {});
      }
      const url = URL.createObjectURL(new Blob([jsonText], { type: 'application/json' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
      report('已导出存档文件（同时已复制存档内容到剪贴板）。');
    } catch (err) {
      report('导出存档遇到问题：' + (err && err.message ? err.message : '请重试'));
    }
  };

  // --- 4. Background Audio Auto-Pause & Auto-Resume ---
  const pausedByBg = new Set();
  function pauseAllAudioForBg() {
    document.querySelectorAll('audio').forEach((el) => {
      if (!el.paused) {
        pausedByBg.add(el);
        try { el.pause(); } catch (_) {}
      }
    });
    if (typeof ambient !== 'undefined' && ambient && !ambient.paused) {
      pausedByBg.add(ambient);
      try { ambient.pause(); } catch (_) {}
    }
  }
  function resumeAudioFromBg() {
    pausedByBg.forEach((el) => {
      try { el.play().catch(() => {}); } catch (_) {}
    });
    pausedByBg.clear();
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pauseAllAudioForBg();
    else resumeAudioFromBg();
  });

  // --- 5. Capacitor Native Plugins (StatusBar + Hardware Back Button + AppState) ---
  function initCapacitorNative() {
    const cap = window.Capacitor;
    if (!cap || !cap.Plugins) return;
    const { App, StatusBar } = cap.Plugins;
    if (StatusBar) {
      try {
        StatusBar.setBackgroundColor({ color: '#132e30' });
        StatusBar.setStyle({ style: 'DARK' });
      } catch (_) {}
    }
    if (App) {
      let lastBack = 0;
      App.addListener('appStateChange', ({ isActive }) => {
        if (!isActive) pauseAllAudioForBg();
        else resumeAudioFromBg();
      });
      App.addListener('backButton', () => {
        // 1. Close any open <dialog>
        const openDialog = document.querySelector('dialog[open]');
        if (openDialog) {
          try { openDialog.close(); } catch (_) { openDialog.remove(); }
          return;
        }
        // 2. Close #sheet overlay if open
        const sheet = document.getElementById('sheet');
        if (sheet && !sheet.hidden && sheet.classList.contains('open')) {
          const closeBtn = sheet.querySelector('button[aria-label*="关"], .close, button');
          if (closeBtn) { closeBtn.click(); return; }
        }
        // 3. Double-tap to exit
        const now = Date.now();
        if (now - lastBack < 2000) {
          App.exitApp();
        } else {
          lastBack = now;
          showToast('再按一次返回键退出《滕王阁序》');
        }
      });
    }
  }
  initCapacitorNative();

  // --- 6. Playability Upgrade: 【雅集飞花令 · 60秒连击挑战 & 错题锦囊】 ---
  const STORE_KEY = 'qilou-arcade-v1';
  const COUPLETS = [
    ['豫章故郡，洪都新府。', '星分翼轸，地接衡庐。', '开篇点明洪州地理与天文分野'],
    ['襟三江而带五湖，', '控蛮荆而引瓯越。', '意动用法，写南昌山川咽喉之势'],
    ['物华天宝，龙光射牛斗之墟；', '人杰地灵，徐孺下陈蕃之榻。', '丰城宝剑与陈蕃下榻双典故'],
    ['十旬休假，胜友如云；', '千里逢迎，高朋满座。', '唐代官员旬假与宾客云集盛况'],
    ['腾蛟起凤，孟学士之词宗；', '紫电清霜，王将军之武库。', '赞誉席间文坛宗师与名将'],
    ['潦水尽而寒潭清，', '烟光凝而暮山紫。', '深秋薄暮最具色彩层次的名句'],
    ['层峦耸翠，上出重霄；', '飞阁流丹，下临无地。', '一上一下写出滕王阁凌空之势'],
    ['落霞与孤鹜齐飞，', '秋水共长天一色。', '全篇千古第一写景绝唱'],
    ['渔舟唱晚，响穷彭蠡之滨；', '雁阵惊寒，声断衡阳之浦。', '远近听觉空间感极强的秋江图'],
    ['天高地迥，觉宇宙之无穷；', '兴尽悲来，识盈虚之有数。', '全篇由欢转悲的哲理转折点'],
    ['关山难越，谁悲失路之人；', '萍水相逢，尽是他乡之客。', '漂泊旅人相逢共情的千古名句'],
    ['时运不齐，命途多舛；', '冯唐易老，李广难封。', '连用汉代两位怀才不遇名臣名将'],
    ['老当益壮，宁移白首之心？', '穷且益坚，不坠青云之志。', '全篇精神最高峰，逆境不坠壮志'],
    ['酌贪泉而觉爽，', '处涸辙以犹欢。', '吴隐之贪泉清廉与涸辙之鱼乐观'],
    ['北海虽赊，扶摇可接；', '东隅已逝，桑榆非晚。', '失之早年仍可补于晚年'],
    ['无路请缨，等终军之弱冠；', '有怀投笔，慕宗悫之长风。', '终军、班超、宗悫三大少年豪杰'],
    ['杨意不逢，抚凌云而自惜；', '钟期既遇，奏流水以何惭！', '司马相如与伯牙子期知音典故'],
    ['画栋朝飞南浦云，', '珠帘暮卷西山雨。', '《滕王阁诗》朝暮空镜名联'],
    ['闲云潭影日悠悠，', '物换星移几度秋。', '成语“物换星移”出处'],
    ['阁中帝子今何在？', '槛外长江空自流。', '全篇压轴终章，余韵无穷']
  ];

  function loadArcade() {
    try {
      return Object.assign({ bestScore: 0, bestCombo: 0, totalCorrect: 0, streakDays: 0, lastDay: '', weak: [] },
        JSON.parse(localStorage.getItem(STORE_KEY) || '{}'));
    } catch (_) {
      return { bestScore: 0, bestCombo: 0, totalCorrect: 0, streakDays: 0, lastDay: '', weak: [] };
    }
  }
  function saveArcade(st) {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(st)); } catch (_) {}
  }
  function getRankTitle(totalCorrect) {
    if (totalCorrect >= 120) return '滕王阁主';
    if (totalCorrect >= 60)  return '落霞词宗';
    if (totalCorrect >= 25)  return '洪都墨客';
    return '青衫书生';
  }
  function todayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  }

  function openArcadeModal() {
    const existing = document.getElementById('apkArcadeModal');
    if (existing) existing.remove();

    const dlg = document.createElement('dialog');
    dlg.id = 'apkArcadeModal';
    dlg.className = 'apk-modal';
    dlg.innerHTML = `
      <div class="apk-m-head">
        <h2>雅集飞花令 · 60秒连击挑战</h2>
        <button type="button" class="apk-m-close" id="apkArcClose">关闭</button>
      </div>
      <div class="apk-m-body" id="apkArcBody"></div>
    `;
    document.body.appendChild(dlg);

    const body = dlg.querySelector('#apkArcBody');
    let timerId = 0;

    function closeDlg() {
      clearInterval(timerId);
      if (dlg.open) dlg.close();
      dlg.remove();
    }
    dlg.querySelector('#apkArcClose').onclick = closeDlg;
    dlg.addEventListener('cancel', (e) => { e.preventDefault(); closeDlg(); });

    function renderHome() {
      clearInterval(timerId);
      const st = loadArcade();
      const rank = getRankTitle(st.totalCorrect);
      const weakCount = (st.weak || []).length;
      body.innerHTML = `
        <div class="apk-rank-badge">当前雅号：${rank}（累计答对 ${st.totalCorrect} 句）</div>
        <div class="apk-kpi-row">
          <div class="apk-kpi"><b>${st.bestScore}</b><span>历史最高分</span></div>
          <div class="apk-kpi"><b>${st.bestCombo}</b><span>最高连击</span></div>
          <div class="apk-kpi"><b>${st.streakDays} 天</b><span>打卡连胜</span></div>
        </div>
        <div class="apk-q-box">
          <div class="apk-q-hint">玩法规则 · 节奏爽快</div>
          <div style="font-size:13.5px;line-height:1.65;color:#2c423f;text-align:left">
            • 限时 <b>60 秒</b>，看上句极速 4 选 1 接下句。<br/>
            • 连续答对触发暴击倍率：<b>3连 ×2 · 6连 ×3 · 10连 ×5</b>！<br/>
            • 答错的句子自动收入<b>「错题锦囊」</b>，随时一键专攻薄弱句。
          </div>
        </div>
        <div class="apk-actions">
          <button type="button" class="apk-btn-gold" id="apkStartRush">开始 60 秒连击挑战</button>
          <button type="button" class="apk-btn-primary" id="apkStartWeak">${weakCount ? `专攻错题锦囊 (${weakCount})` : '错题锦囊（暂无错题）'}</button>
        </div>
      `;
      body.querySelector('#apkStartRush').onclick = () => startRound(false);
      body.querySelector('#apkStartWeak').onclick = () => {
        if (!weakCount) { showToast('太厉害了！目前错题锦囊为空'); return; }
        startRound(true);
      };
    }

    function startRound(weakOnly) {
      let timeLeft = 60;
      let score = 0;
      let combo = 0;
      let maxCombo = 0;
      let rightCount = 0;
      let locked = false;
      const st = loadArcade();

      // Daily streak check
      const tk = todayKey();
      if (st.lastDay !== tk) {
        st.streakDays = (st.streakDays || 0) + 1;
        st.lastDay = tk;
        saveArcade(st);
      }

      const poolIndices = weakOnly && st.weak.length ? [...st.weak] : COUPLETS.map((_, i) => i);

      function nextQuestion() {
        locked = false;
        const qIdx = poolIndices[Math.floor(Math.random() * poolIndices.length)];
        const [prompt, answer, note] = COUPLETS[qIdx];
        const wrongs = [];
        while (wrongs.length < 3) {
          const r = Math.floor(Math.random() * COUPLETS.length);
          if (r !== qIdx && !wrongs.includes(COUPLETS[r][1])) wrongs.push(COUPLETS[r][1]);
        }
        const options = [answer, ...wrongs].sort(() => Math.random() - 0.5);
        const mult = combo >= 10 ? 5 : combo >= 6 ? 3 : combo >= 3 ? 2 : 1;

        body.innerHTML = `
          <div class="apk-kpi-row">
            <div class="apk-kpi"><b id="apkTime">${timeLeft}s</b><span>剩余时间</span></div>
            <div class="apk-kpi"><b>${score}</b><span>当前得分</span></div>
            <div class="apk-kpi"><b>${combo} 连 (×${mult})</b><span>连击暴击</span></div>
          </div>
          <div class="apk-timer-bar"><div class="apk-timer-fill" id="apkFill" style="width:${(timeLeft/60)*100}%"></div></div>
          <div class="apk-q-box">
            <div class="apk-q-hint">${weakOnly ? '错题锦囊专攻 · 请接下句' : '飞花令对句 · 请接下句'}</div>
            <div class="apk-q-verse">${prompt}</div>
          </div>
          <div class="apk-opts">
            ${options.map((o, i) => `<button type="button" class="apk-opt" data-i="${i}">${String.fromCharCode(65 + i)}. ${o}</button>`).join('')}
          </div>
          <div id="apkNote" style="min-height:22px;margin-top:10px;font-size:12.5px;color:#7a4a2a;text-align:center"></div>
        `;

        body.querySelectorAll('.apk-opt').forEach((btn, idx) => {
          btn.onclick = () => {
            if (locked) return;
            locked = true;
            const chosen = options[idx];
            const isRight = chosen === answer;
            if (isRight) {
              btn.classList.add('correct');
              combo++;
              rightCount++;
              if (combo > maxCombo) maxCombo = combo;
              const pts = 10 * (combo >= 10 ? 5 : combo >= 6 ? 3 : combo >= 3 ? 2 : 1);
              score += pts;
              vibrate(18);
              // Remove from weak list if mastered
              st.weak = (st.weak || []).filter((x) => x !== qIdx);
              st.totalCorrect = (st.totalCorrect || 0) + 1;
              if (score > st.bestScore) st.bestScore = score;
              if (maxCombo > st.bestCombo) st.bestCombo = maxCombo;
              saveArcade(st);
              body.querySelector('#apkNote').textContent = `✓ +${pts} 分！${note}`;
            } else {
              btn.classList.add('wrong');
              const rightBtn = Array.from(body.querySelectorAll('.apk-opt')).find((_, k) => options[k] === answer);
              if (rightBtn) rightBtn.classList.add('correct');
              combo = 0;
              vibrate([30, 40, 30]);
              if (!st.weak.includes(qIdx)) { st.weak.push(qIdx); saveArcade(st); }
              body.querySelector('#apkNote').textContent = `✗ 记入错题锦囊 · ${note}`;
            }
            setTimeout(() => {
              if (timeLeft > 0 && dlg.isConnected) nextQuestion();
            }, isRight ? 460 : 1050);
          };
        });
      }

      function finishRound() {
        clearInterval(timerId);
        const cur = loadArcade();
        body.innerHTML = `
          <div class="apk-q-box">
            <div class="apk-q-hint">雅集结榜 · 60 秒挑战完成</div>
            <div class="apk-q-verse" style="font-size:26px;color:#9e3426">${score} 分</div>
            <div style="font-size:13px;color:#4a5d5a;margin-top:6px">
              本局答对 <b>${rightCount}</b> 句 · 最高 <b>${maxCombo}</b> 连击 · 当前称号 <b>${getRankTitle(cur.totalCorrect)}</b>
            </div>
          </div>
          <div class="apk-actions">
            <button type="button" class="apk-btn-gold" id="apkAgain">再来一局</button>
            <button type="button" class="apk-btn-primary" id="apkBackHome">返回雅集主页</button>
          </div>
        `;
        body.querySelector('#apkAgain').onclick = () => startRound(weakOnly);
        body.querySelector('#apkBackHome').onclick = renderHome;
      }

      nextQuestion();
      clearInterval(timerId);
      timerId = setInterval(() => {
        timeLeft--;
        const tEl = body.querySelector('#apkTime');
        const fEl = body.querySelector('#apkFill');
        if (tEl) tEl.textContent = timeLeft + 's';
        if (fEl) fEl.style.width = Math.max(0, (timeLeft / 60) * 100) + '%';
        if (timeLeft <= 0) finishRound();
      }, 1000);
    }

    renderHome();
    if (typeof dlg.showModal === 'function') dlg.showModal();
    else dlg.setAttribute('open', '');
  }

  // Mount the "雅集挑战" button cleanly into the game's existing .headTools bar
  function mountArcadeButton() {
    const tools = document.querySelector('.headTools');
    if (!tools || document.getElementById('apkArcadeBtn')) return;
    const btn = document.createElement('button');
    btn.id = 'apkArcadeBtn';
    btn.type = 'button';
    btn.className = 'apk-challenge-btn';
    btn.textContent = '飞花令';
    btn.onclick = openArcadeModal;
    tools.prepend(btn);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountArcadeButton);
  } else {
    mountArcadeButton();
  }
})();
