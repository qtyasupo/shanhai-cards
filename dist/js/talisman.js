(function (global) {
  'use strict';

  /* =========================================================================
   * 鎏金画符唤灵画布 + 收入图鉴流光彗星引擎 (Pure ES2017 / Canvas 2D)
   * - 支持单笔流光符纹与多笔汉字（如「欧」「福」「暴富」），速度敏感毛笔粗细
   * - 燃符瞬间把玩家亲手画的鎏金笔迹炽亮收缩旋入星阵核心
   * - 收取神兽时在全局顶层绘制流光彗星，沿贝塞尔弧线飞入底部「图鉴」图标
   * ========================================================================= */

  function createTalismanPad(opts) {
    var canvas = opts.canvas;
    var ctx = canvas ? canvas.getContext('2d') : null;
    var onStrokeUpdate = opts.onStrokeUpdate || function () {};
    var onAutoIgnite = opts.onAutoIgnite || function () {};

    var width = 260;
    var height = 340;
    var dpr = 1;
    var strokes = [];
    var currentStroke = null;
    var sparks = [];
    var totalLen = 0;
    var isDrawing = false;
    var isIgniting = false;
    var igniteStart = 0;
    var igniteDuration = 540;
    var igniteDoneCb = null;
    var autoTimer = 0;
    var rafId = 0;
    var active = false;

    function resize() {
      if (!canvas) return;
      var rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      width = Math.round(rect.width);
      height = Math.round(rect.height);
      dpr = Math.min(global.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function clearAutoTimer() {
      if (autoTimer) {
        global.clearTimeout(autoTimer);
        autoTimer = 0;
      }
    }

    function reset() {
      clearAutoTimer();
      strokes = [];
      currentStroke = null;
      sparks = [];
      totalLen = 0;
      isDrawing = false;
      isIgniting = false;
      igniteDoneCb = null;
      if (ctx) ctx.clearRect(0, 0, width, height);
      onStrokeUpdate({ count: 0, length: 0 });
    }

    function getLocalPos(clientX, clientY) {
      var rect = canvas.getBoundingClientRect();
      return {
        x: clientX - rect.left,
        y: clientY - rect.top,
        t: Date.now()
      };
    }

    function emitBrushSparks(x, y, count) {
      for (var i = 0; i < count; i++) {
        var ang = Math.random() * Math.PI * 2;
        var spd = 0.6 + Math.random() * 2.2;
        sparks.push({
          x: x + (Math.random() - 0.5) * 6,
          y: y + (Math.random() - 0.5) * 6,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 0.4,
          r: 1.0 + Math.random() * 2.1,
          life: 1.0,
          decay: 0.032 + Math.random() * 0.025,
          hot: Math.random() > 0.35
        });
      }
    }

    function beginStroke(cx, cy) {
      if (!active || isIgniting) return;
      clearAutoTimer();
      isDrawing = true;
      var p = getLocalPos(cx, cy);
      p.w = 6.2;
      currentStroke = [p];
      strokes.push(currentStroke);
      emitBrushSparks(p.x, p.y, 4);
      onStrokeUpdate({ count: strokes.length, length: totalLen });
    }

    function moveStroke(cx, cy) {
      if (!isDrawing || !currentStroke || isIgniting) return;
      var p = getLocalPos(cx, cy);
      var prev = currentStroke[currentStroke.length - 1];
      var dx = p.x - prev.x;
      var dy = p.y - prev.y;
      var dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 2.2) return;

      var dt = Math.max(8, p.t - prev.t);
      var speed = dist / dt; // px per ms
      var targetW = Math.max(2.8, Math.min(8.4, 7.6 - speed * 2.6));
      p.w = prev.w * 0.65 + targetW * 0.35;

      currentStroke.push(p);
      totalLen += dist;
      if (Math.random() < 0.7) emitBrushSparks(p.x, p.y, 2);
      onStrokeUpdate({ count: strokes.length, length: totalLen });
    }

    function endStroke() {
      if (!isDrawing) return;
      isDrawing = false;
      currentStroke = null;
      onStrokeUpdate({ count: strokes.length, length: totalLen });

      // Smooth UX: single sweeping continuous rune auto-ignites gently after 780ms
      // (multi-stroke characters wait for user to tap「燃符唤灵」so writing「欧」「暴富」won't be interrupted!)
      if (strokes.length === 1 && totalLen >= 190 && !isIgniting) {
        clearAutoTimer();
        autoTimer = global.setTimeout(function () {
          if (active && !isDrawing && !isIgniting && strokes.length === 1) {
            onAutoIgnite();
          }
        }, 780);
      }
    }

    function classifyRune() {
      var n = strokes.length;
      if (n === 0 || totalLen < 20) return '星宿直召符';
      if (n === 1) {
        return totalLen > 240 ? '青龙游天符' : '乾坤一气符';
      }
      if (n <= 4) return '祥云灵印符';
      return '太古天书符';
    }

    function ignite(cb) {
      if (isIgniting) return;
      clearAutoTimer();
      isDrawing = false;
      isIgniting = true;
      igniteStart = Date.now();
      igniteDoneCb = cb || null;

      // Burst sparks along all existing drawn points
      for (var i = 0; i < strokes.length; i++) {
        var st = strokes[i];
        for (var j = 0; j < st.length; j += 3) {
          emitBrushSparks(st[j].x, st[j].y, 2);
        }
      }
      if (strokes.length === 0) {
        emitBrushSparks(width * 0.5, height * 0.5, 22);
      }
    }

    function drawGuidePattern() {
      // Subtle archaic talisman guide lines inside the translucent dark-gold slip
      ctx.save();
      ctx.strokeStyle = 'rgba(230, 194, 120, 0.14)';
      ctx.lineWidth = 1;
      var cx = width * 0.5;
      var cy = height * 0.5;
      var r = Math.min(width, height) * 0.30;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();

      ctx.setLineDash([3, 6]);
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.62, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Subtle crosshair guides
      ctx.beginPath();
      ctx.moveTo(cx, cy - r * 1.18);
      ctx.lineTo(cx, cy + r * 1.18);
      ctx.moveTo(cx - r * 1.18, cy);
      ctx.lineTo(cx + r * 1.18, cy);
      ctx.stroke();
      ctx.restore();
    }

    function renderLoop() {
      rafId = global.requestAnimationFrame(renderLoop);
      if (!active || !ctx) return;

      ctx.clearRect(0, 0, width, height);
      drawGuidePattern();

      var cx = width * 0.5;
      var cy = height * 0.5;
      var prog = 0;
      if (isIgniting) {
        prog = Math.min(1, (Date.now() - igniteStart) / igniteDuration);
      }

      // Draw calligraphic golden-cinnabar strokes
      if (strokes.length > 0) {
        ctx.save();
        if (isIgniting) {
          var shrink = 1 - prog * 0.72;
          var swirl = prog * prog * 1.85;
          ctx.translate(cx, cy);
          ctx.rotate(swirl);
          ctx.scale(shrink, shrink);
          ctx.translate(-cx, -cy);
          ctx.globalAlpha = Math.max(0, 1 - prog * 0.75);
        }
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        for (var s = 0; s < strokes.length; s++) {
          var pts = strokes[s];
          if (!pts.length) continue;

          // Pass 1: Cinnabar-gold glowing aura
          ctx.beginPath();
          ctx.moveTo(pts[0].x, pts[0].y);
          for (var a = 1; a < pts.length; a++) {
            ctx.lineTo(pts[a].x, pts[a].y);
          }
          ctx.strokeStyle = isIgniting ? 'rgba(255, 224, 128, 0.75)' : 'rgba(222, 86, 48, 0.42)';
          ctx.lineWidth = isIgniting ? 16 : 12;
          ctx.stroke();

          // Pass 2: Molten antique-gold stroke body
          for (var b = 1; b < pts.length; b++) {
            ctx.beginPath();
            ctx.moveTo(pts[b - 1].x, pts[b - 1].y);
            ctx.lineTo(pts[b].x, pts[b].y);
            ctx.strokeStyle = '#f8d274';
            ctx.lineWidth = pts[b].w;
            ctx.stroke();

            // Pass 3: White-gold calligraphic hot core
            ctx.beginPath();
            ctx.moveTo(pts[b - 1].x, pts[b - 1].y);
            ctx.lineTo(pts[b].x, pts[b].y);
            ctx.strokeStyle = '#fff9e4';
            ctx.lineWidth = Math.max(1.4, pts[b].w * 0.42);
            ctx.stroke();
          }
          if (pts.length === 1) {
            ctx.beginPath();
            ctx.arc(pts[0].x, pts[0].y, 3.5, 0, Math.PI * 2);
            ctx.fillStyle = '#fff4cc';
            ctx.fill();
          }
        }
        ctx.restore();
      }

      // Ignition central blazing star core
      if (isIgniting) {
        var coreR = 14 + Math.sin(prog * Math.PI) * 54;
        var cg = ctx.createRadialGradient(cx, cy, 2, cx, cy, coreR);
        cg.addColorStop(0, 'rgba(255, 252, 232, ' + (0.95 * Math.sin(prog * Math.PI)).toFixed(3) + ')');
        cg.addColorStop(0.45, 'rgba(255, 206, 98, ' + (0.55 * Math.sin(prog * Math.PI)).toFixed(3) + ')');
        cg.addColorStop(1, 'rgba(255, 140, 62, 0)');
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.arc(cx, cy, coreR, 0, Math.PI * 2);
        ctx.fill();
      }

      // Brush sparks
      for (var k = sparks.length - 1; k >= 0; k--) {
        var sp = sparks[k];
        if (isIgniting) {
          // Pull sparks inward toward star core!
          sp.vx += (cx - sp.x) * 0.015;
          sp.vy += (cy - sp.y) * 0.015;
        }
        sp.x += sp.vx;
        sp.y += sp.vy;
        sp.vx *= 0.94;
        sp.vy *= 0.94;
        sp.life -= sp.decay;
        if (sp.life <= 0) {
          sparks.splice(k, 1);
          continue;
        }
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.r * sp.life, 0, Math.PI * 2);
        ctx.fillStyle = sp.hot
          ? 'rgba(255, 238, 174, ' + sp.life.toFixed(3) + ')'
          : 'rgba(242, 118, 74, ' + sp.life.toFixed(3) + ')';
        ctx.fill();
      }

      if (isIgniting && prog >= 1) {
        var done = igniteDoneCb;
        isIgniting = false;
        igniteDoneCb = null;
        if (done) done();
      }
    }

    if (canvas) {
      canvas.addEventListener('touchstart', function (e) {
        if (!e.touches || !e.touches.length) return;
        beginStroke(e.touches[0].clientX, e.touches[0].clientY);
        if (e.cancelable) e.preventDefault();
      }, { passive: false });

      canvas.addEventListener('touchmove', function (e) {
        if (!e.touches || !e.touches.length) return;
        moveStroke(e.touches[0].clientX, e.touches[0].clientY);
        if (e.cancelable) e.preventDefault();
      }, { passive: false });

      canvas.addEventListener('touchend', function () { endStroke(); }, { passive: true });
      canvas.addEventListener('touchcancel', function () { endStroke(); }, { passive: true });

      canvas.addEventListener('mousedown', function (e) { beginStroke(e.clientX, e.clientY); });
      global.addEventListener('mousemove', function (e) { if (isDrawing) moveStroke(e.clientX, e.clientY); });
      global.addEventListener('mouseup', function () { if (isDrawing) endStroke(); });
    }

    rafId = global.requestAnimationFrame(renderLoop);

    return {
      setActive: function (flag) {
        active = !!flag;
        if (active) {
          reset();
          global.setTimeout(resize, 20);
        } else {
          clearAutoTimer();
        }
      },
      resize: resize,
      reset: reset,
      hasStrokes: function () { return strokes.length > 0 && totalLen > 12; },
      classifyRune: classifyRune,
      ignite: ignite
    };
  }

  /* ================= GOLDEN COMET FLY-TO-CODEX FX ================= */
  function launchCollectComet(canvas, fromX, fromY, toX, toY, onArrive) {
    if (!canvas) {
      if (onArrive) onArrive();
      return;
    }
    var ctx = canvas.getContext('2d');
    var dpr = Math.min(global.devicePixelRatio || 1, 2);
    var w = global.innerWidth || 375;
    var h = global.innerHeight || 667;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    var startTime = Date.now();
    var duration = 480;
    var ctrlX = (fromX + toX) * 0.5 + (fromX > toX ? -68 : 68);
    var ctrlY = Math.min(fromY, toY) + Math.abs(toY - fromY) * 0.25;
    var trail = [];
    var arrivalBursts = [];
    var arrived = false;

    function step() {
      var now = Date.now();
      var t = Math.min(1, (now - startTime) / duration);
      // Ease-in-out cubic
      var et = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      ctx.clearRect(0, 0, w, h);

      if (t < 1) {
        var inv = 1 - et;
        var x = inv * inv * fromX + 2 * inv * et * ctrlX + et * et * toX;
        var y = inv * inv * fromY + 2 * inv * et * ctrlY + et * et * toY;
        trail.push({ x: x, y: y, life: 1.0 });

        // Draw golden comet tail
        for (var i = trail.length - 1; i >= 0; i--) {
          var tr = trail[i];
          tr.life -= 0.085;
          if (tr.life <= 0) {
            trail.splice(i, 1);
            continue;
          }
          ctx.beginPath();
          ctx.arc(tr.x, tr.y, 2.5 + tr.life * 7.5, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255, 224, 134, ' + (tr.life * 0.65).toFixed(3) + ')';
          ctx.fill();
        }

        // Comet head flare
        var g = ctx.createRadialGradient(x, y, 1, x, y, 22);
        g.addColorStop(0, 'rgba(255, 252, 234, 0.98)');
        g.addColorStop(0.45, 'rgba(255, 210, 102, 0.72)');
        g.addColorStop(1, 'rgba(255, 160, 72, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, 22, 0, Math.PI * 2);
        ctx.fill();

        global.requestAnimationFrame(step);
      } else {
        if (!arrived) {
          arrived = true;
          if (onArrive) onArrive();
          for (var b = 0; b < 18; b++) {
            var a = (Math.PI * 2 * b) / 18;
            var s = 1.6 + Math.random() * 3.8;
            arrivalBursts.push({
              x: toX, y: toY,
              vx: Math.cos(a) * s, vy: Math.sin(a) * s,
              r: 1.8 + Math.random() * 2.4,
              life: 1.0
            });
          }
        }
        var alive = false;
        for (var j = arrivalBursts.length - 1; j >= 0; j--) {
          var p = arrivalBursts[j];
          p.x += p.vx;
          p.y += p.vy;
          p.vx *= 0.92;
          p.vy *= 0.92;
          p.life -= 0.055;
          if (p.life > 0) {
            alive = true;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r * p.life, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(255, 232, 148, ' + p.life.toFixed(3) + ')';
            ctx.fill();
          }
        }
        if (alive) {
          global.requestAnimationFrame(step);
        } else {
          ctx.clearRect(0, 0, w, h);
        }
      }
    }

    global.requestAnimationFrame(step);
  }

  /* ================= WHOLE CARD FLY-INTO-CODEX ANIMATION ================= */
  function drawRoundedCardClip(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function launchWholeCardFly(canvas, imgSrc, borderColor, fromRect, toX, toY, onArrive) {
    if (!canvas) {
      if (onArrive) onArrive();
      return;
    }
    var ctx = canvas.getContext('2d');
    var dpr = Math.min(global.devicePixelRatio || 1, 2);
    var w = global.innerWidth || 375;
    var h = global.innerHeight || 667;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    var cardImg = new Image();
    cardImg.src = imgSrc;

    var startTime = Date.now();
    var duration = 600;
    var startX = fromRect.cx;
    var startY = fromRect.cy;
    var baseW = fromRect.w || 220;
    var baseH = fromRect.h || 293;
    var ctrlX = (startX + toX) * 0.5 + (toX < startX ? -72 : 72);
    var ctrlY = startY - 38;

    var trail = [];
    var bursts = [];
    var shockR = 0;
    var shockAlpha = 0;
    var arrived = false;

    function step() {
      var now = Date.now();
      var rawT = Math.min(1, (now - startTime) / duration);
      ctx.clearRect(0, 0, w, h);

      if (rawT < 1) {
        // Phase 1 (0..0.14): crisp anticipation lift; Phase 2 (0.14..1): smooth dive into Codex
        var x = startX;
        var y = startY;
        var scale = 1.0;
        var tiltZ = 0;
        var bankX = 1.0;
        var alpha = 1.0;

        if (rawT < 0.14) {
          var p0 = rawT / 0.14;
          scale = 1.0 + 0.055 * Math.sin(p0 * Math.PI * 0.5);
          y = startY - 12 * p0;
        } else {
          var t = (rawT - 0.14) / 0.86;
          var et = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
          var inv = 1 - et;
          x = inv * inv * startX + 2 * inv * et * ctrlX + et * et * toX;
          y = inv * inv * (startY - 12) + 2 * inv * et * ctrlY + et * et * toY;
          scale = 1.055 * (1 - et * 0.90);
          tiltZ = (toX < startX ? -0.32 : 0.32) * Math.sin(et * Math.PI * 0.85);
          bankX = 1.0 - 0.28 * Math.sin(et * Math.PI);
          alpha = t > 0.82 ? Math.max(0, 1 - (t - 0.82) / 0.18) : 1.0;

          // Shed golden stardust along the flying card's wake
          for (var sp = 0; sp < 2; sp++) {
            trail.push({
              x: x + (Math.random() - 0.5) * baseW * scale * 0.65,
              y: y + (Math.random() - 0.5) * baseH * scale * 0.45,
              vx: (Math.random() - 0.5) * 1.2,
              vy: (Math.random() - 0.5) * 1.2 - 0.4,
              r: 1.4 + Math.random() * 2.6,
              life: 1.0
            });
          }
        }

        // Render shedding stardust trail behind card
        for (var i = trail.length - 1; i >= 0; i--) {
          var tr = trail[i];
          tr.x += tr.vx;
          tr.y += tr.vy;
          tr.life -= 0.05;
          if (tr.life <= 0) {
            trail.splice(i, 1);
            continue;
          }
          ctx.beginPath();
          ctx.arc(tr.x, tr.y, tr.r * tr.life, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255, 226, 138, ' + (tr.life * 0.75).toFixed(3) + ')';
          ctx.fill();
        }

        // Render the ACTUAL shrinking 3D-banked mythical beast card
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(tiltZ);
        ctx.scale(scale * bankX, scale);
        ctx.globalAlpha = alpha;

        var cw = baseW;
        var ch = baseH;
        var cr = Math.round(cw * 0.068);

        // Luminous gold outer halo around flying card
        ctx.shadowColor = borderColor || '#ffd97a';
        ctx.shadowBlur = 24;

        drawRoundedCardClip(ctx, -cw * 0.5, -ch * 0.5, cw, ch, cr);
        ctx.fillStyle = '#0e1424';
        ctx.fill();

        if (cardImg.complete && cardImg.naturalWidth > 0) {
          ctx.save();
          drawRoundedCardClip(ctx, -cw * 0.5, -ch * 0.5, cw, ch, cr);
          ctx.clip();
          ctx.drawImage(cardImg, -cw * 0.5, -ch * 0.5, cw, ch);
          // Soft golden shimmer veil as it absorbs
          var sheen = ctx.createLinearGradient(-cw * 0.5, -ch * 0.5, cw * 0.5, ch * 0.5);
          sheen.addColorStop(0, 'rgba(255, 240, 178, 0.25)');
          sheen.addColorStop(0.5, 'rgba(255, 255, 255, 0.04)');
          sheen.addColorStop(1, 'rgba(255, 212, 110, 0.28)');
          ctx.fillStyle = sheen;
          ctx.fillRect(-cw * 0.5, -ch * 0.5, cw, ch);
          ctx.restore();
        }

        drawRoundedCardClip(ctx, -cw * 0.5, -ch * 0.5, cw, ch, cr);
        ctx.strokeStyle = borderColor || '#ffd97a';
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.restore();

        global.requestAnimationFrame(step);
      } else {
        if (!arrived) {
          arrived = true;
          shockR = 10;
          shockAlpha = 0.95;
          if (onArrive) onArrive();
          for (var b = 0; b < 24; b++) {
            var a = (Math.PI * 2 * b) / 24 + (Math.random() - 0.5) * 0.2;
            var s = 1.8 + Math.random() * 4.4;
            bursts.push({
              x: toX, y: toY,
              vx: Math.cos(a) * s, vy: Math.sin(a) * s - 0.8,
              r: 1.6 + Math.random() * 2.8,
              life: 1.0
            });
          }
        }

        var alive = false;
        if (shockAlpha > 0.02) {
          alive = true;
          shockR += 3.6;
          shockAlpha -= 0.06;
          ctx.beginPath();
          ctx.arc(toX, toY, shockR, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(255, 228, 146, ' + shockAlpha.toFixed(3) + ')';
          ctx.lineWidth = 2.2;
          ctx.stroke();
        }

        for (var j = bursts.length - 1; j >= 0; j--) {
          var p = bursts[j];
          p.x += p.vx;
          p.y += p.vy;
          p.vx *= 0.92;
          p.vy *= 0.92;
          p.life -= 0.048;
          if (p.life > 0) {
            alive = true;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r * p.life, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(255, 234, 152, ' + p.life.toFixed(3) + ')';
            ctx.fill();
          }
        }

        for (var ti = trail.length - 1; ti >= 0; ti--) {
          var tRem = trail[ti];
          tRem.life -= 0.08;
          if (tRem.life > 0) {
            alive = true;
            ctx.beginPath();
            ctx.arc(tRem.x, tRem.y, tRem.r * tRem.life, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(255, 224, 138, ' + (tRem.life * 0.6).toFixed(3) + ')';
            ctx.fill();
          }
        }

        if (alive) global.requestAnimationFrame(step);
        else ctx.clearRect(0, 0, w, h);
      }
    }

    global.requestAnimationFrame(step);
  }

  global.TalismanFX = {
    createPad: createTalismanPad,
    launchCollectComet: launchCollectComet,
    launchWholeCardFly: launchWholeCardFly
  };
})(window);
