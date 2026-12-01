(function (global) {
  'use strict';

  /* =========================================================================
   * 《山海鎏金录》3D WebGL 典藏塔罗全息引擎 (Chrome 61 / iOS 18.4 兼容)
   * - 真实 3D 圆角挤出金属厚卡建模 (正面 + 背面 + 连续拉丝鎏金倒角侧壁)
   * - 保守主体保护区遮罩 + Sobel 线稿微浮雕法线贴图
   * - 四种自动匹配微蚀刻底纹 (星轨 / 日冕 / 水波 / 古典几何) + 双相位虹彩箔光
   * - 摄影棚暗角柔光晕 + 悬浮反向投影 + 牌面锚定 4 芒十字星闪 + 前后景粒子
   * - 电影级破封演出：二十八星宿法阵 + 封条爆裂碎片 + 540° 螺旋升空 + 蓝光逆转闪电
   * ========================================================================= */

  var VERT_SRC = [
    'attribute vec3 aPos;',
    'attribute vec3 aNorm;',
    'attribute vec2 aUv;',
    'attribute float aSide;',
    'uniform mat4 uMvp;',
    'uniform mat4 uModel;',
    'varying vec2 vUv;',
    'varying vec3 vWorldNorm;',
    'varying vec3 vWorldPos;',
    'varying float vSide;',
    'void main() {',
    '  vUv = aUv;',
    '  vSide = aSide;',
    '  vec4 wp = uModel * vec4(aPos, 1.0);',
    '  vWorldPos = wp.xyz;',
    '  vWorldNorm = normalize((uModel * vec4(aNorm, 0.0)).xyz);',
    '  gl_Position = uMvp * vec4(aPos, 1.0);',
    '}'
  ].join('\n');

  var FRAG_SRC = [
    'precision mediump float;',
    'varying vec2 vUv;',
    'varying vec3 vWorldNorm;',
    'varying vec3 vWorldPos;',
    'varying float vSide;',
    'uniform sampler2D uArtTex;',
    'uniform sampler2D uMaskTex;',
    'uniform float uTime;',
    'uniform float uFoilStrength;',
    'uniform float uPatternType;',
    'uniform float uIsBack;',
    'uniform float uSealPulse;',
    'uniform vec2 uTilt;',
    'uniform vec3 uMetalColor;',
    'uniform vec3 uLeakColor;',
    '',
    'vec3 spectrum(float t) {',
    '  vec3 c = 0.5 + 0.5 * cos(6.28318 * (t + vec3(0.02, 0.28, 0.58)));',
    '  return mix(uMetalColor, c, 0.68);',
    '}',
    '',
    'float etchedPattern(vec2 uv, float ptype) {',
    '  vec2 p = (uv - vec2(0.5, 0.5)) * vec2(1.0, 1.3333);',
    '  float r = length(p);',
    '  float ang = atan(p.y, p.x);',
    '  float pat = 0.0;',
    '  if (ptype < 0.5) {',
    '    // 0: Cosmos 星轨 + 细微星斑',
    '    float rings = smoothstep(0.92, 0.99, sin(r * 52.0));',
    '    float diag = smoothstep(0.86, 0.98, sin((uv.x * 1.1 + uv.y * 0.9) * 105.0));',
    '    float dots = smoothstep(0.96, 1.0, sin(uv.x * 84.0) * sin(uv.y * 112.0));',
    '    pat = rings * 0.42 + diag * 0.32 + dots * 0.55;',
    '  } else if (ptype < 1.5) {',
    '    // 1: Sunburst 放射日冕光纹',
    '    float rays = smoothstep(0.76, 0.99, sin(ang * 36.0 + r * 6.0));',
    '    float halo = smoothstep(0.90, 0.99, sin(r * 44.0));',
    '    pat = rays * 0.52 + halo * 0.36;',
    '  } else if (ptype < 2.5) {',
    '    // 2: Silk Water 丝绸水波箔光',
    '    float w1 = sin(uv.y * 58.0 + sin(uv.x * 14.0) * 1.8);',
    '    float w2 = sin(uv.x * 46.0 - sin(uv.y * 12.0) * 1.5);',
    '    pat = smoothstep(0.68, 0.98, 0.5 * (w1 + w2)) * 0.72;',
    '  } else {',
    '    // 3: Archaic Geometry 古典几何交织',
    '    float g1 = abs(sin((uv.x + uv.y) * 56.0));',
    '    float g2 = abs(sin((uv.x - uv.y) * 56.0));',
    '    float lattice = smoothstep(0.88, 0.99, max(g1, g2));',
    '    float arc = smoothstep(0.93, 0.99, sin(r * 40.0));',
    '    pat = lattice * 0.44 + arc * 0.36;',
    '  }',
    '  // 斜向微光栅衍射',
    '  float grating = 0.5 + 0.5 * sin((uv.x * 1.4 - uv.y * 1.05) * 165.0 + uTilt.x * 5.0);',
    '  return clamp(pat * 0.72 + grating * 0.28, 0.0, 1.0);',
    '}',
    '',
    'void main() {',
    '  vec3 N = normalize(vWorldNorm);',
    '  vec3 V = normalize(vec3(0.0, 0.0, 3.6) - vWorldPos);',
    '  vec3 L = normalize(vec3(0.55 + uTilt.x * 0.7, 0.65 - uTilt.y * 0.6, 1.35));',
    '',
    '  // ---- 1. 真实连续金属卡边侧壁 (vSide > 0.5) ----',
    '  if (vSide > 0.5) {',
    '    float brush = 0.86 + 0.14 * sin(vUv.x * 180.0 + vUv.y * 28.0);',
    '    float ndl = max(dot(N, L), 0.0);',
    '    vec3 H = normalize(L + V);',
    '    float spec = pow(max(dot(N, H), 0.0), 26.0);',
    '    float fres = pow(1.0 - max(dot(N, V), 0.0), 2.2);',
    '    vec3 sideCol = uMetalColor * brush * (0.28 + 0.78 * ndl) + vec3(1.0, 0.96, 0.84) * (spec * 0.85 + fres * 0.25);',
    '    gl_FragColor = vec4(clamp(sideCol, 0.0, 1.0), 1.0);',
    '    return;',
    '  }',
    '',
    '  // ---- 2. 卡面原图采样 (严格保真) ----',
    '  vec3 art = texture2D(uArtTex, vUv).rgb;',
    '  vec4 mask = texture2D(uMaskTex, vUv);',
    '  vec2 sobel = (mask.rg - vec2(0.5)) * 2.0;',
    '  float foilMask = mask.b;',
    '  float goldMask = mask.a;',
    '  if (uIsBack > 0.5) {',
    '    foilMask = 0.65;',
    '    goldMask = clamp((art.r - art.b) * 1.8 + 0.15, 0.0, 1.0);',
    '  }',
    '',
    '  // Sobel 线稿微浮雕法线扰动 (克制幅度，无塑料白边)',
    '  vec3 embossN = normalize(N + vec3(sobel.x * 0.22, -sobel.y * 0.22, 0.0) * (0.35 + 0.65 * goldMask));',
    '  vec3 H = normalize(L + V);',
    '  float ndl = max(dot(embossN, L), 0.0);',
    '  float embossDiff = (dot(embossN, L) - dot(N, L)) * (0.45 + 0.55 * goldMask);',
    '',
    '  // 外沿金属倒角亮边 (仅占最外 2.4%，随角度变化明暗，绝不均匀死亮)',
    '  float edgeDist = min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y));',
    '  float bevelBand = 1.0 - smoothstep(0.004, 0.024, edgeDist);',
    '  vec2 edgeDir = normalize(vUv - vec2(0.5) + vec2(0.0001));',
    '  float bevelAng = max(dot(vec3(edgeDir * 0.75, 0.66), L), 0.0);',
    '  float bevelSpec = pow(bevelAng, 4.0) * bevelBand;',
    '  float hairline = smoothstep(0.022, 0.025, edgeDist) * (1.0 - smoothstep(0.025, 0.029, edgeDist));',
    '',
    '  // ---- 3. 塔罗分区微蚀刻 + 双相位虹彩箔光 ----',
    '  float pat = etchedPattern(vUv, uPatternType);',
    '  float viewShift = dot(N, V);',
    '  float phase1 = vUv.x * 0.62 + vUv.y * 0.38 + uTilt.x * 0.85 - uTilt.y * 0.55 + (1.0 - viewShift) * 0.65;',
    '  float phase2 = -vUv.x * 0.45 + vUv.y * 0.55 - uTilt.x * 0.55 + uTilt.y * 0.80 + uTime * 0.05;',
    '  vec3 irid = mix(spectrum(phase1), spectrum(phase2), 0.42);',
    '',
    '  // 柔和限幅虹彩叠加 (暗部与装饰区显色，主体面部自动保护)',
    '  float tiltEnergy = clamp(length(uTilt) * 0.85 + 0.32, 0.25, 1.0);',
    '  float holoWeight = uFoilStrength * tiltEnergy * foilMask * (0.24 + 0.52 * pat);',
    '  vec3 holoAdd = irid * holoWeight * 0.46;',
    '',
    '  // ---- 4. 斜向玻璃扫光 + 移动柔聚光 ----',
    '  float sweepCenter = uTilt.x * 0.72 - uTilt.y * 0.42 + sin(uTime * 1.1) * 0.16;',
    '  float diagPos = (vUv.x - 0.5) * 0.85 + (vUv.y - 0.5) * 0.55;',
    '  float sweepBand = exp(-pow((diagPos - sweepCenter) * 4.4, 2.0));',
    '  // 经过人物保护区自动减弱，经过烫金与边框显著增强',
    '  float sweepStrength = sweepBand * (0.10 + 0.34 * foilMask + 0.58 * goldMask) * (0.45 + 0.55 * uFoilStrength);',
    '',
    '  // 宽柔聚光斑',
    '  vec2 spotPos = vec2(0.5 + uTilt.x * 0.34, 0.46 + uTilt.y * 0.28);',
    '  float spot = exp(-dot(vUv - spotPos, vUv - spotPos) * 5.2);',
    '  float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.0);',
    '',
    '  // 烫金定向闪耀 (仅在原图金箔/亮饰随角度局部点亮)',
    '  float goldSpec = pow(max(dot(embossN, H), 0.0), 18.0) * goldMask * (0.55 + 0.45 * uFoilStrength);',
    '  vec3 goldGlint = mix(uMetalColor, vec3(1.0, 0.96, 0.82), 0.5) * (goldSpec * 0.72 + sweepStrength * 0.42 + hairline * (0.28 + 0.55 * bevelAng));',
    '',
    '  // 合成最终颜色 (柔和限幅避免死白过曝，保持原画锐利)',
    '  vec3 col = art * (0.92 + 0.14 * ndl + embossDiff * 0.55 + spot * 0.12);',
    '  col += holoAdd;',
    '  col += goldGlint;',
    '  col += vec3(1.0, 0.97, 0.90) * (sweepStrength * 0.26 + fresnel * 0.14 * foilMask);',
    '  col = mix(col, uMetalColor * (0.58 + 0.92 * bevelAng) + vec3(1.0, 0.96, 0.86) * bevelSpec * 0.65, bevelBand * 0.82);',
    '',
    '  // 拆卡封印漏光脉冲 (仅在待撕封卡背生效)',
    '  if (uSealPulse > 0.01 && uIsBack > 0.5) {',
    '    float rimLeak = 1.0 - smoothstep(0.0, 0.14, edgeDist);',
    '    col += uLeakColor * rimLeak * uSealPulse * 0.72;',
    '  }',
    '',
    '  // 柔和摄影棚高光压缩 (Reinhard 轻柔防爆白)',
    '  vec3 softCol = col / (vec3(1.0) + max(col - vec3(0.88), vec3(0.0)) * 0.75);',
    '  gl_FragColor = vec4(clamp(softCol, 0.0, 1.0), 1.0);',
    '}'
  ].join('\n');

  /* ================= 4x4 MATRIX MATH (Pure ES2017) ================= */
  function mat4Identity() {
    return [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1];
  }

  function mat4Multiply(a, b) {
    var out = new Array(16);
    for (var col = 0; col < 4; col++) {
      for (var row = 0; row < 4; row++) {
        out[col * 4 + row] =
          a[0 * 4 + row] * b[col * 4 + 0] +
          a[1 * 4 + row] * b[col * 4 + 1] +
          a[2 * 4 + row] * b[col * 4 + 2] +
          a[3 * 4 + row] * b[col * 4 + 3];
      }
    }
    return out;
  }

  function mat4Perspective(fovRad, aspect, near, far) {
    var f = 1.0 / Math.tan(fovRad * 0.5);
    var nf = 1.0 / (near - far);
    return [
      f / aspect, 0, 0, 0,
      0, f, 0, 0,
      0, 0, (far + near) * nf, -1,
      0, 0, (2 * far * near) * nf, 0
    ];
  }

  function mat4Translate(x, y, z) {
    return [1,0,0,0, 0,1,0,0, 0,0,1,0, x,y,z,1];
  }

  function mat4Scale(s) {
    return [s,0,0,0, 0,s,0,0, 0,0,s,0, 0,0,0,1];
  }

  function mat4RotateX(rad) {
    var c = Math.cos(rad), s = Math.sin(rad);
    return [1,0,0,0, 0,c,s,0, 0,-s,c,0, 0,0,0,1];
  }

  function mat4RotateY(rad) {
    var c = Math.cos(rad), s = Math.sin(rad);
    return [c,0,-s,0, 0,1,0,0, s,0,c,0, 0,0,0,1];
  }

  function mat4RotateZ(rad) {
    var c = Math.cos(rad), s = Math.sin(rad);
    return [c,s,0,0, -s,c,0,0, 0,0,1,0, 0,0,0,1];
  }

  function projectPoint(mvp, x, y, z, width, height) {
    var cx = mvp[0]*x + mvp[4]*y + mvp[8]*z + mvp[12];
    var cy = mvp[1]*x + mvp[5]*y + mvp[9]*z + mvp[13];
    var cw = mvp[3]*x + mvp[7]*y + mvp[11]*z + mvp[15];
    if (Math.abs(cw) < 0.0001) cw = 0.0001;
    var ndcX = cx / cw;
    var ndcY = cy / cw;
    return {
      x: (ndcX * 0.5 + 0.5) * width,
      y: (0.5 - ndcY * 0.5) * height
    };
  }

  /* ================= 3D ROUNDED EXTRUDED CARD GEOMETRY ================= */
  function buildRoundedCardMesh() {
    var hw = 0.75;
    var hh = 1.00;
    var r = 0.082;
    var hd = 0.023; // Real tactile collector metallic thickness
    var segPerCorner = 14;
    var ring = [];

    var corners = [
      { cx: hw - r,  cy: hh - r,  a0: 0,           a1: Math.PI * 0.5 },
      { cx: -hw + r, cy: hh - r,  a0: Math.PI * 0.5, a1: Math.PI },
      { cx: -hw + r, cy: -hh + r, a0: Math.PI,     a1: Math.PI * 1.5 },
      { cx: hw - r,  cy: -hh + r, a0: Math.PI * 1.5, a1: Math.PI * 2.0 }
    ];

    for (var c = 0; c < 4; c++) {
      var co = corners[c];
      for (var s = 0; s <= segPerCorner; s++) {
        if (c > 0 && s === 0) continue;
        var a = co.a0 + (co.a1 - co.a0) * (s / segPerCorner);
        var px = co.cx + Math.cos(a) * r;
        var py = co.cy + Math.sin(a) * r;
        var nx = Math.cos(a);
        var ny = Math.sin(a);
        ring.push({ x: px, y: py, nx: nx, ny: ny });
      }
    }
    var N = ring.length;

    function makeFace(isBack) {
      var verts = [];
      var z = isBack ? -hd : hd;
      var nz = isBack ? -1 : 1;
      for (var i = 0; i < N; i++) {
        var p1 = ring[i];
        var p2 = ring[(i + 1) % N];
        var a = isBack ? p2 : p1;
        var b = isBack ? p1 : p2;

        // Center vertex
        verts.push(0, 0, z, 0, 0, nz, 0.5, 0.5, 0);
        // Perimeter A
        var ua = isBack ? (0.5 - (a.x / hw) * 0.5) : ((a.x / hw) * 0.5 + 0.5);
        var va = 0.5 - (a.y / hh) * 0.5;
        verts.push(a.x, a.y, z, 0, 0, nz, ua, va, 0);
        // Perimeter B
        var ub = isBack ? (0.5 - (b.x / hw) * 0.5) : ((b.x / hw) * 0.5 + 0.5);
        var vb = 0.5 - (b.y / hh) * 0.5;
        verts.push(b.x, b.y, z, 0, 0, nz, ub, vb, 0);
      }
      return new Float32Array(verts);
    }

    // Continuous 8-layer equivalent smooth metallic side wall with subtle bevel shading
    var sideVerts = [];
    var slices = 8;
    for (var k = 0; k < slices; k++) {
      var t0 = k / slices;
      var t1 = (k + 1) / slices;
      var z0 = hd - t0 * (2 * hd);
      var z1 = hd - t1 * (2 * hd);
      // Slight rounded metallic bevel inset at first and last slice
      var inset0 = (k === 0) ? 0.005 : 0;
      var inset1 = (k === slices - 1) ? 0.005 : 0;

      for (var j = 0; j < N; j++) {
        var pA = ring[j];
        var pB = ring[(j + 1) % N];
        var uA = j / N;
        var uB = (j + 1) / N;

        var ax0 = pA.x - pA.nx * inset0, ay0 = pA.y - pA.ny * inset0;
        var bx0 = pB.x - pB.nx * inset0, by0 = pB.y - pB.ny * inset0;
        var ax1 = pA.x - pA.nx * inset1, ay1 = pA.y - pA.ny * inset1;
        var bx1 = pB.x - pB.nx * inset1, by1 = pB.y - pB.ny * inset1;

        var nz0 = (k === 0) ? 0.35 : ((k === slices - 1) ? -0.15 : 0.0);
        var nz1 = (k === slices - 1) ? -0.35 : ((k === 0) ? 0.15 : 0.0);

        // Tri 1
        sideVerts.push(ax0, ay0, z0, pA.nx, pA.ny, nz0, uA, t0, 1);
        sideVerts.push(ax1, ay1, z1, pA.nx, pA.ny, nz1, uA, t1, 1);
        sideVerts.push(bx0, by0, z0, pB.nx, pB.ny, nz0, uB, t0, 1);
        // Tri 2
        sideVerts.push(bx0, by0, z0, pB.nx, pB.ny, nz0, uB, t0, 1);
        sideVerts.push(ax1, ay1, z1, pA.nx, pA.ny, nz1, uA, t1, 1);
        sideVerts.push(bx1, by1, z1, pB.nx, pB.ny, nz1, uB, t1, 1);
      }
    }

    return {
      front: makeFace(false),
      back: makeFace(true),
      side: new Float32Array(sideVerts),
      halfW: hw,
      halfH: hh,
      halfD: hd
    };
  }

  /* ================= CONSERVATIVE MASK & SOBEL NORMAL GENERATOR ================= */
  function buildMaskCanvas(img, protectCenter) {
    var mw = 224;
    var mh = 298;
    var c = document.createElement('canvas');
    c.width = mw;
    c.height = mh;
    var ctx = c.getContext('2d');
    ctx.drawImage(img, 0, 0, mw, mh);

    var src = ctx.getImageData(0, 0, mw, mh).data;
    var lum = new Float32Array(mw * mh);
    var sat = new Float32Array(mw * mh);
    var goldRaw = new Float32Array(mw * mh);

    for (var i = 0; i < mw * mh; i++) {
      var r = src[i * 4] / 255;
      var g = src[i * 4 + 1] / 255;
      var b = src[i * 4 + 2] / 255;
      var l = 0.299 * r + 0.587 * g + 0.114 * b;
      var mx = Math.max(r, Math.max(g, b));
      var mn = Math.min(r, Math.min(g, b));
      lum[i] = l;
      sat[i] = mx > 0.001 ? (mx - mn) / mx : 0;
      // Detect warm gilded mineral / antique gold strokes
      var warmGold = (r > 0.42 && g > 0.30 && r > b * 1.15) ? Math.min(1, (r - b) * 2.1 * (0.4 + l)) : 0;
      goldRaw[i] = warmGold;
    }

    var outImg = ctx.createImageData(mw, mh);
    var out = outImg.data;
    var pcx = protectCenter ? protectCenter[0] : 0.5;
    var pcy = protectCenter ? protectCenter[1] : 0.42;
    var prx = protectCenter ? protectCenter[2] : 0.26;
    var pry = protectCenter ? protectCenter[3] : 0.24;

    for (var y = 0; y < mh; y++) {
      var v = y / (mh - 1);
      for (var x = 0; x < mw; x++) {
        var u = x / (mw - 1);
        var idx = y * mw + x;

        var gx = 0;
        var gy = 0;
        if (x > 0 && x < mw - 1 && y > 0 && y < mh - 1) {
          var tl = lum[idx - mw - 1], tc = lum[idx - mw], tr = lum[idx - mw + 1];
          var ml = lum[idx - 1],                          mr = lum[idx + 1];
          var bl = lum[idx + mw - 1], bc = lum[idx + mw], br = lum[idx + mw + 1];
          gx = (tr + 2 * mr + br) - (tl + 2 * ml + bl);
          gy = (bl + 2 * bc + br) - (tl + 2 * tc + tr);
        }
        var edgeMag = Math.min(1, Math.sqrt(gx * gx + gy * gy) * 1.6);

        // Smooth elliptical protection around hero subject & face
        var dx = (u - pcx) / prx;
        var dy = (v - pcy) / pry;
        var distHero = Math.sqrt(dx * dx + dy * dy);
        var heroProtect = 1.0 - Math.min(1.0, Math.max(0.0, (distHero - 0.55) / 0.85));

        // Border proximity boosts ornamental foil & gold sheen
        var edgeDist = Math.min(Math.min(u, 1 - u), Math.min(v, 1 - v));
        var borderBoost = 1.0 - Math.min(1.0, edgeDist / 0.13);

        // Dark silk background carries rich Cosmos/Sun/Water foil; bright central subject stays clean
        var darkBg = 1.0 - Math.min(1.0, Math.max(0.0, (lum[idx] - 0.18) / 0.36));
        var foilMask = Math.max(darkBg * 0.92, borderBoost * 0.88);
        foilMask = foilMask * (1.0 - heroProtect * 0.72) + goldRaw[idx] * 0.32;
        if (foilMask < 0.12) foilMask = 0.12;
        if (foilMask > 1.0) foilMask = 1.0;

        // Dampen Sobel emboss inside protected face area so eyes stay ultra crisp
        var embossScale = 1.0 - heroProtect * 0.68;
        var rOut = Math.max(0, Math.min(255, Math.round(128 + gx * 145 * embossScale)));
        var gOut = Math.max(0, Math.min(255, Math.round(128 + gy * 145 * embossScale)));
        var bOut = Math.max(0, Math.min(255, Math.round(foilMask * 255)));

        var goldVal = Math.min(1.0, goldRaw[idx] * 0.85 + edgeMag * 0.35 + borderBoost * 0.45);
        goldVal *= (1.0 - heroProtect * 0.45);
        var aOut = Math.max(0, Math.min(255, Math.round(goldVal * 255)));

        out[idx * 4] = rOut;
        out[idx * 4 + 1] = gOut;
        out[idx * 4 + 2] = bOut;
        out[idx * 4 + 3] = aOut;
      }
    }
    ctx.putImageData(outImg, 0, 0);
    return c;
  }

  /* ================= TAROT STAGE CONTROLLER ================= */
  function createTarotStage(opts) {
    var wrapEl = opts.container;
    var bgCanvas = opts.bgCanvas;
    var glCanvas = opts.glCanvas;
    var fgCanvas = opts.fgCanvas;
    var fallbackEl = opts.fallbackEl;

    var bgCtx = bgCanvas ? bgCanvas.getContext('2d') : null;
    var fgCtx = fgCanvas ? fgCanvas.getContext('2d') : null;
    var gl = null;
    var useWebGL = false;

    var prog = null;
    var locs = {};
    var mesh = null;
    var frontBuf = null;
    var backBuf = null;
    var sideBuf = null;
    var texCache = {};
    var maskCache = {};
    var backTex = null;
    var neutralMaskTex = null;

    var width = 360;
    var height = 420;
    var dpr = 1;
    var rafId = 0;
    var paused = false;
    var lastTs = 0;
    var elapsed = 0;

    // Interactive tilt + gyro + flip + cinematic unbox state
    var pointerActive = false;
    var ptrTargetX = 0;
    var ptrTargetY = 0;
    var gyroEnabled = false;
    var gyroX = 0;
    var gyroY = 0;
    var lastGyroTs = 0;
    var curTiltX = 0;
    var curTiltY = 0;

    var targetFlipped = true;
    var curFlipRad = Math.PI; // PI = back face showing, 0 = front face showing
    var cardVisible = true;
    var sealMode = true;
    var leakColorRgb = [255, 214, 112];
    var activeCard = null;
    var currentMvp = mat4Identity();

    // Cinematic Unbox FX timelines
    var unboxSpinVel = 0;
    var unboxSpinExtra = 0;
    var unboxGodRay = 0;
    var shakeAmp = 0;
    var lightningAlpha = 0;
    var lightningPts = [];
    var shards = [];
    var rings = [];

    // Deterministic periodic studio particles (back + front depth layers)
    var backParticles = [];
    var frontParticles = [];
    for (var bp = 0; bp < 26; bp++) {
      backParticles.push({
        x: ((bp * 37.3) % 100) / 100,
        y: ((bp * 61.7) % 100) / 100,
        r: 0.9 + (bp % 4) * 0.45,
        phase: (bp / 26) * Math.PI * 2,
        speed: 0.45 + (bp % 5) * 0.14,
        warm: (bp % 3) !== 0
      });
    }
    for (var fp = 0; fp < 7; fp++) {
      frontParticles.push({
        x: (fp % 2 === 0) ? (0.06 + (fp * 0.04)) : (0.82 + (fp * 0.025)),
        y: ((fp * 29 + 14) % 86) / 100,
        r: 2.6 + (fp % 3) * 1.4,
        phase: (fp / 7) * Math.PI * 2,
        speed: 0.65 + (fp % 3) * 0.18
      });
    }

    function compileShader(type, src) {
      var sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        gl.deleteShader(sh);
        return null;
      }
      return sh;
    }

    function uploadTexture(sourceCanvasOrImg) {
      var tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sourceCanvasOrImg);
      return tex;
    }

    function createSolidTexture(r, g, b, a) {
      var tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([r, g, b, a]));
      return tex;
    }

    function initWebGL() {
      if (!glCanvas) return false;
      try {
        gl = glCanvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true }) ||
             glCanvas.getContext('experimental-webgl', { alpha: true, antialias: true });
      } catch (e) {
        gl = null;
      }
      if (!gl) return false;

      var vs = compileShader(gl.VERTEX_SHADER, VERT_SRC);
      var fs = compileShader(gl.FRAGMENT_SHADER, FRAG_SRC);
      if (!vs || !fs) return false;

      prog = gl.createProgram();
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        return false;
      }

      locs = {
        aPos: gl.getAttribLocation(prog, 'aPos'),
        aNorm: gl.getAttribLocation(prog, 'aNorm'),
        aUv: gl.getAttribLocation(prog, 'aUv'),
        aSide: gl.getAttribLocation(prog, 'aSide'),
        uMvp: gl.getUniformLocation(prog, 'uMvp'),
        uModel: gl.getUniformLocation(prog, 'uModel'),
        uArtTex: gl.getUniformLocation(prog, 'uArtTex'),
        uMaskTex: gl.getUniformLocation(prog, 'uMaskTex'),
        uTime: gl.getUniformLocation(prog, 'uTime'),
        uFoilStrength: gl.getUniformLocation(prog, 'uFoilStrength'),
        uPatternType: gl.getUniformLocation(prog, 'uPatternType'),
        uIsBack: gl.getUniformLocation(prog, 'uIsBack'),
        uSealPulse: gl.getUniformLocation(prog, 'uSealPulse'),
        uTilt: gl.getUniformLocation(prog, 'uTilt'),
        uMetalColor: gl.getUniformLocation(prog, 'uMetalColor'),
        uLeakColor: gl.getUniformLocation(prog, 'uLeakColor')
      };

      mesh = buildRoundedCardMesh();
      frontBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, frontBuf);
      gl.bufferData(gl.ARRAY_BUFFER, mesh.front, gl.STATIC_DRAW);

      backBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, backBuf);
      gl.bufferData(gl.ARRAY_BUFFER, mesh.back, gl.STATIC_DRAW);

      sideBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, sideBuf);
      gl.bufferData(gl.ARRAY_BUFFER, mesh.side, gl.STATIC_DRAW);

      neutralMaskTex = createSolidTexture(128, 128, 165, 110);
      backTex = createSolidTexture(16, 22, 40, 255);

      gl.enable(gl.DEPTH_TEST);
      gl.enable(gl.CULL_FACE);
      gl.cullFace(gl.BACK);

      glCanvas.addEventListener('webglcontextlost', function (e) {
        if (e && e.preventDefault) e.preventDefault();
        useWebGL = false;
        if (fallbackEl) fallbackEl.classList.remove('is-hidden');
      });

      // Preload card back texture
      var backImg = new Image();
      backImg.onload = function () {
        if (gl) {
          backTex = uploadTexture(backImg);
        }
      };
      backImg.src = global.SHANHAI_DATA.CARD_BACK_IMG;

      return true;
    }

    function ensureCardTextures(card) {
      if (!card || !gl) return;
      if (texCache[card.id]) return;
      texCache[card.id] = 'loading';
      var img = new Image();
      img.onload = function () {
        if (!gl) return;
        texCache[card.id] = uploadTexture(img);
        try {
          var mc = buildMaskCanvas(img, card.shader && card.shader.protectCenter);
          maskCache[card.id] = uploadTexture(mc);
        } catch (e) {
          maskCache[card.id] = neutralMaskTex;
        }
      };
      img.src = card.img;
    }

    function resize() {
      if (!wrapEl) return;
      var rect = wrapEl.getBoundingClientRect();
      width = Math.max(260, Math.round(rect.width || global.innerWidth || 360));
      height = Math.max(260, Math.round(rect.height || 400));
      dpr = Math.min(global.devicePixelRatio || 1, 2);

      var canvases = [bgCanvas, glCanvas, fgCanvas];
      for (var i = 0; i < canvases.length; i++) {
        var cv = canvases[i];
        if (!cv) continue;
        cv.width = Math.round(width * dpr);
        cv.height = Math.round(height * dpr);
        cv.style.width = width + 'px';
        cv.style.height = height + 'px';
      }
      if (bgCtx) bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (fgCtx) fgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (gl && useWebGL) {
        gl.viewport(0, 0, Math.round(width * dpr), Math.round(height * dpr));
      }
    }

    function setCard(card) {
      activeCard = card;
      if (card) {
        ensureCardTextures(card);
        if (fallbackEl) {
          var fImg = fallbackEl.querySelector('img');
          if (fImg) fImg.src = card.img;
        }
      }
    }

    function setFlipped(isBack) {
      targetFlipped = !!isBack;
    }

    function setSealState(isSealed, leakRgb) {
      sealMode = !!isSealed;
      if (leakRgb && leakRgb.length === 3) {
        leakColorRgb = leakRgb;
      }
    }

    function setGyroEnabled(flag) {
      gyroEnabled = !!flag;
      if (!gyroEnabled) {
        gyroX = 0;
        gyroY = 0;
        lastGyroTs = 0;
      }
    }

    function feedGyro(frame) {
      if (!gyroEnabled || !frame) return;
      var now = Date.now();
      var dt = lastGyroTs ? Math.min(0.12, (now - lastGyroTs) / 1000) : 0.06;
      lastGyroTs = now;
      var vx = typeof frame.y === 'number' ? frame.y : 0;
      var vy = typeof frame.x === 'number' ? frame.x : 0;
      gyroX = Math.max(-1, Math.min(1, gyroX + vx * dt * 1.55));
      gyroY = Math.max(-1, Math.min(1, gyroY + vy * dt * 1.55));
    }

    function setPointer(active, nx, ny) {
      pointerActive = !!active;
      if (active) {
        ptrTargetX = Math.max(-1, Math.min(1, nx));
        ptrTargetY = Math.max(-1, Math.min(1, ny));
      }
    }

    /* ================= CINEMATIC UNBOX EXPLOSION & REVERSAL FX ================= */
    function triggerSealShatter(isReversal, rarity) {
      var cx = width * 0.5;
      var cy = height * 0.47;
      var count = isReversal ? 64 : (rarity === 'SP' ? 54 : (rarity === 'SSR' ? 42 : 30));
      var colors = isReversal
        ? ['255,232,140', '255,112,72', '255,250,220', '118,242,216']
        : (rarity === 'SP'
          ? ['255,228,132', '242,162,78', '132,238,212']
          : (rarity === 'SSR'
            ? ['255,196,104', '238,108,74', '255,236,182']
            : ['138,228,204', '236,204,132', '178,214,248']));

      for (var i = 0; i < count; i++) {
        var ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
        var spd = (isReversal ? 3.4 : 2.2) + Math.random() * (isReversal ? 8.2 : 5.8);
        shards.push({
          x: cx + (Math.random() - 0.5) * 56,
          y: cy + (Math.random() - 0.5) * 28,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 1.2,
          w: 3 + Math.random() * 6,
          h: 2 + Math.random() * 4,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 0.28,
          life: 1.0,
          decay: 0.013 + Math.random() * 0.014,
          color: colors[i % colors.length]
        });
      }

      rings.push({ x: cx, y: cy, r: 22, maxR: Math.max(width, height) * 0.62, life: 1.0, color: isReversal ? '255,222,120' : colors[0] });
      if (isReversal || rarity === 'SP' || rarity === 'SSR') {
        rings.push({ x: cx, y: cy, r: 6, maxR: Math.max(width, height) * 0.46, life: 1.0, color: '255,244,205' });
      }

      unboxGodRay = isReversal ? 1.35 : (rarity === 'SP' ? 1.15 : (rarity === 'SSR' ? 0.9 : 0.55));
      unboxSpinExtra = Math.PI * (isReversal ? 4.0 : 2.0); // Dramatic 3D 360°/720° spiral reveal!
      unboxSpinVel = 0;
      shakeAmp = isReversal ? 9.5 : (rarity === 'SP' ? 5.5 : 3.0);

      if (isReversal) {
        lightningAlpha = 1.0;
        lightningPts = [];
        var lx = cx + (Math.random() - 0.5) * 30;
        for (var seg = 0; seg <= 10; seg++) {
          lightningPts.push({
            x: lx + (seg === 0 || seg === 10 ? 0 : (Math.random() - 0.5) * 68),
            y: (height * 0.04) + (height * 0.88) * (seg / 10)
          });
        }
      }
    }

    /* ================= LAYER 1: VELVET STUDIO BACKDROP, ASTROLABE & FLOATING SHADOW ================= */
    function drawStudioBg(rotX, rotY, hoverPx) {
      if (!bgCtx) return;
      var sh = activeCard && activeCard.shader;
      var bgCenter = (sh && !targetFlipped) ? sh.studioBg[0] : '#13182a';
      var bgEdge = (sh && !targetFlipped) ? sh.studioBg[1] : '#060811';
      var auraRgb = (sh && !targetFlipped) ? sh.auraRgba : leakColorRgb;

      var cx = width * 0.5;
      var cy = height * 0.47;

      // 1. Velvet studio dark gradient
      var g = bgCtx.createRadialGradient(cx, cy - 18, 20, cx, cy, Math.max(width, height) * 0.72);
      g.addColorStop(0, bgCenter);
      g.addColorStop(0.58, bgEdge);
      g.addColorStop(1, '#04060c');
      bgCtx.fillStyle = g;
      bgCtx.fillRect(0, 0, width, height);

      // 2. Breathing studio halo synced with card tilt
      var breath = 0.78 + 0.22 * Math.sin(elapsed * 2.0);
      var haloX = cx + rotY * 32;
      var haloY = cy - rotX * 24 + hoverPx * 0.6;
      var haloR = Math.min(width, height) * (0.48 + 0.05 * breath);
      var auraG = bgCtx.createRadialGradient(haloX, haloY, 10, haloX, haloY, haloR);
      var aBoost = sealMode ? 0.28 : 0.22;
      auraG.addColorStop(0, 'rgba(' + auraRgb[0] + ',' + auraRgb[1] + ',' + auraRgb[2] + ',' + (aBoost * breath).toFixed(3) + ')');
      auraG.addColorStop(0.55, 'rgba(' + auraRgb[0] + ',' + auraRgb[1] + ',' + auraRgb[2] + ',' + (0.06 * breath).toFixed(3) + ')');
      auraG.addColorStop(1, 'rgba(6,8,16,0)');
      bgCtx.fillStyle = auraG;
      bgCtx.fillRect(0, 0, width, height);

      // 3. Subtle Astrolabe Star-Ring (brighter & spinning faster during Sealed Summon!)
      bgCtx.save();
      bgCtx.translate(cx, cy + hoverPx * 0.35);
      var ringR = Math.min(width, height) * 0.38;
      bgCtx.strokeStyle = 'rgba(' + auraRgb[0] + ',' + auraRgb[1] + ',' + auraRgb[2] + ',' + (sealMode ? '0.26' : '0.09') + ')';
      bgCtx.lineWidth = 1;
      bgCtx.beginPath();
      bgCtx.arc(0, 0, ringR, 0, Math.PI * 2);
      bgCtx.stroke();

      bgCtx.rotate(elapsed * (sealMode ? 0.55 : 0.14));
      bgCtx.setLineDash([4, 9]);
      bgCtx.beginPath();
      bgCtx.arc(0, 0, ringR * 0.86, 0, Math.PI * 2);
      bgCtx.stroke();
      bgCtx.setLineDash([]);

      // 12 zodiac compass ticks
      for (var t = 0; t < 12; t++) {
        var ta = (Math.PI * 2 * t) / 12;
        bgCtx.beginPath();
        bgCtx.moveTo(Math.cos(ta) * ringR * 0.94, Math.sin(ta) * ringR * 0.94);
        bgCtx.lineTo(Math.cos(ta) * ringR * 1.03, Math.sin(ta) * ringR * 1.03);
        bgCtx.stroke();
      }
      bgCtx.restore();

      // 4. Radial Golden God-Rays burst during cinematic reveal
      if (unboxGodRay > 0.01) {
        bgCtx.save();
        bgCtx.translate(cx, cy);
        bgCtx.rotate(elapsed * 0.35);
        var rayCount = 16;
        for (var r = 0; r < rayCount; r++) {
          var ra = (Math.PI * 2 * r) / rayCount;
          bgCtx.beginPath();
          bgCtx.moveTo(0, 0);
          bgCtx.arc(0, 0, Math.max(width, height) * 0.72, ra - 0.045, ra + 0.045);
          bgCtx.closePath();
          bgCtx.fillStyle = 'rgba(255, 224, 136, ' + (0.14 * unboxGodRay).toFixed(3) + ')';
          bgCtx.fill();
        }
        bgCtx.restore();
      }

      // 5. True inverse-offset floating Gaussian drop shadow anchored neatly below card bottom
      if (cardVisible) {
        var aspectNow = width / Math.max(1, height);
        var fitNow = Math.min(0.86, Math.max(0.72, aspectNow * 1.02));
        var cardHalfPx = height * 0.5 * (fitNow / 1.137);
        var shadowY = Math.min(height - 16, cy + cardHalfPx + 22);
        var shadowX = cx - rotY * 42;
        var heightRatio = 1.0 - (hoverPx / 26); // higher float -> smaller, softer shadow
        var rx = Math.min(width * 0.28, 112) * (0.86 + 0.14 * heightRatio);
        var ry = 15 * (0.85 + 0.15 * heightRatio);
        bgCtx.save();
        bgCtx.translate(shadowX, shadowY);
        bgCtx.scale(1, ry / rx);
        var sg = bgCtx.createRadialGradient(0, 0, 2, 0, 0, rx);
        sg.addColorStop(0, 'rgba(0, 0, 0, ' + (0.58 * heightRatio).toFixed(3) + ')');
        sg.addColorStop(0.55, 'rgba(0, 0, 0, ' + (0.24 * heightRatio).toFixed(3) + ')');
        sg.addColorStop(1, 'rgba(0, 0, 0, 0)');
        bgCtx.fillStyle = sg;
        bgCtx.beginPath();
        bgCtx.arc(0, 0, rx, 0, Math.PI * 2);
        bgCtx.fill();
        bgCtx.restore();
      }

      // 6. Distant back-layer stardust (periodic gentle motion)
      for (var i = 0; i < backParticles.length; i++) {
        var p = backParticles[i];
        var px = ((p.x + Math.sin(elapsed * p.speed + p.phase) * 0.025 + 1) % 1) * width;
        var py = ((p.y - elapsed * p.speed * 0.018 + 10) % 1) * height;
        var alpha = (0.18 + 0.24 * (0.5 + 0.5 * Math.sin(elapsed * 2.1 + p.phase)));
        bgCtx.beginPath();
        bgCtx.arc(px, py, p.r, 0, Math.PI * 2);
        bgCtx.fillStyle = p.warm
          ? 'rgba(246, 212, 134, ' + alpha.toFixed(3) + ')'
          : 'rgba(' + auraRgb[0] + ',' + auraRgb[1] + ',' + auraRgb[2] + ',' + (alpha * 0.85).toFixed(3) + ')';
        bgCtx.fill();
      }
    }

    /* ================= LAYER 2: 3D WEBGL EXTRUDED METALLIC TAROT CARD ================= */
    function bindAndDrawBuffer(buf, vertCount, tex, maskTex, isBackFlag) {
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      var stride = 9 * 4;
      gl.enableVertexAttribArray(locs.aPos);
      gl.vertexAttribPointer(locs.aPos, 3, gl.FLOAT, false, stride, 0);
      gl.enableVertexAttribArray(locs.aNorm);
      gl.vertexAttribPointer(locs.aNorm, 3, gl.FLOAT, false, stride, 3 * 4);
      gl.enableVertexAttribArray(locs.aUv);
      gl.vertexAttribPointer(locs.aUv, 2, gl.FLOAT, false, stride, 6 * 4);
      gl.enableVertexAttribArray(locs.aSide);
      gl.vertexAttribPointer(locs.aSide, 1, gl.FLOAT, false, stride, 8 * 4);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tex || backTex);
      gl.uniform1i(locs.uArtTex, 0);

      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, maskTex || neutralMaskTex);
      gl.uniform1i(locs.uMaskTex, 1);

      gl.uniform1f(locs.uIsBack, isBackFlag);
      gl.drawArrays(gl.TRIANGLES, 0, vertCount);
    }

    function drawWebGLCard(rotX, rotY, rotZ, hoverWorldY, shakeX, shakeY) {
      if (!useWebGL || !gl || !prog || !mesh) return;
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      if (!cardVisible) return;
      gl.useProgram(prog);

      var aspect = width / Math.max(1, height);
      var proj = mat4Perspective(34 * Math.PI / 180, aspect, 0.1, 20.0);

      // Keep generous studio margins so card + metallic edge + starflares never clip on any frame
      var fitScale = Math.min(0.86, Math.max(0.72, aspect * 1.02));
      var camZ = -3.72;

      var model = mat4Identity();
      model = mat4Multiply(model, mat4Translate(shakeX * 0.008, hoverWorldY + 0.02 + shakeY * 0.008, 0));
      model = mat4Multiply(model, mat4RotateZ(rotZ));
      model = mat4Multiply(model, mat4RotateY(rotY + curFlipRad + unboxSpinExtra));
      model = mat4Multiply(model, mat4RotateX(rotX));
      model = mat4Multiply(model, mat4Scale(fitScale));

      var view = mat4Translate(0, 0, camZ);
      var mvp = mat4Multiply(proj, mat4Multiply(view, model));
      currentMvp = mvp;

      var sh = activeCard && activeCard.shader;
      var meta = activeCard ? global.SHANHAI_DATA.RARITY_META[activeCard.rarity] : global.SHANHAI_DATA.RARITY_META.SP;
      var metal = (sh && sh.metalColor) ? sh.metalColor : [0.95, 0.78, 0.42];
      var ptype = (sh && typeof sh.patternType === 'number') ? sh.patternType : 0;
      var foilStr = meta ? meta.foilStrength : 0.8;

      gl.uniformMatrix4fv(locs.uMvp, false, new Float32Array(mvp));
      gl.uniformMatrix4fv(locs.uModel, false, new Float32Array(model));
      gl.uniform1f(locs.uTime, elapsed);
      gl.uniform1f(locs.uFoilStrength, foilStr);
      gl.uniform1f(locs.uPatternType, ptype);
      gl.uniform2f(locs.uTilt, curTiltX, curTiltY);
      gl.uniform3f(locs.uMetalColor, metal[0], metal[1], metal[2]);
      gl.uniform3f(locs.uLeakColor, leakColorRgb[0] / 255, leakColorRgb[1] / 255, leakColorRgb[2] / 255);
      gl.uniform1f(locs.uSealPulse, sealMode ? (0.58 + 0.42 * Math.sin(elapsed * 4.2)) : 0.0);

      var frontTex = (activeCard && texCache[activeCard.id] && texCache[activeCard.id] !== 'loading')
        ? texCache[activeCard.id]
        : backTex;
      var frontMask = (activeCard && maskCache[activeCard.id]) ? maskCache[activeCard.id] : neutralMaskTex;

      bindAndDrawBuffer(frontBuf, mesh.front.length / 9, frontTex, frontMask, 0.0);
      bindAndDrawBuffer(backBuf, mesh.back.length / 9, backTex, neutralMaskTex, 1.0);
      bindAndDrawBuffer(sideBuf, mesh.side.length / 9, backTex, neutralMaskTex, 0.0);
    }

    /* ================= LAYER 3: ANCHORED 4-POINT STARFLARES, BOKEH & UNBOX VFX ================= */
    function drawStarflare(ctx, x, y, size, alpha, rgb) {
      if (alpha < 0.04) return;
      ctx.save();
      ctx.translate(x, y);
      ctx.globalCompositeOperation = 'lighter';

      // Soft core glow
      var cg = ctx.createRadialGradient(0, 0, 0, 0, 0, size * 0.75);
      cg.addColorStop(0, 'rgba(255, 252, 236, ' + (alpha * 0.92).toFixed(3) + ')');
      cg.addColorStop(0.4, 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',' + (alpha * 0.42).toFixed(3) + ')');
      cg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.75, 0, Math.PI * 2);
      ctx.fill();

      // Razor-fine 4-point cross spikes
      ctx.strokeStyle = 'rgba(255, 250, 230, ' + (alpha * 0.95).toFixed(3) + ')';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-size, 0); ctx.lineTo(size, 0);
      ctx.moveTo(0, -size * 1.15); ctx.lineTo(0, size * 1.15);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',' + (alpha * 0.55).toFixed(3) + ')';
      ctx.lineWidth = 0.8;
      var diag = size * 0.42;
      ctx.beginPath();
      ctx.moveTo(-diag, -diag); ctx.lineTo(diag, diag);
      ctx.moveTo(diag, -diag); ctx.lineTo(-diag, diag);
      ctx.stroke();
      ctx.restore();
    }

    function drawStudioFg() {
      if (!fgCtx) return;
      fgCtx.clearRect(0, 0, width, height);

      var sh = activeCard && activeCard.shader;
      var auraRgb = (sh && !targetFlipped) ? sh.auraRgba : leakColorRgb;

      // 1. Anchored 4-point cross starflares projected onto rotating 3D card surface
      var frontVisible = cardVisible && Math.abs(curFlipRad) < 0.48 && unboxSpinExtra < 0.4 && activeCard && sh && sh.anchors;
      if (frontVisible && useWebGL && mesh) {
        var sweepCenter = curTiltX * 0.72 - curTiltY * 0.42 + Math.sin(elapsed * 1.1) * 0.16;
        for (var a = 0; a < sh.anchors.length; a++) {
          var uv = sh.anchors[a];
          var diagPos = (uv[0] - 0.5) * 0.85 + (uv[1] - 0.5) * 0.55;
          var dist = Math.abs(diagPos - sweepCenter);
          var intensity = Math.exp(-dist * dist * 16.0);
          var twinkle = intensity * (0.75 + 0.25 * Math.sin(elapsed * 4.5 + a * 1.7));
          if (twinkle > 0.12) {
            var lx = (uv[0] - 0.5) * 2 * mesh.halfW;
            var ly = (0.5 - uv[1]) * 2 * mesh.halfH;
            var pt = projectPoint(currentMvp, lx, ly, mesh.halfD + 0.008, width, height);
            drawStarflare(fgCtx, pt.x, pt.y, 11 + twinkle * 11, twinkle * 0.9, auraRgb);
          }
        }
      }

      // 2. Foreground soft-bokeh particles drifting in front of card edges
      for (var fp = 0; fp < frontParticles.length; fp++) {
        var f = frontParticles[fp];
        var fx = ((f.x + Math.cos(elapsed * f.speed + f.phase) * 0.03 + 1) % 1) * width;
        var fy = ((f.y - elapsed * f.speed * 0.025 + 10) % 1) * height;
        var fa = 0.14 + 0.20 * (0.5 + 0.5 * Math.sin(elapsed * 1.6 + f.phase));
        var bg = fgCtx.createRadialGradient(fx, fy, 0, fx, fy, f.r * 2.2);
        bg.addColorStop(0, 'rgba(255, 232, 168, ' + fa.toFixed(3) + ')');
        bg.addColorStop(1, 'rgba(255, 232, 168, 0)');
        fgCtx.fillStyle = bg;
        fgCtx.beginPath();
        fgCtx.arc(fx, fy, f.r * 2.2, 0, Math.PI * 2);
        fgCtx.fill();
      }

      // 3. Shockwave Rings
      for (var ri = rings.length - 1; ri >= 0; ri--) {
        var rg = rings[ri];
        rg.r += (rg.maxR - rg.r) * 0.12;
        rg.life -= 0.032;
        if (rg.life <= 0) {
          rings.splice(ri, 1);
          continue;
        }
        fgCtx.save();
        fgCtx.beginPath();
        fgCtx.arc(rg.x, rg.y, rg.r, 0, Math.PI * 2);
        fgCtx.strokeStyle = 'rgba(' + rg.color + ',' + (rg.life * 0.85).toFixed(3) + ')';
        fgCtx.lineWidth = 1.5 + rg.life * 4.5;
        fgCtx.stroke();
        fgCtx.restore();
      }

      // 4. Crimson-Gold Reversal Lightning Fissure
      if (lightningAlpha > 0.02 && lightningPts.length > 1) {
        fgCtx.save();
        fgCtx.globalCompositeOperation = 'lighter';
        fgCtx.beginPath();
        fgCtx.moveTo(lightningPts[0].x, lightningPts[0].y);
        for (var li = 1; li < lightningPts.length; li++) {
          fgCtx.lineTo(lightningPts[li].x, lightningPts[li].y);
        }
        fgCtx.strokeStyle = 'rgba(255, 198, 92, ' + (lightningAlpha * 0.55).toFixed(3) + ')';
        fgCtx.lineWidth = 12;
        fgCtx.stroke();
        fgCtx.strokeStyle = 'rgba(255, 250, 232, ' + lightningAlpha.toFixed(3) + ')';
        fgCtx.lineWidth = 3;
        fgCtx.stroke();
        fgCtx.restore();
      }

      // 5. Shattered Gold & Cinnabar Seal Shards
      for (var si = shards.length - 1; si >= 0; si--) {
        var s = shards[si];
        s.x += s.vx;
        s.y += s.vy;
        s.vx *= 0.96;
        s.vy = s.vy * 0.96 + 0.08;
        s.rot += s.vrot;
        s.life -= s.decay;
        if (s.life <= 0) {
          shards.splice(si, 1);
          continue;
        }
        fgCtx.save();
        fgCtx.translate(s.x, s.y);
        fgCtx.rotate(s.rot);
        fgCtx.fillStyle = 'rgba(' + s.color + ',' + s.life.toFixed(3) + ')';
        fgCtx.fillRect(-s.w * 0.5, -s.h * 0.5, s.w, s.h);
        fgCtx.restore();
      }
    }

    /* ================= MAIN 60FPS ANIMATION LOOP ================= */
    function tick(ts) {
      rafId = global.requestAnimationFrame(tick);
      if (paused || document.hidden) return;
      var dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
      lastTs = ts;
      elapsed += dt;

      // Gyro exponential spring recentering
      if (gyroEnabled) {
        var decay = Math.pow(0.26, dt);
        gyroX *= decay;
        gyroY *= decay;
      }

      // Unified orbital tarot float phase (smooth ±17.5° Y, ±10.5° X, ±2° Z)
      var theta = elapsed * 2.15;
      var orbitX = Math.sin(theta) * 0.72;
      var orbitY = Math.cos(theta * 0.85 + 0.6) * 0.65;

      var tx = pointerActive ? ptrTargetX : (gyroEnabled ? Math.max(-1, Math.min(1, gyroX + orbitX * 0.35)) : orbitX);
      var ty = pointerActive ? ptrTargetY : (gyroEnabled ? Math.max(-1, Math.min(1, gyroY + orbitY * 0.35)) : orbitY);

      var ease = 1 - Math.pow(0.0007, dt);
      curTiltX += (tx - curTiltX) * ease;
      curTiltY += (ty - curTiltY) * ease;

      // Smooth 3D card flip interpolation
      var flipDest = targetFlipped ? Math.PI : 0;
      curFlipRad += (flipDest - curFlipRad) * (1 - Math.pow(0.0003, dt));

      // Cinematic unbox decay
      if (unboxSpinExtra > 0.001) {
        unboxSpinExtra *= Math.pow(0.012, dt);
        if (unboxSpinExtra < 0.005) unboxSpinExtra = 0;
      }
      if (unboxGodRay > 0.001) {
        unboxGodRay = Math.max(0, unboxGodRay - dt * 0.82);
      }
      if (lightningAlpha > 0.001) {
        lightningAlpha = Math.max(0, lightningAlpha - dt * 2.4);
      }
      if (shakeAmp > 0.05) {
        shakeAmp *= Math.pow(0.015, dt);
      } else {
        shakeAmp = 0;
      }

      var rotY = curTiltX * (17.5 * Math.PI / 180);
      var rotX = curTiltY * (10.5 * Math.PI / 180);
      var rotZ = Math.sin(theta + 1.1) * (2.0 * Math.PI / 180);
      var hoverWorldY = Math.sin(theta * 0.9) * 0.038;
      var hoverPx = -hoverWorldY * 180;
      var shakeX = shakeAmp ? (Math.random() - 0.5) * 2 * shakeAmp : 0;
      var shakeY = shakeAmp ? (Math.random() - 0.5) * 2 * shakeAmp : 0;

      drawStudioBg(rotX, rotY, hoverPx);
      drawWebGLCard(rotX, rotY, rotZ, hoverWorldY, shakeX, shakeY);
      drawStudioFg();
    }

    useWebGL = initWebGL();
    if (!useWebGL && fallbackEl) {
      fallbackEl.classList.remove('is-hidden');
    }
    resize();
    global.addEventListener('resize', resize);
    rafId = global.requestAnimationFrame(tick);

    return {
      resize: resize,
      setCard: setCard,
      setFlipped: setFlipped,
      setCardVisible: function (v) {
        cardVisible = !!v;
        if (!useWebGL && fallbackEl) {
          if (cardVisible) fallbackEl.classList.remove('is-hidden');
          else fallbackEl.classList.add('is-hidden');
        }
      },
      getCardScreenRect: function () {
        if (!wrapEl) return { x: 180, y: 260, w: 220, h: 293 };
        var r = wrapEl.getBoundingClientRect();
        var aspectNow = width / Math.max(1, height);
        var fitNow = Math.min(0.86, Math.max(0.72, aspectNow * 1.02));
        var cardH = height * (fitNow / 1.137);
        var cardW = cardH * 0.75;
        return {
          cx: r.left + r.width * 0.5,
          cy: r.top + r.height * 0.48,
          w: cardW,
          h: cardH
        };
      },
      setSealState: setSealState,
      setGyroEnabled: setGyroEnabled,
      feedGyro: feedGyro,
      setPointer: setPointer,
      triggerSealShatter: triggerSealShatter,
      setPaused: function (p) { paused = !!p; },
      isWebGL: function () { return useWebGL; }
    };
  }

  global.TarotWebGL = {
    createStage: createTarotStage
  };
})(window);
