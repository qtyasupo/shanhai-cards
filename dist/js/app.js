(function (global) {
  'use strict';

  var DATA = global.SHANHAI_DATA;
  var BRIDGE = global.XHSBridge;
  var TAROT = global.TarotWebGL;
  var TALISMAN = global.TalismanFX;
  var POSTER = global.PosterMaker;

  var EXCHANGE_COST = {
    R: 60,
    SR: 110,
    SSR: 180,
    SP: 300
  };

  var state = {
    tickets: 5,
    spirit: 0,
    totalDraws: 0,
    pityHigh: 0,
    pitySp: 0,
    owned: {},
    activeCardId: null,
    destinyCardId: null,
    previewCardId: null,
    altarMode: 'intro', // 'intro' | 'summon' | 'claim' | 'hub'
    isShowingBack: false,
    poolMode: 'standard',
    isFollower: false,
    followBonusClaimed: false,
    lastSignDate: '',
    codexFilter: 'ALL',
    posterMode: 'report',
    posterCardId: null,
    currentView: 'altar',
    reversalCount: 0,
    quizCorrect: 0,
    quizIndex: 0,
    quizTodayDate: '',
    quizTodayRewards: 0,
    blessedNextSrPlus: false,
    unluckyStreak: 0
  };

  var tarotStage = null;
  var talismanPad = null;
  var drawBusy = false;
  var pendingClaim = null; // { res, isDestinyFirst, runeName, showFakeBlue, preOwnedCount }
  var lastClaimedSummary = null; // { card, isNew, gainedSpirit, isDestinyFirst }
  var followBusy = false;
  var toastTimer = 0;
  var currentPosterDataUrl = '';
  var touchStart = null;
  var lastTouchTapAt = 0;
  var activeQuizObj = null;
  var quizAnswered = false;

  function $(id) {
    return document.getElementById(id);
  }

  function todayKey() {
    var d = new Date();
    var m = String(d.getMonth() + 1);
    var day = String(d.getDate());
    if (m.length < 2) m = '0' + m;
    if (day.length < 2) day = '0' + day;
    return d.getFullYear() + '-' + m + '-' + day;
  }

  function showToast(msg) {
    var el = $('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-show');
    if (toastTimer) global.clearTimeout(toastTimer);
    toastTimer = global.setTimeout(function () {
      el.classList.remove('is-show');
    }, 2600);
  }

  function ownedCount() {
    var count = 0;
    for (var i = 0; i < DATA.CARDS.length; i++) {
      if (state.owned[DATA.CARDS[i].id] > 0) count++;
    }
    return count;
  }

  function currentDisplayCard() {
    if (state.previewCardId && DATA.CARD_MAP[state.previewCardId]) {
      return DATA.CARD_MAP[state.previewCardId];
    }
    if (state.activeCardId && DATA.CARD_MAP[state.activeCardId]) {
      return DATA.CARD_MAP[state.activeCardId];
    }
    return null;
  }

  function saveState() {
    BRIDGE.writeSave({
      tickets: state.tickets,
      spirit: state.spirit,
      totalDraws: state.totalDraws,
      pityHigh: state.pityHigh,
      pitySp: state.pitySp,
      owned: state.owned,
      activeCardId: state.activeCardId,
      destinyCardId: state.destinyCardId,
      poolMode: state.poolMode,
      followBonusClaimed: state.followBonusClaimed,
      lastSignDate: state.lastSignDate,
      reversalCount: state.reversalCount,
      quizCorrect: state.quizCorrect,
      quizIndex: state.quizIndex,
      quizTodayDate: state.quizTodayDate,
      quizTodayRewards: state.quizTodayRewards,
      blessedNextSrPlus: state.blessedNextSrPlus,
      unluckyStreak: state.unluckyStreak
    });
  }

  function applyLoadedSave(saved) {
    if (!saved || typeof saved !== 'object') return;
    if (typeof saved.tickets === 'number') state.tickets = Math.max(0, Math.min(999, saved.tickets));
    if (typeof saved.spirit === 'number') state.spirit = Math.max(0, saved.spirit);
    if (typeof saved.totalDraws === 'number') state.totalDraws = Math.max(0, saved.totalDraws);
    if (typeof saved.pityHigh === 'number') state.pityHigh = Math.max(0, saved.pityHigh);
    if (typeof saved.pitySp === 'number') state.pitySp = Math.max(0, saved.pitySp);
    if (typeof saved.reversalCount === 'number') state.reversalCount = Math.max(0, saved.reversalCount);
    if (typeof saved.quizCorrect === 'number') state.quizCorrect = Math.max(0, saved.quizCorrect);
    if (typeof saved.quizIndex === 'number') state.quizIndex = Math.max(0, saved.quizIndex);
    if (typeof saved.quizTodayDate === 'string') state.quizTodayDate = saved.quizTodayDate;
    if (typeof saved.quizTodayRewards === 'number') state.quizTodayRewards = Math.max(0, saved.quizTodayRewards);
    if (saved.blessedNextSrPlus) state.blessedNextSrPlus = true;
    if (typeof saved.unluckyStreak === 'number') state.unluckyStreak = Math.max(0, saved.unluckyStreak);

    if (saved.owned && typeof saved.owned === 'object') {
      state.owned = {};
      for (var i = 0; i < DATA.CARDS.length; i++) {
        var cid = DATA.CARDS[i].id;
        if (typeof saved.owned[cid] === 'number' && saved.owned[cid] > 0) {
          state.owned[cid] = saved.owned[cid];
        }
      }
    }
    if (saved.activeCardId && DATA.CARD_MAP[saved.activeCardId]) {
      state.activeCardId = saved.activeCardId;
      state.altarMode = 'hub';
      state.isShowingBack = false;
    }
    if (saved.destinyCardId && DATA.CARD_MAP[saved.destinyCardId]) {
      state.destinyCardId = saved.destinyCardId;
    } else if (state.activeCardId) {
      state.destinyCardId = state.activeCardId;
    }
    if (saved.poolMode === 'secret' && state.isFollower) {
      state.poolMode = 'secret';
    }
    if (saved.followBonusClaimed) state.followBonusClaimed = true;
    if (typeof saved.lastSignDate === 'string') state.lastSignDate = saved.lastSignDate;
  }

  /* ================= GACHA PROBABILITY & PITY ENGINE ================= */
  function pickByRarity(rarity) {
    var pool = [];
    for (var i = 0; i < DATA.CARDS.length; i++) {
      if (DATA.CARDS[i].rarity === rarity) pool.push(DATA.CARDS[i]);
    }
    var unowned = [];
    for (var j = 0; j < pool.length; j++) {
      if (!state.owned[pool[j].id]) unowned.push(pool[j]);
    }
    var targetPool = (unowned.length > 0 && Math.random() < 0.74) ? unowned : pool;
    return targetPool[Math.floor(Math.random() * targetPool.length)];
  }

  function rollSingleCard() {
    state.totalDraws += 1;
    state.pityHigh += 1;
    if (state.poolMode === 'secret') state.pitySp += 1;

    var rarity = 'R';
    if (state.totalDraws === 1) {
      rarity = Math.random() < 0.5 ? 'SSR' : 'SR';
    } else if (state.poolMode === 'secret' && state.pitySp >= 8) {
      rarity = 'SP';
    } else if (state.pityHigh >= 6) {
      rarity = (state.poolMode === 'secret' && Math.random() < 0.46) ? 'SP' : (Math.random() < 0.24 ? 'SP' : 'SSR');
    } else {
      var r = Math.random();
      if (state.poolMode === 'secret') {
        if (r < 0.18) rarity = 'SP';
        else if (r < 0.46) rarity = 'SSR';
        else if (r < 0.80) rarity = 'SR';
        else rarity = 'R';
      } else {
        if (r < 0.06) rarity = 'SP';
        else if (r < 0.26) rarity = 'SSR';
        else if (r < 0.64) rarity = 'SR';
        else rarity = 'R';
      }
    }

    if (state.blessedNextSrPlus) {
      state.blessedNextSrPlus = false;
      if (rarity === 'R') rarity = Math.random() < 0.36 ? 'SSR' : 'SR';
    }

    if (rarity === 'SP') {
      state.pitySp = 0;
      state.pityHigh = 0;
    } else if (rarity === 'SSR') {
      state.pityHigh = 0;
    }

    var card = pickByRarity(rarity);
    var isNew = !state.owned[card.id];
    var gainedSpirit = 0;
    if (isNew) {
      state.owned[card.id] = 1;
    } else {
      state.owned[card.id] += 1;
      gainedSpirit = DATA.RARITY_META[card.rarity].spiritValue;
      state.spirit += gainedSpirit;
    }

    if (rarity === 'R' || !isNew) state.unluckyStreak += 1;
    else state.unluckyStreak = 0;

    return { card: card, isNew: isNew, gainedSpirit: gainedSpirit };
  }

  /* ================= STUDIO & MODE RENDERING ================= */
  function syncStudioVisuals() {
    var introVeil = $('introVeil');
    var readyGuide = $('readyGuide');
    var talismanLayer = $('talismanLayer');
    var claimBanner = $('claimBanner');
    var altarFooter = $('altarFooter');
    var hubRow = $('hubActionRow');
    var summonRow = $('summonActionRow');
    var claimRow = $('claimActionRow');

    var chipEl = $('capRarityChip');
    var titleEl = $('capTitle');
    var destinyEl = $('capDestinyTag');
    var subEl = $('capSub');

    // Reset visibility first
    introVeil.classList.add('is-hidden');
    readyGuide.classList.add('is-hidden');
    talismanLayer.classList.add('is-hidden');
    claimBanner.classList.add('is-hidden');
    hubRow.classList.add('is-hidden');
    summonRow.classList.add('is-hidden');
    claimRow.classList.add('is-hidden');
    altarFooter.classList.remove('is-hidden');

    // MODE 1: First-visit Opening Curtain (大荒启幕)
    if (state.altarMode === 'intro') {
      introVeil.classList.remove('is-hidden');
      altarFooter.classList.add('is-hidden');
      if (tarotStage) {
        tarotStage.setCardVisible(true);
        tarotStage.setCard(DATA.CARDS[0]);
        tarotStage.setFlipped(true);
        tarotStage.setSealState(true, DATA.RARITY_META.SP.leakColor);
      }
      if (talismanPad) talismanPad.setActive(false);
      return;
    }

    // MODE 1.5: Post-Claim Guided Continue Stage (卡片飞入图鉴后，星阁清空并引导继续画符)
    if (state.altarMode === 'ready') {
      readyGuide.classList.remove('is-hidden');
      altarFooter.classList.add('is-hidden');
      if (tarotStage) {
        tarotStage.setCardVisible(false);
        tarotStage.setSealState(true, state.poolMode === 'secret' ? DATA.RARITY_META.SP.leakColor : DATA.RARITY_META.SR.leakColor);
      }
      if (talismanPad) talismanPad.setActive(false);

      var ownNum = ownedCount();
      var rank = DATA.getCollectorRank(ownNum);
      var sum = lastClaimedSummary;
      if (sum && sum.card) {
        $('readyCheckPill').textContent = sum.isDestinyFirst
          ? '✦ 本命守护契约已缔结 ✦'
          : (sum.isNew ? '✦ 已稳妥录入山海图鉴 ✦' : '✦ 重复神兽已化作灵韵 ✦');
        $('readyTitle').textContent = sum.isNew
          ? ('「' + sum.card.name + '」已入藏')
          : ('已收取 +' + sum.gainedSpirit + ' 灵韵');
      } else {
        $('readyCheckPill').textContent = '✦ 星阁静候结缘 ✦';
        $('readyTitle').textContent = '再绘一道山海灵符';
      }

      if (ownNum >= DATA.CARDS.length) {
        $('readySub').textContent = '恭喜达成「山海博物大宗师」满图鉴！快去战报晒出你的廿兽全图鉴';
      } else {
        var toNextRank = Math.max(1, rank.nextAt - ownNum);
        var pityLeft = state.poolMode === 'secret' ? Math.max(1, 8 - state.pitySp) : Math.max(1, 6 - state.pityHigh);
        var pityLabel = state.poolMode === 'secret' ? 'SP 秘藏' : 'SSR/SP';
        $('readySub').textContent = '再收录 ' + toNextRank + ' 只升级品级 · 距保底 ' + pityLabel + ' 还差 ' + pityLeft + ' 抽';
      }

      $('readyProgressLabel').textContent = ownNum + ' / ' + DATA.CARDS.length;
      $('readyProgressFill').style.width = Math.max(6, Math.round((ownNum / DATA.CARDS.length) * 100)) + '%';
      $('btnReadyContinueDraw').textContent = state.tickets < 1
        ? '✦ 免费领灵签 · 继续画符 ✦'
        : (state.blessedNextSrPlus ? '✦ 继续画符（赐福必出 SR+）✦' : '✦ 继续画符唤灵 ✦');
      return;
    }

    // MODE 2: Onmyoji-style Golden Talisman Summon Room (星阁画符唤灵台)
    if (state.altarMode === 'summon') {
      talismanLayer.classList.remove('is-hidden');
      summonRow.classList.remove('is-hidden');
      var isFirstFree = state.totalDraws === 0;
      $('talismanTopTag').textContent = isFirstFree
        ? '星阁灵符 · 免费首唤（必出 SR+）'
        : (state.poolMode === 'secret' ? '天命秘境灵符 · SP 爆率 ×3' : '星阁灵符 · 消耗 1 灵签');
      $('talismanBackLabel').textContent = isFirstFree ? '直接启封' : '回展台';
      $('igniteBtnTitle').textContent = isFirstFree ? '燃符测本命' : '燃符唤灵';
      $('igniteBtnSub').textContent = '写字或画符后点此 · 单笔长划可自动燃符';

      chipEl.classList.add('is-hidden');
      destinyEl.classList.add('is-hidden');
      titleEl.textContent = isFirstFree ? '绘符唤醒你的本命神兽' : '星阁画符 · 诚心唤灵';
      subEl.textContent = state.blessedNextSrPlus
        ? '✦ 白泽赐福已加持：本符必唤 SR 以上高阶神兽！'
        : '指尖在符纸上随意挥毫，所绘灵纹将化作星火启封神兽';

      if (tarotStage) {
        tarotStage.setCardVisible(true);
        tarotStage.setFlipped(true);
        tarotStage.setSealState(true, state.poolMode === 'secret' ? DATA.RARITY_META.SP.leakColor : DATA.RARITY_META.SSR.leakColor);
      }
      if (talismanPad) talismanPad.setActive(true);
      return;
    }

    if (talismanPad) talismanPad.setActive(false);

    // MODE 3: Acquisition Claim Beat (抽卡结缘定格 · 收入山海图鉴)
    if (state.altarMode === 'claim' && pendingClaim) {
      var cCard = pendingClaim.res.card;
      var cMeta = DATA.RARITY_META[cCard.rarity];

      if (tarotStage) {
        tarotStage.setCardVisible(true);
        tarotStage.setCard(cCard);
        tarotStage.setFlipped(state.isShowingBack);
        tarotStage.setSealState(false, cMeta.leakColor);
      }

      claimBanner.classList.remove('is-hidden');
      if (pendingClaim.isDestinyFirst) {
        claimBanner.textContent = '✦ 本命守护神兽现世 · ' + pendingClaim.runeName + ' ✦';
      } else if (pendingClaim.showFakeBlue) {
        claimBanner.textContent = '✦ 金光逆转成功 · ' + pendingClaim.runeName + ' ✦';
      } else if (pendingClaim.res.isNew) {
        claimBanner.textContent = '✦ 新收录 · ' + pendingClaim.runeName + '显灵 ✦';
      } else {
        claimBanner.textContent = '✦ 灵兽重逢 · 化作 +' + pendingClaim.res.gainedSpirit + ' 灵韵 ✦';
      }

      chipEl.classList.remove('is-hidden');
      chipEl.textContent = cMeta.shortLabel;
      chipEl.style.background = cMeta.badgeBg;
      chipEl.style.color = cMeta.badgeText;
      titleEl.textContent = cCard.name;
      if (state.destinyCardId === cCard.id) destinyEl.classList.remove('is-hidden');
      else destinyEl.classList.add('is-hidden');

      subEl.textContent = cCard.blessing;

      claimRow.classList.remove('is-hidden');
      $('claimBtnTitle').textContent = pendingClaim.isDestinyFirst
        ? '✦ 缔结本命契约 · 收入图鉴 ✦'
        : (pendingClaim.res.isNew ? '✦ 收入山海图鉴 ✦' : '✦ 收取灵韵 (+' + pendingClaim.res.gainedSpirit + ') ✦');
      $('claimBtnSub').textContent = '晃动手机先细赏流光，点此收入囊中';
      return;
    }

    // MODE 4: Calm Showcase Hub (我的山海灵阁展台)
    hubRow.classList.remove('is-hidden');
    var card = currentDisplayCard() || DATA.CARDS[0];
    var meta = DATA.RARITY_META[card.rarity];
    var isOwned = state.owned[card.id] > 0;
    var isPreview = !!(state.previewCardId && !isOwned);

    if (tarotStage) {
      tarotStage.setCardVisible(true);
      tarotStage.setCard(card);
      tarotStage.setFlipped(state.isShowingBack);
      tarotStage.setSealState(false, meta.leakColor);
    }

    chipEl.classList.remove('is-hidden');
    chipEl.textContent = meta.shortLabel;
    chipEl.style.background = meta.badgeBg;
    chipEl.style.color = meta.badgeText;
    titleEl.textContent = card.name;

    if (state.destinyCardId && state.destinyCardId === card.id) {
      destinyEl.classList.remove('is-hidden');
    } else {
      destinyEl.classList.add('is-hidden');
    }

    if (isPreview) {
      subEl.textContent = '3D 暗室试赏中 · 晃动赏金属厚边与星象箔光';
    } else if (state.blessedNextSrPlus) {
      subEl.textContent = '✦ 白泽赐福生效：下一符必唤 SR 以上神兽';
    } else {
      subEl.textContent = card.epithet + ' · 轻触卡片翻转青铜星背';
    }

    if (state.tickets < 1) {
      $('enterSummonTitle').textContent = '免费领灵签';
      $('enterSummonSub').textContent = '签到 / 白泽答题立得';
    } else {
      $('enterSummonTitle').textContent = '前往星阁画符';
      $('enterSummonSub').textContent = state.blessedNextSrPlus ? '1 灵签 · 赐福必出 SR+' : '1 灵签 · 绘金符唤神兽';
    }
  }

  function renderHud() {
    // While awaiting claim on a new card, display pre-claim count so the comet visibly increments it!
    var realOwned = ownedCount();
    var shownOwned = (pendingClaim && pendingClaim.res.isNew) ? pendingClaim.preOwnedCount : realOwned;
    var rank = DATA.getCollectorRank(shownOwned);

    $('valTickets').textContent = String(state.tickets);
    $('brandRank').textContent = '· ' + rank.title;
    $('tabCodexLabel').textContent = '图鉴 ' + shownOwned + '/' + DATA.CARDS.length;

    var whisperText = $('whisperText');
    var whisperBtn = $('btnWhisperPool');
    if (state.poolMode === 'secret') {
      var spLeft = Math.max(1, 8 - state.pitySp);
      whisperText.textContent = '✦ 天命秘境 SP×3 生效中 · 距 SP 保底还差 ' + spLeft + ' 抽';
      whisperBtn.textContent = '回常驻池';
    } else {
      var hiLeft = Math.max(1, 6 - state.pityHigh);
      whisperText.textContent = state.totalDraws === 0
        ? '山海常驻池 · 首唤免费且必出 SR 以上神兽'
        : ('山海常驻池 · 距保底 SSR/SP 还差 ' + hiLeft + ' 抽');
      whisperBtn.textContent = state.isFollower ? '切天命秘境' : 'SP×3 秘境';
    }

    var followBtn = $('btnFollowUnlock');
    var realmDot = $('realmDockDot');
    if (state.isFollower) {
      followBtn.textContent = '已解锁天命秘境 · 立即前往画符';
      followBtn.classList.add('is-done');
      if (realmDot) realmDot.classList.add('is-hidden');
    } else {
      followBtn.textContent = '关注作者 · 立即解锁秘境（赠 5 签）';
      followBtn.classList.remove('is-done');
      if (realmDot) realmDot.classList.remove('is-hidden');
    }

    $('supplySpiritInfo').textContent = '当前灵签 ' + state.tickets + ' 枚 · 灵韵 ' + state.spirit;
    var signedToday = state.lastSignDate === todayKey();
    $('supplyDailyBadge').textContent = signedToday ? '今日已领' : '领取 +3';
    $('supplyDailySub').textContent = signedToday ? '今日祈福已完成，明日再来领取' : '每日首次签到立得 +3 灵签';
  }

  function renderCodex() {
    var owned = ownedCount();
    var total = DATA.CARDS.length;
    var unownedNum = Math.max(0, total - owned);
    $('codexProgressText').textContent = '已收录 ' + owned + '/' + total + ' · 灵韵 ' + state.spirit;
    if ($('filterAllBtn')) $('filterAllBtn').textContent = '全部 (' + total + ')';
    if ($('filterUnownedBtn')) $('filterUnownedBtn').textContent = '未收录 (' + unownedNum + ')';

    var grid = $('codexGrid');
    grid.innerHTML = '';

    for (var i = 0; i < total; i++) {
      var card = DATA.CARDS[i];
      var count = state.owned[card.id] || 0;
      var isOwned = count > 0;
      if (state.codexFilter === 'UNOWNED' && isOwned) continue;
      if (state.codexFilter !== 'ALL' && state.codexFilter !== 'UNOWNED' && card.rarity !== state.codexFilter) continue;

      var meta = DATA.RARITY_META[card.rarity];
      var cost = EXCHANGE_COST[card.rarity];

      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'codex-item ' + (isOwned ? 'is-owned' : 'is-locked');
      btn.setAttribute('data-card-id', card.id);

      var thumbWrap = document.createElement('div');
      thumbWrap.className = 'ratio-3x4';

      var img = document.createElement('img');
      img.className = 'card-art-img';
      img.src = card.img;
      img.alt = isOwned ? card.name : '未收录神兽';
      thumbWrap.appendChild(img);

      var rPill = document.createElement('span');
      rPill.className = 'codex-rarity-pill';
      rPill.textContent = card.rarity;
      rPill.style.background = meta.badgeBg;
      rPill.style.color = meta.badgeText;
      thumbWrap.appendChild(rPill);

      if (isOwned) {
        var cPill = document.createElement('span');
        cPill.className = 'codex-count-pill';
        cPill.textContent = (state.destinyCardId === card.id ? '本命 ' : '') + '×' + count;
        thumbWrap.appendChild(cPill);
      } else {
        var mask = document.createElement('div');
        mask.className = 'codex-lock-mask';
        var bdg = document.createElement('div');
        bdg.className = 'codex-lock-badge';
        bdg.textContent = state.spirit >= cost ? ('点此灵韵直兑 (' + cost + ')') : '3D 试赏 / 灵韵兑';
        var hint = document.createElement('div');
        hint.className = 'codex-lock-hint';
        hint.textContent = card.secretHint;
        mask.appendChild(bdg);
        mask.appendChild(hint);
        thumbWrap.appendChild(mask);
      }

      var foot = document.createElement('div');
      foot.className = 'codex-foot';
      var nameSpan = document.createElement('span');
      nameSpan.className = 'codex-name serif';
      nameSpan.textContent = isOwned ? card.name : ('？' + card.no + ' 神秘神兽');
      foot.appendChild(nameSpan);

      var subSpan = document.createElement('span');
      subSpan.className = 'codex-exchange-tag';
      subSpan.textContent = isOwned ? '置入展台' : (cost + '灵韵');
      foot.appendChild(subSpan);

      btn.appendChild(thumbWrap);
      btn.appendChild(foot);
      grid.appendChild(btn);
    }
  }

  async function renderPosterView() {
    var picker = $('posterCardPicker');
    var modeReportBtn = $('btnModeReport');
    var modeCardBtn = $('btnModeCard');

    if (state.posterMode === 'report') {
      modeReportBtn.classList.add('is-active');
      modeCardBtn.classList.remove('is-active');
      picker.classList.add('is-hidden');
    } else {
      modeCardBtn.classList.add('is-active');
      modeReportBtn.classList.remove('is-active');
      picker.classList.remove('is-hidden');
    }

    var ownedList = [];
    for (var i = 0; i < DATA.CARDS.length; i++) {
      if (state.owned[DATA.CARDS[i].id] > 0) ownedList.push(DATA.CARDS[i]);
    }
    var list = ownedList.length > 0 ? ownedList : [DATA.CARDS[0], DATA.CARDS[2]];

    if (!state.posterCardId || (ownedList.length > 0 && !state.owned[state.posterCardId])) {
      state.posterCardId = (state.activeCardId && state.owned[state.activeCardId]) ? state.activeCardId : list[0].id;
    }

    picker.innerHTML = '';
    for (var j = 0; j < list.length; j++) {
      var c = list[j];
      var chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'picker-chip' + (c.id === state.posterCardId ? ' is-active' : '');
      chip.setAttribute('data-poster-id', c.id);
      chip.textContent = c.rarity + ' · ' + c.name;
      picker.appendChild(chip);
    }

    var ownNum = ownedCount();
    var rank = DATA.getCollectorRank(ownNum);
    var luck = DATA.calcLuckProfile(state.owned, state.totalDraws, state.reversalCount);
    var focus = (state.destinyCardId && DATA.CARD_MAP[state.destinyCardId])
      ? DATA.CARD_MAP[state.destinyCardId]
      : (DATA.CARD_MAP[state.posterCardId] || list[0]);

    var statsObj = {
      ownedCount: ownNum,
      totalCount: DATA.CARDS.length,
      totalDraws: state.totalDraws,
      isFollower: state.isFollower,
      rankTitle: rank.title,
      destinyCardId: state.destinyCardId,
      luckGrade: luck.grade,
      luck: luck,
      reversalCount: state.reversalCount,
      quizCorrect: state.quizCorrect,
      ownedMap: state.owned
    };

    try {
      if (state.posterMode === 'report') {
        currentPosterDataUrl = await POSTER.renderBattleReportPoster(focus, statsObj);
      } else {
        var targetCard = DATA.CARD_MAP[state.posterCardId] || list[0];
        currentPosterDataUrl = await POSTER.renderCollectorPoster(targetCard, statsObj);
      }
      $('posterPreviewImg').src = currentPosterDataUrl;
    } catch (e) {
      showToast('海报绘制中，请稍候');
    }
  }

  /* ================= VIEW NAVIGATION ================= */
  function switchView(viewName) {
    // If leaving altar while in claim state, quietly finalize claim so UI stays clean
    if (viewName !== 'altar' && state.altarMode === 'claim') {
      pendingClaim = null;
      state.altarMode = 'hub';
    }
    state.currentView = viewName;
    var map = { altar: 'viewAltar', codex: 'viewCodex', realm: 'viewRealm', poster: 'viewPoster' };
    var tabMap = { altar: 'tabAltar', codex: 'tabCodex', realm: 'tabRealm', poster: 'tabPoster' };
    var keys = ['altar', 'codex', 'realm', 'poster'];

    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (k === viewName) {
        $(map[k]).classList.add('is-active');
        $(tabMap[k]).classList.add('is-active');
      } else {
        $(map[k]).classList.remove('is-active');
        $(tabMap[k]).classList.remove('is-active');
      }
    }

    if (tarotStage) {
      tarotStage.setPaused(viewName !== 'altar');
      if (viewName === 'altar') {
        global.setTimeout(function () { tarotStage.resize(); }, 20);
      }
    }
    if (viewName === 'altar') {
      syncStudioVisuals();
    } else if (viewName === 'codex') {
      renderCodex();
    } else if (viewName === 'poster') {
      renderPosterView();
    }
    renderHud();
  }

  function showCardInStudio(cardId) {
    if (!DATA.CARD_MAP[cardId]) return;
    pendingClaim = null;
    if (state.owned[cardId] > 0) {
      state.activeCardId = cardId;
      state.previewCardId = null;
      saveState();
    } else {
      state.previewCardId = cardId;
    }
    state.altarMode = 'hub';
    state.isShowingBack = false;
    switchView('altar');
  }

  /* ================= ONMYOJI TALISMAN SUMMON -> REVEAL -> CLAIM COMET ================= */
  function enterSummonRoom() {
    if (drawBusy) return;
    var isFirstFree = state.totalDraws === 0;
    if (!isFirstFree && state.tickets < 1) {
      renderHud();
      $('supplyModal').classList.add('is-open');
      BRIDGE.vibrate('light');
      return;
    }
    state.previewCardId = null;
    state.altarMode = 'summon';
    $('talismanWatermark').classList.remove('is-faded');
    syncStudioVisuals();
    renderHud();
    BRIDGE.vibrate('light');
  }

  function executeTalismanIgnite() {
    if (drawBusy || state.altarMode !== 'summon') return;
    var isFirstFree = state.totalDraws === 0;
    if (!isFirstFree && state.tickets < 1) {
      $('supplyModal').classList.add('is-open');
      return;
    }

    drawBusy = true;
    var preOwned = ownedCount();
    var runeName = talismanPad ? talismanPad.classifyRune() : '星宿直召符';

    if (!isFirstFree) state.tickets -= 1;
    var isDestinyFirst = !state.destinyCardId && state.totalDraws === 0;
    var res = rollSingleCard();
    var card = res.card;
    var showFakeBlue = !isDestinyFirst && (card.rarity === 'SP' || card.rarity === 'SSR') && Math.random() < 0.42;

    if (showFakeBlue) {
      state.reversalCount += 1;
    }
    state.activeCardId = card.id;
    state.posterCardId = card.id;
    if (!state.destinyCardId) state.destinyCardId = card.id;
    saveState();

    pendingClaim = {
      res: res,
      isDestinyFirst: isDestinyFirst,
      runeName: runeName,
      showFakeBlue: showFakeBlue,
      preOwnedCount: preOwned
    };

    // Preload card texture on WebGL stage while talisman converges!
    if (tarotStage) {
      tarotStage.setCard(card);
      tarotStage.setSealState(true, showFakeBlue ? DATA.RARITY_META.R.leakColor : DATA.RARITY_META[card.rarity].leakColor);
    }
    BRIDGE.vibrate('medium');

    function revealAfterConvergence() {
      $('talismanLayer').classList.add('is-hidden');
      if (talismanPad) talismanPad.setActive(false);

      function enterClaimView() {
        state.altarMode = 'claim';
        state.isShowingBack = false;
        syncStudioVisuals();
        renderHud();
        BRIDGE.vibrate(DATA.RARITY_META[card.rarity].vibrate);
        drawBusy = false;
      }

      if (showFakeBlue) {
        if (tarotStage) {
          tarotStage.setSealState(true, DATA.RARITY_META.SP.leakColor);
          tarotStage.triggerSealShatter(true, card.rarity);
        }
        var revEl = $('reversalOverlay');
        $('reversalSubText').textContent = runeName + '破蓝 · ' + card.rarity + ' ' + card.name + ' 降临！';
        revEl.classList.add('is-show');
        BRIDGE.vibrate('heavy');
        global.setTimeout(function () {
          revEl.classList.remove('is-show');
          enterClaimView();
        }, 760);
      } else {
        if (tarotStage) {
          tarotStage.triggerSealShatter(false, card.rarity);
        }
        global.setTimeout(enterClaimView, 320);
      }
    }

    if (talismanPad) {
      talismanPad.ignite(revealAfterConvergence);
    } else {
      revealAfterConvergence();
    }
  }

  function claimCurrentCard(goPosterAfter) {
    if (!pendingClaim || drawBusy) {
      state.altarMode = 'ready';
      syncStudioVisuals();
      renderHud();
      return;
    }
    drawBusy = true;
    var claimInfo = pendingClaim;
    var card = claimInfo.res.card;
    var meta = DATA.RARITY_META[card.rarity];
    var fromRect = tarotStage ? tarotStage.getCardScreenRect() : { cx: 185, cy: 260, w: 220, h: 293 };
    var codexRect = $('tabCodex').getBoundingClientRect();
    var toX = codexRect.left + codexRect.width * 0.5;
    var toY = codexRect.top + codexRect.height * 0.45;

    lastClaimedSummary = {
      card: card,
      isNew: claimInfo.res.isNew,
      gainedSpirit: claimInfo.res.gainedSpirit,
      isDestinyFirst: claimInfo.isDestinyFirst
    };
    pendingClaim = null;

    // Immediately lift card OFF the 3D WebGL stage so the WHOLE card physically flies into Codex!
    if (tarotStage) {
      tarotStage.setCardVisible(false);
    }
    $('claimBanner').classList.add('is-hidden');
    $('altarFooter').classList.add('is-hidden');
    BRIDGE.vibrate('light');

    TALISMAN.launchWholeCardFly($('cometCanvas'), card.img, meta.color, fromRect, toX, toY, function () {
      var codexTab = $('tabCodex');
      codexTab.classList.remove('is-receiving');
      void codexTab.offsetWidth;
      codexTab.classList.add('is-receiving');
      renderHud();
      BRIDGE.vibrate('medium');

      drawBusy = false;

      if (goPosterAfter) {
        state.altarMode = 'hub';
        state.posterMode = 'card';
        state.posterCardId = card.id;
        global.setTimeout(function () { switchView('poster'); }, 180);
      } else {
        state.altarMode = 'ready';
        syncStudioVisuals();
        global.setTimeout(checkSuddenEncounter, 620);
      }
    });
  }

  function performThreeDraw() {
    if (drawBusy) return;
    if (state.tickets < 3) {
      renderHud();
      $('supplyModal').classList.add('is-open');
      showToast('三连需 3 枚灵签，先在这里免费领签吧');
      return;
    }
    drawBusy = true;
    state.previewCardId = null;
    state.tickets -= 3;
    var results = [rollSingleCard(), rollSingleCard(), rollSingleCard()];

    var rankOrder = { SP: 4, SSR: 3, SR: 2, R: 1 };
    var best = results[0];
    for (var i = 1; i < results.length; i++) {
      if (rankOrder[results[i].card.rarity] > rankOrder[best.card.rarity]) best = results[i];
    }
    state.activeCardId = best.card.id;
    if (!state.destinyCardId) state.destinyCardId = best.card.id;
    state.altarMode = 'hub';
    state.isShowingBack = false;
    state.posterCardId = best.card.id;
    saveState();

    syncStudioVisuals();
    renderHud();
    if (tarotStage) {
      tarotStage.triggerSealShatter(best.card.rarity === 'SP', best.card.rarity);
    }

    var grid = $('multiGrid');
    grid.innerHTML = '';
    for (var j = 0; j < results.length; j++) {
      var item = results[j];
      var c = item.card;
      var meta = DATA.RARITY_META[c.rarity];

      var slot = document.createElement('button');
      slot.type = 'button';
      slot.setAttribute('data-studio-id', c.id);

      var ratio = document.createElement('div');
      ratio.className = 'ratio-3x4';
      ratio.style.borderRadius = '10px';
      ratio.style.border = '1.5px solid ' + meta.color;

      var im = document.createElement('img');
      im.className = 'card-art-img';
      im.src = c.img;
      im.alt = c.name;
      ratio.appendChild(im);

      var badge = document.createElement('span');
      badge.className = 'codex-rarity-pill';
      badge.textContent = c.rarity;
      badge.style.background = meta.badgeBg;
      badge.style.color = meta.badgeText;
      ratio.appendChild(badge);

      var nm = document.createElement('div');
      nm.className = 'multi-card-name serif';
      nm.textContent = c.name;

      var tg = document.createElement('div');
      tg.className = 'multi-card-tag';
      tg.textContent = item.isNew ? '✦ 新收录' : ('+' + item.gainedSpirit + '灵韵');

      slot.appendChild(ratio);
      slot.appendChild(nm);
      slot.appendChild(tg);
      grid.appendChild(slot);
    }

    $('multiModal').classList.add('is-open');
    BRIDGE.vibrate(DATA.RARITY_META[best.card.rarity].vibrate);
    drawBusy = false;
  }

  /* ================= LORE DRAWER & SUDDEN ENCOUNTERS ================= */
  function openLoreModal() {
    var card = currentDisplayCard();
    if (!card) {
      showToast('先画符唤出首张神兽卡吧');
      return;
    }
    var isOwned = state.owned[card.id] > 0;
    var cost = EXCHANGE_COST[card.rarity];

    $('loreModalTitle').textContent = card.name + ' · ' + card.chapter;
    var box = $('loreModalBody');
    box.innerHTML = '';

    var loc = document.createElement('div');
    loc.style.color = '#66d4bc';
    loc.style.fontWeight = '700';
    loc.textContent = '出处方位：' + card.location + '  ·  ' + DATA.RARITY_META[card.rarity].shortLabel;

    var q = document.createElement('div');
    q.className = 'lore-quote-line serif';
    q.textContent = '「' + card.quote + '」';

    var d = document.createElement('div');
    d.textContent = card.lore;

    var b = document.createElement('div');
    b.className = 'lore-blessing-line';
    b.textContent = '吉签 · ' + card.blessing;

    box.appendChild(loc);
    box.appendChild(q);
    box.appendChild(d);
    box.appendChild(b);

    $('btnLoreFlipBack').textContent = state.isShowingBack ? '翻回正面立绘' : '翻看青铜卡背';
    var primBtn = $('btnLorePrimary');
    if (isOwned) primBtn.textContent = '生成此卡海报';
    else if (state.spirit >= cost) primBtn.textContent = '消耗 ' + cost + ' 灵韵直兑';
    else primBtn.textContent = '还差 ' + (cost - state.spirit) + ' 灵韵兑换';

    $('loreModal').classList.add('is-open');
    BRIDGE.vibrate('light');
  }

  function anyModalOpen() {
    return $('supplyModal').classList.contains('is-open') ||
      $('loreModal').classList.contains('is-open') ||
      $('multiModal').classList.contains('is-open') ||
      $('quizModal').classList.contains('is-open') ||
      $('mercyModal').classList.contains('is-open');
  }

  function checkSuddenEncounter() {
    if (anyModalOpen() || (state.altarMode !== 'hub' && state.altarMode !== 'ready') || state.currentView !== 'altar') return;
    if (state.unluckyStreak >= 2) {
      state.unluckyStreak = 0;
      saveState();
      var lines = [
        '青丘九尾狐看你连遇低阶/重卡，于心不忍，连夜凑了 2 枚灵签并施下「下一符必出 SR+」祥瑞咒！',
        '白泽掐指一算你今日手气微非，特赐 2 枚救济灵签，保你下一道金符必唤高阶灵兽！'
      ];
      $('mercyDesc').textContent = lines[state.totalDraws % lines.length];
      $('mercyModal').classList.add('is-open');
      BRIDGE.vibrate('medium');
      return;
    }
    if (state.totalDraws >= 3 && state.totalDraws % 3 === 0) {
      openQuizModal();
    }
  }

  function openQuizModal() {
    var qIdx = state.quizIndex % DATA.QUIZ_BANK.length;
    activeQuizObj = DATA.QUIZ_BANK[qIdx];
    quizAnswered = false;

    var tk = todayKey();
    if (state.quizTodayDate !== tk) {
      state.quizTodayDate = tk;
      state.quizTodayRewards = 0;
    }
    $('quizTitle').textContent = state.quizTodayRewards < 3
      ? '答对立赠 +2 灵签 & 下符 SR+ 赐福'
      : '趣味考校 · 答对赠 +18 灵韵';
    $('quizQuestion').textContent = activeQuizObj.q;

    var optWrap = $('quizOptions');
    optWrap.innerHTML = '';
    var letters = ['A. ', 'B. ', 'C. '];
    for (var i = 0; i < activeQuizObj.options.length; i++) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'quiz-opt-btn';
      b.setAttribute('data-opt-idx', String(i));
      b.textContent = letters[i] + activeQuizObj.options[i];
      optWrap.appendChild(b);
    }

    $('quizNote').textContent = '';
    $('quizNote').classList.add('is-hidden');
    $('btnQuizDone').classList.add('is-hidden');
    $('quizModal').classList.add('is-open');
    BRIDGE.vibrate('light');
  }

  function handleQuizAnswer(idx) {
    if (quizAnswered || !activeQuizObj) return;
    quizAnswered = true;
    state.quizIndex += 1;

    var btns = $('quizOptions').querySelectorAll('.quiz-opt-btn');
    for (var i = 0; i < btns.length; i++) {
      if (i === activeQuizObj.answer) btns[i].classList.add('is-correct');
      else if (i === idx) btns[i].classList.add('is-wrong');
    }

    var isRight = idx === activeQuizObj.answer;
    var noteEl = $('quizNote');
    if (isRight) {
      state.quizCorrect += 1;
      var tk = todayKey();
      if (state.quizTodayDate !== tk) {
        state.quizTodayDate = tk;
        state.quizTodayRewards = 0;
      }
      if (state.quizTodayRewards < 3) {
        state.quizTodayRewards += 1;
        state.tickets += 2;
        state.blessedNextSrPlus = true;
        noteEl.textContent = '✦ 答对啦！获赠 +2 灵签 &「下符必出 SR+」赐福。典籍小识：' + activeQuizObj.note;
      } else {
        state.spirit += 18;
        noteEl.textContent = '✦ 博闻强识！今日赠签已满，特赠 +18 灵韵。典籍小识：' + activeQuizObj.note;
      }
      BRIDGE.vibrate('medium');
    } else {
      state.spirit += 8;
      noteEl.textContent = '差一点点！白泽赠你 +8 灵韵涨姿势。典籍小识：' + activeQuizObj.note;
      BRIDGE.vibrate('light');
    }

    saveState();
    renderHud();
    syncStudioVisuals();
    noteEl.classList.remove('is-hidden');
    $('btnQuizDone').classList.remove('is-hidden');
  }

  /* ================= GYROSCOPE & FOLLOW ================= */
  async function enableGyro(silent) {
    var btn = $('btnGyroToggle');
    var label = $('gyroLabel');
    var res = await BRIDGE.startGyro(function (frame) {
      if (tarotStage) tarotStage.feedGyro(frame);
    });
    if (res.ok) {
      if (tarotStage) tarotStage.setGyroEnabled(true);
      btn.classList.add('is-active');
      label.textContent = '体感开';
      if (!silent) showToast('陀螺仪已开启，轻晃手机赏 3D 金属卡边与星象箔光');
    } else {
      if (tarotStage) tarotStage.setGyroEnabled(false);
      btn.classList.remove('is-active');
      label.textContent = '滑屏光';
      if (!silent) showToast('当前支持指尖划屏赏 3D 金属流光，真机小红书支持陀螺仪');
    }
  }

  async function toggleGyro() {
    BRIDGE.vibrate('light');
    if (BRIDGE.isGyroActive()) {
      await BRIDGE.stopGyro();
      if (tarotStage) tarotStage.setGyroEnabled(false);
      $('btnGyroToggle').classList.remove('is-active');
      $('gyroLabel').textContent = '体感关';
      showToast('已切换为指尖滑屏赏光');
    } else {
      await enableGyro(false);
    }
  }

  function grantFollowerRewards(showMsg) {
    state.isFollower = true;
    state.poolMode = 'secret';
    if (!state.followBonusClaimed) {
      state.followBonusClaimed = true;
      state.tickets += 5;
      if (showMsg) showToast('已解锁「天命秘境」SP×3，并获赠 5 枚灵签！');
    } else if (showMsg) {
      showToast('已切换至「天命秘境」SP 爆率 ×3 卡池！');
    }
    saveState();
    renderHud();
    syncStudioVisuals();
  }

  async function handleFollowUnlock() {
    if (state.isFollower) {
      state.poolMode = 'secret';
      saveState();
      renderHud();
      switchView('altar');
      enterSummonRoom();
      return;
    }
    if (followBusy) return;
    followBusy = true;
    BRIDGE.vibrate('medium');

    var res = await BRIDGE.triggerFollowAuthor();
    followBusy = false;

    if (!res.supported) {
      grantFollowerRewards(false);
      showToast('演示环境已临时开放「天命秘境」，真机点击将唤起关注作者');
      switchView('altar');
      return;
    }

    if (res.status === 1 || res.status === 2) {
      grantFollowerRewards(true);
      switchView('altar');
    } else if (res.reason === 'cancelled') {
      showToast('未完成关注，可随时在「秘境」再次解锁');
    } else if (res.reason === 'rate_limit') {
      showToast('今日关注弹窗次数已达上限，可先在常驻池画符');
    } else {
      showToast('关注状态确认失败，请稍后重试');
    }
  }

  /* ================= EVENT BINDING ================= */
  function handleStudioTap() {
    if (state.altarMode === 'intro' || state.altarMode === 'summon' || state.altarMode === 'ready') return;
    state.isShowingBack = !state.isShowingBack;
    syncStudioVisuals();
    BRIDGE.vibrate('light');
  }

  function bindEvents() {
    var tabs = document.querySelectorAll('.dock-tab');
    for (var i = 0; i < tabs.length; i++) {
      tabs[i].addEventListener('click', function () {
        var v = this.getAttribute('data-view');
        if (v) {
          BRIDGE.vibrate('light');
          switchView(v);
        }
      });
    }

    $('btnGyroToggle').addEventListener('click', toggleGyro);
    $('btnTicketSupply').addEventListener('click', function () {
      renderHud();
      $('supplyModal').classList.add('is-open');
      BRIDGE.vibrate('light');
    });

    // Intro Opening Veil -> Enter Summon Room
    $('btnIntroEnter').addEventListener('click', function () {
      enterSummonRoom();
    });

    // Post-Claim Guided Continue Stage Buttons
    $('btnReadyContinueDraw').addEventListener('click', function () {
      enterSummonRoom();
    });
    $('btnReadyGoCodex').addEventListener('click', function () {
      BRIDGE.vibrate('light');
      switchView('codex');
    });
    $('btnReadyThree').addEventListener('click', function () {
      performThreeDraw();
    });

    // 3D Studio Viewport Touch & Mouse (active ONLY in hub & claim states)
    var vp = $('studioViewport');
    function isCardInteractiveMode() {
      return state.altarMode === 'hub' || state.altarMode === 'claim';
    }
    function updatePointerFromClient(cx, cy) {
      if (!tarotStage || !isCardInteractiveMode()) return;
      var rect = vp.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      var nx = ((cx - rect.left) / rect.width) * 2 - 1;
      var ny = ((cy - rect.top) / rect.height) * 2 - 1;
      tarotStage.setPointer(true, nx, ny);
    }

    vp.addEventListener('touchstart', function (e) {
      if (!isCardInteractiveMode()) return;
      if (!e.touches || !e.touches.length) return;
      var t = e.touches[0];
      touchStart = { x: t.clientX, y: t.clientY, t: Date.now() };
      updatePointerFromClient(t.clientX, t.clientY);
    }, { passive: true });

    vp.addEventListener('touchmove', function (e) {
      if (!isCardInteractiveMode()) return;
      if (!e.touches || !e.touches.length) return;
      var t = e.touches[0];
      updatePointerFromClient(t.clientX, t.clientY);
      if (e.cancelable) e.preventDefault();
    }, { passive: false });

    vp.addEventListener('touchend', function (e) {
      if (tarotStage) tarotStage.setPointer(false, 0, 0);
      if (!isCardInteractiveMode()) return;
      if (!touchStart || !e.changedTouches || !e.changedTouches.length) return;
      var t = e.changedTouches[0];
      var dx = Math.abs(t.clientX - touchStart.x);
      var dy = Math.abs(t.clientY - touchStart.y);
      var dt = Date.now() - touchStart.t;
      touchStart = null;
      if (dx < 14 && dy < 14 && dt < 360) {
        lastTouchTapAt = Date.now();
        handleStudioTap();
      }
    }, { passive: true });

    vp.addEventListener('touchcancel', function () {
      touchStart = null;
      if (tarotStage) tarotStage.setPointer(false, 0, 0);
    }, { passive: true });

    vp.addEventListener('mousemove', function (e) {
      updatePointerFromClient(e.clientX, e.clientY);
    });
    vp.addEventListener('mouseleave', function () {
      if (tarotStage) tarotStage.setPointer(false, 0, 0);
    });
    vp.addEventListener('click', function () {
      if (Date.now() - lastTouchTapAt < 450) return;
      handleStudioTap();
    });

    // Mode A (Hub) Buttons
    $('btnEnterSummon').addEventListener('click', enterSummonRoom);
    $('btnDrawThree').addEventListener('click', performThreeDraw);
    $('btnLoreInspect').addEventListener('click', openLoreModal);

    // Mode B (Talisman Summon) Buttons
    $('btnTalismanClear').addEventListener('click', function () {
      if (talismanPad) talismanPad.reset();
      $('talismanWatermark').classList.remove('is-faded');
      BRIDGE.vibrate('light');
    });
    $('btnTalismanIgnite').addEventListener('click', function () {
      executeTalismanIgnite();
    });
    $('btnTalismanBack').addEventListener('click', function () {
      if (state.totalDraws === 0) {
        // First draw quick-skip directly ignites!
        executeTalismanIgnite();
        return;
      }
      state.altarMode = 'hub';
      syncStudioVisuals();
      renderHud();
    });

    // Mode C (Claim Beat) Buttons
    $('btnClaimCard').addEventListener('click', function () {
      claimCurrentCard(false);
    });
    $('btnClaimShare').addEventListener('click', function () {
      claimCurrentCard(true);
    });

    $('btnWhisperPool').addEventListener('click', function () {
      if (state.poolMode === 'secret') {
        state.poolMode = 'standard';
        saveState();
        renderHud();
        syncStudioVisuals();
        showToast('已切换回山海常驻池');
      } else if (state.isFollower) {
        state.poolMode = 'secret';
        saveState();
        renderHud();
        syncStudioVisuals();
        showToast('已开启天命秘境 · SP 爆率 ×3');
      } else {
        switchView('realm');
      }
    });

    // Supply Drawer
    $('btnCloseSupply').addEventListener('click', function () {
      $('supplyModal').classList.remove('is-open');
    });
    $('supplyModal').addEventListener('click', function (e) {
      if (e.target === this) this.classList.remove('is-open');
    });
    $('btnSupplyDaily').addEventListener('click', function () {
      var tk = todayKey();
      if (state.lastSignDate === tk) {
        showToast('今日已完成每日祈福，明日再来领取 +3 灵签');
        return;
      }
      state.lastSignDate = tk;
      state.tickets += 3;
      saveState();
      renderHud();
      syncStudioVisuals();
      BRIDGE.vibrate('medium');
      showToast('每日祈福成功！获赠 +3 灵签');
    });
    $('btnSupplyQuiz').addEventListener('click', function () {
      $('supplyModal').classList.remove('is-open');
      openQuizModal();
    });
    $('btnSupplyRefill').addEventListener('click', function () {
      if (state.tickets >= 15) {
        showToast('当前灵签充裕（' + state.tickets + ' 枚），快去星阁画符吧！');
        return;
      }
      state.tickets += 3;
      saveState();
      renderHud();
      syncStudioVisuals();
      BRIDGE.vibrate('light');
      showToast('观星聚灵成功！免费补充 +3 灵签');
    });

    // Lore Modal
    $('btnCloseLore').addEventListener('click', function () {
      $('loreModal').classList.remove('is-open');
    });
    $('loreModal').addEventListener('click', function (e) {
      if (e.target === this) this.classList.remove('is-open');
    });
    $('btnLoreFlipBack').addEventListener('click', function () {
      $('loreModal').classList.remove('is-open');
      state.isShowingBack = !state.isShowingBack;
      syncStudioVisuals();
      BRIDGE.vibrate('light');
    });
    $('btnLorePrimary').addEventListener('click', function () {
      var card = currentDisplayCard();
      if (!card) return;
      var isOwned = state.owned[card.id] > 0;
      if (isOwned) {
        state.posterMode = 'card';
        state.posterCardId = card.id;
        $('loreModal').classList.remove('is-open');
        switchView('poster');
        return;
      }
      var cost = EXCHANGE_COST[card.rarity];
      if (state.spirit >= cost) {
        state.spirit -= cost;
        state.owned[card.id] = 1;
        state.activeCardId = card.id;
        state.previewCardId = null;
        if (!state.destinyCardId) state.destinyCardId = card.id;
        state.altarMode = 'hub';
        state.isShowingBack = false;
        saveState();
        renderHud();
        syncStudioVisuals();
        $('loreModal').classList.remove('is-open');
        if (tarotStage) tarotStage.triggerSealShatter(card.rarity === 'SP', card.rarity);
        BRIDGE.vibrate('heavy');
        showToast('灵韵直兑成功！已收录 ' + card.rarity + ' · ' + card.name);
      } else {
        showToast('灵韵不足，抽到重复神兽即可自动积攒灵韵');
      }
    });

    // Codex
    $('codexFilters').addEventListener('click', function (e) {
      var target = e.target;
      while (target && target !== this && !target.getAttribute('data-filter')) target = target.parentNode;
      if (!target || !target.getAttribute('data-filter')) return;
      state.codexFilter = target.getAttribute('data-filter');
      var chips = this.querySelectorAll('.filter-chip');
      for (var k = 0; k < chips.length; k++) {
        if (chips[k] === target) chips[k].classList.add('is-active');
        else chips[k].classList.remove('is-active');
      }
      renderCodex();
    });
    $('codexGrid').addEventListener('click', function (e) {
      var target = e.target;
      while (target && target !== this && !target.getAttribute('data-card-id')) target = target.parentNode;
      if (!target) return;
      var cid = target.getAttribute('data-card-id');
      if (cid) {
        showCardInStudio(cid);
        if (!state.owned[cid]) {
          showToast('已进入 3D 暗室试赏，点右下「考据」可用灵韵直兑');
        }
      }
    });

    // Realm
    $('btnPreviewZhulong').addEventListener('click', function () {
      showCardInStudio('sp_zhulong');
      showToast('正在 3D 暗室实景试赏 SP · 烛龙');
    });
    $('btnPreviewJiuselu').addEventListener('click', function () {
      showCardInStudio('sp_jiuselu');
      showToast('正在 3D 暗室实景试赏 SP · 九色鹿');
    });
    if ($('btnPreviewBaihu')) {
      $('btnPreviewBaihu').addEventListener('click', function () {
        showCardInStudio('sp_baihu');
        showToast('正在 3D 暗室实景试赏 SP · 监兵白虎');
      });
    }
    if ($('btnPreviewXuanwu')) {
      $('btnPreviewXuanwu').addEventListener('click', function () {
        showCardInStudio('sp_xuanwu');
        showToast('正在 3D 暗室实景试赏 SP · 执明玄武');
      });
    }
    $('btnFollowUnlock').addEventListener('click', handleFollowUnlock);
    $('btnSwitchPoolInRealm').addEventListener('click', function () {
      switchView('altar');
    });
    $('btnRewardAuthor').addEventListener('click', async function () {
      BRIDGE.vibrate('light');
      var res = await BRIDGE.triggerRewardAuthor();
      showToast(res.ok ? '感谢随喜支持！画师继续创作下一弹国风卡池' : '当前环境暂未开启赞赏面板，感谢心意！');
    });

    // Multi-Draw Modal -> whole best card flies into Codex & transitions to ready continue guide!
    function closeMultiWithComet() {
      $('multiModal').classList.remove('is-open');
      var bestCard = (state.activeCardId && DATA.CARD_MAP[state.activeCardId]) ? DATA.CARD_MAP[state.activeCardId] : DATA.CARDS[0];
      var meta = DATA.RARITY_META[bestCard.rarity];
      var fromRect = tarotStage ? tarotStage.getCardScreenRect() : { cx: 185, cy: 260, w: 220, h: 293 };
      var codexRect = $('tabCodex').getBoundingClientRect();
      lastClaimedSummary = {
        card: bestCard,
        isNew: true,
        gainedSpirit: 0,
        isDestinyFirst: false
      };
      if (tarotStage) tarotStage.setCardVisible(false);
      $('altarFooter').classList.add('is-hidden');
      TALISMAN.launchWholeCardFly(
        $('cometCanvas'),
        bestCard.img,
        meta.color,
        fromRect,
        codexRect.left + codexRect.width * 0.5,
        codexRect.top + codexRect.height * 0.45,
        function () {
          var ct = $('tabCodex');
          ct.classList.remove('is-receiving');
          void ct.offsetWidth;
          ct.classList.add('is-receiving');
          state.altarMode = 'ready';
          syncStudioVisuals();
          renderHud();
          BRIDGE.vibrate('medium');
        }
      );
    }
    $('btnCloseMulti').addEventListener('click', closeMultiWithComet);
    $('btnMultiConfirm').addEventListener('click', closeMultiWithComet);
    $('multiModal').addEventListener('click', function (e) {
      if (e.target === this) closeMultiWithComet();
    });
    $('multiGrid').addEventListener('click', function (e) {
      var target = e.target;
      while (target && target !== this && !target.getAttribute('data-studio-id')) target = target.parentNode;
      if (!target) return;
      var cid = target.getAttribute('data-studio-id');
      if (cid) {
        $('multiModal').classList.remove('is-open');
        showCardInStudio(cid);
      }
    });

    // Quiz Modal
    $('btnCloseQuiz').addEventListener('click', function () { $('quizModal').classList.remove('is-open'); });
    $('btnQuizDone').addEventListener('click', function () { $('quizModal').classList.remove('is-open'); });
    $('quizModal').addEventListener('click', function (e) { if (e.target === this) this.classList.remove('is-open'); });
    $('quizOptions').addEventListener('click', function (e) {
      var target = e.target;
      while (target && target !== this && !target.getAttribute('data-opt-idx')) target = target.parentNode;
      if (!target) return;
      var idx = parseInt(target.getAttribute('data-opt-idx'), 10);
      if (!isNaN(idx)) handleQuizAnswer(idx);
    });

    // Mercy Modal
    function claimMercy() {
      state.tickets += 2;
      state.blessedNextSrPlus = true;
      saveState();
      renderHud();
      syncStudioVisuals();
      $('mercyModal').classList.remove('is-open');
      BRIDGE.vibrate('medium');
      showToast('已收下 +2 救济灵签，下一道金符必唤 SR+！');
    }
    $('btnCloseMercy').addEventListener('click', claimMercy);
    $('btnMercyClaim').addEventListener('click', claimMercy);

    // Poster Mode & Export Actions
    $('btnModeReport').addEventListener('click', function () { state.posterMode = 'report'; renderPosterView(); });
    $('btnModeCard').addEventListener('click', function () { state.posterMode = 'card'; renderPosterView(); });
    $('posterCardPicker').addEventListener('click', function (e) {
      var target = e.target;
      while (target && target !== this && !target.getAttribute('data-poster-id')) target = target.parentNode;
      if (!target) return;
      var pid = target.getAttribute('data-poster-id');
      if (pid) { state.posterCardId = pid; renderPosterView(); }
    });
    $('btnSavePoster').addEventListener('click', async function () {
      if (!currentPosterDataUrl) { showToast('海报绘制中，请稍候'); return; }
      BRIDGE.vibrate('light');
      var res = await BRIDGE.savePosterToAlbum(currentPosterDataUrl);
      showToast(res.ok ? '高清海报已保存到系统相册！' : '请长按上方海报保存，真机小红书支持一键存相册');
    });
    $('btnCommentPK').addEventListener('click', async function () {
      if (!currentPosterDataUrl) { showToast('海报绘制中，请稍候'); return; }
      BRIDGE.vibrate('medium');
      var ownNum = ownedCount();
      var luck = DATA.calcLuckProfile(state.owned, state.totalDraws, state.reversalCount);
      var dCard = (state.destinyCardId && DATA.CARD_MAP[state.destinyCardId]) ? DATA.CARD_MAP[state.destinyCardId] : DATA.CARDS[0];
      var content = '我画了一道灵符唤出本命山海神兽【' + dCard.rarity + ' · ' + dCard.name + '】！欧气评级 ' + luck.grade +
        '（图鉴 ' + ownNum + '/' + DATA.CARDS.length + '，超越 ' + luck.beatPct + '% 藏家），评论区晒你的神兽来 PK！';
      var res = await BRIDGE.postCommentPK(currentPosterDataUrl, content, { page: state.posterMode, owned: ownNum });
      if (res.ok) {
        showToast('已携带战报海报跳转评论区！');
      } else {
        var nf = await BRIDGE.publishNote(currentPosterDataUrl, '画符唤出了我的本命山海神兽！', content);
        showToast(nf.ok ? '已拉起小红书笔记发布页晒图！' : '真机小红书内可一键带战报直发评论区 PK');
      }
    });
    $('btnPostNote').addEventListener('click', async function () {
      if (!currentPosterDataUrl) { showToast('海报绘制中，请稍候'); return; }
      var card = DATA.CARD_MAP[state.posterCardId] || DATA.CARDS[0];
      var luck = DATA.calcLuckProfile(state.owned, state.totalDraws, state.reversalCount);
      BRIDGE.vibrate('medium');
      var title = state.posterMode === 'report'
        ? ('画符测出本命山海神兽！欧气评级' + luck.grade)
        : ('画符唤出山海经' + card.rarity + '神兽「' + card.name + '」！');
      var content = '在「山海鎏金录」画了一道鎏金灵符，竟然直接唤出 3D 金属厚边全息神兽！\n' +
        luck.hook + '\n#山海经 #国风美学 #测测你的本命神兽 #传统知识';
      var res = await BRIDGE.publishNote(currentPosterDataUrl, title, content);
      showToast(res.ok ? '已唤起小红书笔记发布页！' : '真机小红书内可一键带图发笔记晒卡');
    });
    $('btnSharePoster').addEventListener('click', async function () {
      if (!currentPosterDataUrl) { showToast('海报绘制中，请稍候'); return; }
      BRIDGE.vibrate('light');
      var res = await BRIDGE.sharePoster(currentPosterDataUrl);
      showToast(res.ok ? '已拉起小红书分享面板！' : '真机小红书全屏内可一键分享战报给好友');
    });

    document.addEventListener('visibilitychange', function () {
      if (document.hidden && BRIDGE.isGyroActive()) BRIDGE.stopGyro();
    });
  }

  /* ================= BOOTSTRAP ================= */
  async function boot() {
    await BRIDGE.initWindowLayout();

    tarotStage = TAROT.createStage({
      container: $('studioViewport'),
      bgCanvas: $('studioBgCanvas'),
      glCanvas: $('cardWebGLCanvas'),
      fgCanvas: $('studioFgCanvas'),
      fallbackEl: $('webglFallback')
    });

    talismanPad = TALISMAN.createPad({
      canvas: $('talismanCanvas'),
      onStrokeUpdate: function (info) {
        if (info.count > 0) {
          $('talismanWatermark').classList.add('is-faded');
        }
      },
      onAutoIgnite: function () {
        if (state.altarMode === 'summon' && !drawBusy) {
          executeTalismanIgnite();
        }
      }
    });

    var saved = await BRIDGE.loadSave();
    var followInfo = await BRIDGE.queryFollowStatus();
    if (followInfo.supported && (followInfo.status === 1 || followInfo.status === 2)) {
      state.isFollower = true;
    }
    applyLoadedSave(saved);

    if (BRIDGE.canRewardAuthor()) {
      $('rewardCard').classList.remove('is-hidden');
    }

    bindEvents();
    syncStudioVisuals();
    renderHud();

    if (BRIDGE.hasGyroscope()) {
      enableGyro(true);
    } else {
      $('gyroLabel').textContent = '滑屏光';
    }

    // Standard automated playtest state hook (xhs-h5-gamedev)
    window.__gameState = function () {
      return {
        phase: state.altarMode,
        view: state.activeView,
        totalCards: DATA.CARDS.length,
        ownedCount: ownedCount(),
        tickets: state.tickets,
        spirit: state.spirit,
        activeCardId: state.activeCardId
      };
    };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(window);
