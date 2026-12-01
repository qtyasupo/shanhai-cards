(function (global) {
  'use strict';

  var STORAGE_KEY = 'shanhai_liujin_save_v2';
  var LEGACY_STORAGE_KEY = 'shanhai_liujin_save_v1';
  var gyroActive = false;
  var gyroBusy = false;
  var gyroListener = null;
  var cachedBuildVersion = 0;

  function getMiniTool() {
    if (global.xhs && global.xhs.miniTool) {
      return global.xhs.miniTool;
    }
    return null;
  }

  function hasMethod(name) {
    var mt = getMiniTool();
    return !!(mt && typeof mt[name] === 'function');
  }

  function setCssVar(name, val) {
    try {
      document.documentElement.style.setProperty(name, val);
    } catch (e) {}
  }

  function applyViewportFallback() {
    var h = global.innerHeight || document.documentElement.clientHeight || 667;
    setCssVar('--app-height', h + 'px');
  }

  function parseBuildVersion(verStr) {
    if (typeof verStr === 'number') return verStr;
    if (typeof verStr !== 'string') return 0;
    var parts = verStr.split('.');
    var major = parseInt(parts[0], 10) || 0;
    var minor = parseInt(parts[1], 10) || 0;
    var patch = parseInt(parts[2], 10) || 0;
    if (major >= 1000) return major;
    return major * 1000 + minor * 10 + patch;
  }

  async function detectClientVersion() {
    if (!hasMethod('getLaunchOptions')) return 0;
    try {
      var opts = await getMiniTool().getLaunchOptions();
      if (opts && opts.miniToolEnv && opts.miniToolEnv.buildVersion) {
        cachedBuildVersion = parseBuildVersion(opts.miniToolEnv.buildVersion);
      }
    } catch (e) {}
    return cachedBuildVersion;
  }

  async function initWindowLayout() {
    applyViewportFallback();
    global.addEventListener('resize', applyViewportFallback);
    await detectClientVersion();

    if (!hasMethod('getWindowInfo')) {
      return;
    }
    try {
      var info = await getMiniTool().getWindowInfo();
      if (!info) return;

      var topInset = 14;
      if (info.safeArea && typeof info.safeArea.top === 'number' && info.safeArea.top + 8 > topInset) {
        topInset = info.safeArea.top + 8;
      }
      if (typeof info.statusBarHeight === 'number' && info.statusBarHeight + 8 > topInset) {
        topInset = info.statusBarHeight + 8;
      }
      var mb = info.menuButtons;
      if (mb && typeof mb === 'object') {
        var btnList = Array.isArray(mb) ? mb : [mb.back, mb.me, mb.share];
        for (var i = 0; i < btnList.length; i++) {
          var btn = btnList[i];
          if (btn && typeof btn.bottom === 'number' && btn.bottom + 10 > topInset) {
            topInset = btn.bottom + 10;
          }
        }
      }
      if (topInset > 140) topInset = 140;
      setCssVar('--safe-top', Math.round(topInset) + 'px');

      var bottomInset = 0;
      if (info.safeArea && typeof info.safeArea.bottom === 'number') {
        var winH = info.windowHeight || info.screenHeight || global.innerHeight || 0;
        if (winH > info.safeArea.bottom) {
          bottomInset = winH - info.safeArea.bottom;
        }
      }
      if (bottomInset < 0) bottomInset = 0;
      if (bottomInset > 48) bottomInset = 48;
      setCssVar('--safe-bottom', Math.round(bottomInset) + 'px');

      if (typeof info.windowHeight === 'number' && info.windowHeight > 320) {
        setCssVar('--app-height', Math.round(info.windowHeight) + 'px');
      }
    } catch (e) {}
  }

  function vibrate(level) {
    if (!hasMethod('vibrateShort')) return;
    var type = level || 'light';
    if (type !== 'light' && type !== 'medium' && type !== 'heavy') {
      type = 'light';
    }
    try {
      var p = getMiniTool().vibrateShort({ type: type });
      if (p && typeof p.catch === 'function') {
        p.catch(function () {});
      }
    } catch (e) {}
  }

  function hasGyroscope() {
    return hasMethod('startGyroscope') &&
      hasMethod('stopGyroscope') &&
      hasMethod('onGyroscopeChange') &&
      hasMethod('offGyroscopeChange');
  }

  async function startGyro(onFrame) {
    if (!hasGyroscope()) {
      return { ok: false, reason: 'unsupported' };
    }
    if (gyroActive) {
      return { ok: true };
    }
    if (gyroBusy) {
      return { ok: false, reason: 'busy' };
    }
    gyroBusy = true;
    var mt = getMiniTool();
    try {
      if (gyroListener) {
        try { mt.offGyroscopeChange(gyroListener); } catch (e0) {}
      }
      gyroListener = function (frame) {
        if (frame && typeof onFrame === 'function') {
          onFrame(frame);
        }
      };
      mt.onGyroscopeChange(gyroListener);
      await mt.startGyroscope({ interval: 'ui' });
      gyroActive = true;
      return { ok: true };
    } catch (err) {
      if (gyroListener) {
        try { mt.offGyroscopeChange(gyroListener); } catch (e1) {}
        gyroListener = null;
      }
      gyroActive = false;
      return {
        ok: false,
        reason: (err && err.errCode === 10002) ? 'no_sensor' : 'failed',
        err: err
      };
    } finally {
      gyroBusy = false;
    }
  }

  async function stopGyro() {
    if (!hasGyroscope() || gyroBusy) {
      gyroActive = false;
      return;
    }
    gyroBusy = true;
    var mt = getMiniTool();
    try {
      await mt.stopGyroscope();
    } catch (e) {} finally {
      if (gyroListener) {
        try { mt.offGyroscopeChange(gyroListener); } catch (e2) {}
        gyroListener = null;
      }
      gyroActive = false;
      gyroBusy = false;
    }
  }

  function isGyroActive() {
    return gyroActive;
  }

  async function readKey(key) {
    if (hasMethod('getStorage')) {
      try {
        var res = await getMiniTool().getStorage({ key: key });
        if (res && res.data) {
          if (typeof res.data === 'string') return JSON.parse(res.data);
          if (typeof res.data === 'object') return res.data;
        }
      } catch (e) {}
    }
    try {
      if (global.localStorage) {
        var raw = global.localStorage.getItem(key);
        if (raw) return JSON.parse(raw);
      }
    } catch (e2) {}
    return null;
  }

  async function loadSave() {
    var v2 = await readKey(STORAGE_KEY);
    if (v2) return v2;
    return await readKey(LEGACY_STORAGE_KEY);
  }

  async function writeSave(obj) {
    var serialized = JSON.stringify(obj);
    if (hasMethod('setStorage')) {
      try {
        await getMiniTool().setStorage({ key: STORAGE_KEY, data: serialized });
      } catch (e) {}
    }
    try {
      if (global.localStorage) {
        global.localStorage.setItem(STORAGE_KEY, serialized);
      }
    } catch (e2) {}
  }

  async function queryFollowStatus() {
    if (!hasMethod('getFollowStatus')) {
      return { supported: false, status: -1 };
    }
    try {
      var res = await getMiniTool().getFollowStatus();
      var st = (res && typeof res.follow_status === 'number') ? res.follow_status : -1;
      return { supported: true, status: st };
    } catch (e) {
      return { supported: true, status: -1 };
    }
  }

  async function triggerFollowAuthor() {
    if (!hasMethod('followAuthor')) {
      return { supported: false, status: -1, reason: 'unsupported' };
    }
    try {
      var res = await getMiniTool().followAuthor();
      var st = (res && typeof res.follow_status === 'number') ? res.follow_status : -1;
      return { supported: true, status: st, reason: st === 1 || st === 2 ? 'ok' : 'failed' };
    } catch (err) {
      var code = err && err.errCode;
      if (code === 20002) return { supported: true, status: 0, reason: 'cancelled' };
      if (code === 15404) return { supported: true, status: 0, reason: 'rate_limit' };
      if (code === 10003) return { supported: true, status: 0, reason: 'pending' };
      return { supported: true, status: -1, reason: 'error' };
    }
  }

  /* §3.19 rewardAuthor (客户端 9.53.3+ 内测探测，未支持时完全隐藏) */
  function canRewardAuthor() {
    if (!hasMethod('rewardAuthor')) return false;
    if (cachedBuildVersion > 0 && cachedBuildVersion < 9533) return false;
    return true;
  }

  async function triggerRewardAuthor() {
    if (!canRewardAuthor()) {
      return { ok: false, reason: 'unsupported' };
    }
    try {
      await getMiniTool().rewardAuthor();
      return { ok: true };
    } catch (err) {
      return { ok: false, reason: 'failed', err: err };
    }
  }

  function stripDataUrlPrefix(dataUrl) {
    var idx = dataUrl.indexOf(',');
    return idx >= 0 ? dataUrl.slice(idx + 1) : dataUrl;
  }

  async function dataUrlToTempFile(dataUrl) {
    if (!hasMethod('writeTempFile')) return null;
    try {
      var res = await getMiniTool().writeTempFile({
        data: stripDataUrlPrefix(dataUrl),
        fileType: 'png'
      });
      if (res && res.filePath) {
        return res.filePath;
      }
    } catch (e) {}
    return null;
  }

  async function savePosterToAlbum(dataUrl) {
    if (!hasMethod('saveImageToPhotosAlbum')) {
      return { ok: false, fallback: true };
    }
    try {
      var path = await dataUrlToTempFile(dataUrl);
      var target = path || dataUrl;
      await getMiniTool().saveImageToPhotosAlbum({ filePath: target });
      return { ok: true, fallback: false };
    } catch (e) {
      return { ok: false, fallback: true, err: e };
    }
  }

  async function publishNote(dataUrl, title, content) {
    if (!hasMethod('postNote')) {
      return { ok: false, fallback: true };
    }
    try {
      var path = await dataUrlToTempFile(dataUrl);
      var imgUrl = path || dataUrl;
      await getMiniTool().postNote({
        title: title,
        content: content,
        pageType: 'photo_publish',
        mediaInfo: {
          image_resources: [{ url: imgUrl }]
        }
      });
      return { ok: true, fallback: false };
    } catch (e) {
      return { ok: false, fallback: true, err: e };
    }
  }

  /* §3.9 interactionOpenApi — 一键带图晒评论区 PK */
  async function postCommentPK(dataUrl, content, snapshotObj) {
    if (!hasMethod('interactionOpenApi')) {
      return { ok: false, fallback: true };
    }
    try {
      var filePath = await dataUrlToTempFile(dataUrl);
      var payload = {
        action: 'post_comment',
        content: content
      };
      if (filePath) {
        payload.media_bean = [{
          media_type: 'image',
          cover_image_url: filePath
        }];
      }
      if (snapshotObj) {
        payload.miniToolSnapshotInfo = JSON.stringify(snapshotObj);
      }
      await getMiniTool().interactionOpenApi({
        payload: payload,
        saveToAlbum: true
      });
      return { ok: true, fallback: false };
    } catch (e) {
      return { ok: false, fallback: true, err: e };
    }
  }

  /* §3.18 share — 严格契约 { type: 'image', image_resource } / { type: 'card' } */
  async function sharePoster(dataUrl) {
    if (!hasMethod('share')) {
      return { ok: false, fallback: true };
    }
    var mt = getMiniTool();
    try {
      var path = await dataUrlToTempFile(dataUrl);
      await mt.share({
        type: 'image',
        image_resource: path || dataUrl
      });
      return { ok: true, method: 'image' };
    } catch (e1) {
      try {
        await mt.share({ type: 'card' });
        return { ok: true, method: 'card' };
      } catch (e2) {
        return { ok: false, fallback: true };
      }
    }
  }

  global.XHSBridge = {
    initWindowLayout: initWindowLayout,
    vibrate: vibrate,
    hasGyroscope: hasGyroscope,
    startGyro: startGyro,
    stopGyro: stopGyro,
    isGyroActive: isGyroActive,
    loadSave: loadSave,
    writeSave: writeSave,
    queryFollowStatus: queryFollowStatus,
    triggerFollowAuthor: triggerFollowAuthor,
    canRewardAuthor: canRewardAuthor,
    triggerRewardAuthor: triggerRewardAuthor,
    savePosterToAlbum: savePosterToAlbum,
    publishNote: publishNote,
    postCommentPK: postCommentPK,
    sharePoster: sharePoster
  };
})(window);
