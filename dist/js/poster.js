(function (global) {
  'use strict';

  function loadImage(src) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = function (err) { reject(err); };
      img.src = src;
    });
  }

  function drawRoundRect(ctx, x, y, w, h, r) {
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

  function wrapChineseText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
    var chars = text.split('');
    var line = '';
    var lines = [];
    for (var i = 0; i < chars.length; i++) {
      var test = line + chars[i];
      if (ctx.measureText(test).width > maxWidth && line.length > 0) {
        lines.push(line);
        line = chars[i];
        if (lines.length >= maxLines) break;
      } else {
        line = test;
      }
    }
    if (line && lines.length < maxLines) {
      lines.push(line);
    }
    for (var j = 0; j < lines.length; j++) {
      ctx.fillText(lines[j], x, y + j * lineHeight);
    }
    return lines.length;
  }

  function drawCornerOrnament(ctx, x, y, dx, dy) {
    ctx.save();
    ctx.strokeStyle = 'rgba(232, 194, 118, 0.72)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y + dy * 22);
    ctx.lineTo(x, y);
    ctx.lineTo(x + dx * 22, y);
    ctx.moveTo(x + dx * 6, y + dy * 14);
    ctx.lineTo(x + dx * 6, y + dy * 6);
    ctx.lineTo(x + dx * 14, y + dy * 6);
    ctx.stroke();
    ctx.restore();
  }

  function drawPosterFrame(ctx, W, H, auraGlow) {
    var bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, '#0b101d');
    bgGrad.addColorStop(0.48, '#131d32');
    bgGrad.addColorStop(1, '#080c16');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    var aura = ctx.createRadialGradient(W * 0.5, 400, 40, W * 0.5, 400, 390);
    aura.addColorStop(0, auraGlow || 'rgba(235, 190, 102, 0.34)');
    aura.addColorStop(1, 'rgba(11, 16, 29, 0)');
    ctx.fillStyle = aura;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = 'rgba(232, 194, 118, 0.45)';
    ctx.lineWidth = 2;
    ctx.strokeRect(24, 24, W - 48, H - 48);
    ctx.strokeStyle = 'rgba(232, 194, 118, 0.18)';
    ctx.lineWidth = 1;
    ctx.strokeRect(34, 34, W - 68, H - 68);

    drawCornerOrnament(ctx, 42, 42, 1, 1);
    drawCornerOrnament(ctx, W - 42, 42, -1, 1);
    drawCornerOrnament(ctx, 42, H - 42, 1, -1);
    drawCornerOrnament(ctx, W - 42, H - 42, -1, -1);
  }

  /* ================= TEMPLATE 1: 鎏金单卡典籍签 ================= */
  async function renderCollectorPoster(card, stats) {
    var W = 720;
    var H = 1080;
    var canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    var ctx = canvas.getContext('2d');

    var rarityMeta = global.SHANHAI_DATA.RARITY_META[card.rarity];
    drawPosterFrame(ctx, W, H, card.accentGlow);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#f2d394';
    ctx.font = 'bold 34px "Songti SC", "STSong", "Noto Serif SC", Georgia, serif';
    ctx.fillText('山 海 鎏 金 录', W * 0.5, 82);

    ctx.fillStyle = 'rgba(218, 200, 162, 0.84)';
    ctx.font = '18px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    var rankPrefix = stats.rankTitle ? (stats.rankTitle + ' · ') : '';
    var collectorTitle = rankPrefix + (stats.isFollower ? '天命秘境藏家' : '上古全息神兽签');
    ctx.fillText(collectorTitle, W * 0.5, 112);

    var artW = 456;
    var artH = 608;
    var artX = (W - artW) * 0.5;
    var artY = 136;

    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
    ctx.shadowBlur = 32;
    ctx.shadowOffsetY = 16;
    drawRoundRect(ctx, artX, artY, artW, artH, 20);
    ctx.fillStyle = '#0f1626';
    ctx.fill();
    ctx.restore();

    try {
      var img = await loadImage(card.img);
      ctx.save();
      drawRoundRect(ctx, artX, artY, artW, artH, 20);
      ctx.clip();
      ctx.drawImage(img, artX, artY, artW, artH);

      var sheen = ctx.createLinearGradient(artX, artY, artX + artW, artY + artH);
      sheen.addColorStop(0, 'rgba(255, 232, 168, 0.14)');
      sheen.addColorStop(0.32, 'rgba(130, 235, 215, 0.08)');
      sheen.addColorStop(0.55, 'rgba(255, 255, 255, 0.03)');
      sheen.addColorStop(0.78, 'rgba(255, 190, 120, 0.12)');
      sheen.addColorStop(1, 'rgba(10, 14, 24, 0.35)');
      ctx.fillStyle = sheen;
      ctx.fillRect(artX, artY, artW, artH);

      var footGrad = ctx.createLinearGradient(0, artY + artH - 180, 0, artY + artH);
      footGrad.addColorStop(0, 'rgba(8, 12, 22, 0)');
      footGrad.addColorStop(0.55, 'rgba(8, 12, 22, 0.68)');
      footGrad.addColorStop(1, 'rgba(8, 12, 22, 0.92)');
      ctx.fillStyle = footGrad;
      ctx.fillRect(artX, artY + artH - 180, artW, 180);
      ctx.restore();
    } catch (e) {}

    ctx.save();
    drawRoundRect(ctx, artX, artY, artW, artH, 20);
    ctx.strokeStyle = rarityMeta.color;
    ctx.lineWidth = 3.5;
    ctx.stroke();

    drawRoundRect(ctx, artX + 9, artY + 9, artW - 18, artH - 18, 14);
    ctx.strokeStyle = 'rgba(245, 217, 148, 0.42)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();

    // Rarity pill
    ctx.save();
    drawRoundRect(ctx, artX + 20, artY + 20, 134, 38, 19);
    ctx.fillStyle = 'rgba(14, 19, 32, 0.84)';
    ctx.fill();
    ctx.strokeStyle = rarityMeta.color;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = rarityMeta.color;
    ctx.font = 'bold 18px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.fillText(rarityMeta.shortLabel, artX + 87, artY + 45);
    ctx.restore();

    // Destiny guardian badge if this is the user's destiny beast
    if (stats.destinyCardId && stats.destinyCardId === card.id) {
      ctx.save();
      drawRoundRect(ctx, artX + 20, artY + 66, 134, 30, 15);
      ctx.fillStyle = 'rgba(182, 46, 34, 0.9)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 226, 156, 0.78)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fff3d6';
      ctx.font = 'bold 14px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
      ctx.fillText('✦ 本命守护兽', artX + 87, artY + 86);
      ctx.restore();
    }

    // Seal number
    ctx.save();
    drawRoundRect(ctx, artX + artW - 60, artY + 20, 38, 38, 6);
    ctx.fillStyle = 'rgba(176, 44, 34, 0.92)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 220, 175, 0.72)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = '#fff3e2';
    ctx.font = 'bold 17px "Songti SC", "STSong", serif';
    ctx.textAlign = 'center';
    ctx.fillText(card.no, artX + artW - 41, artY + 45);
    ctx.restore();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff5df';
    ctx.font = 'bold 42px "Songti SC", "STSong", "Noto Serif SC", Georgia, serif';
    ctx.fillText(card.name, W * 0.5, artY + artH - 54);

    ctx.fillStyle = '#e8c987';
    ctx.font = '20px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.fillText(card.epithet, W * 0.5, artY + artH - 22);

    var boxX = 64;
    var boxY = 770;
    var boxW = W - 128;
    var boxH = 198;

    drawRoundRect(ctx, boxX, boxY, boxW, boxH, 16);
    ctx.fillStyle = 'rgba(20, 29, 48, 0.86)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(232, 194, 118, 0.34)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#f8d78b';
    ctx.font = 'bold 21px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.fillText(card.blessing, W * 0.5, boxY + 42);

    ctx.fillStyle = 'rgba(226, 214, 190, 0.92)';
    ctx.font = '19px "Songti SC", "STSong", "Noto Serif SC", serif';
    wrapChineseText(ctx, '「' + card.quote + '」', W * 0.5, boxY + 86, boxW - 56, 30, 2);

    ctx.fillStyle = 'rgba(182, 174, 158, 0.78)';
    ctx.font = '16px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.fillText('—— ' + card.chapter + ' · ' + card.location, W * 0.5, boxY + 168);

    ctx.fillStyle = 'rgba(236, 206, 146, 0.88)';
    ctx.font = '18px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.fillText(
      '山海图鉴 ' + stats.ownedCount + ' / ' + stats.totalCount + '  ·  欧气评级 ' + (stats.luckGrade || '待测'),
      W * 0.5,
      1008
    );

    ctx.fillStyle = 'rgba(162, 168, 186, 0.68)';
    ctx.font = '15px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.fillText('在小红书打开「山海鎏金录」小工具 · 测你的本命山海神兽', W * 0.5, 1038);

    return canvas.toDataURL('image/png');
  }

  /* ================= TEMPLATE 2: 我的山海欧气挑战战报 (评论区 PK 神器) ================= */
  async function renderBattleReportPoster(focusCard, stats) {
    var W = 720;
    var H = 1080;
    var canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    var ctx = canvas.getContext('2d');

    var DATA = global.SHANHAI_DATA;
    var luck = stats.luck || { grade: 'S', title: '祥瑞护体藏家', beatPct: 86, hook: '快来评论区晒出你的本命神兽！' };
    drawPosterFrame(ctx, W, H, 'rgba(246, 184, 86, 0.36)');

    // Header
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe5a3';
    ctx.font = 'bold 34px "Songti SC", "STSong", "Noto Serif SC", Georgia, serif';
    ctx.fillText('山海鎏金录 · 欧气鉴定战报', W * 0.5, 84);

    ctx.fillStyle = '#7ee8ce';
    ctx.font = 'bold 18px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.fillText(
      '藏家品级：' + (stats.rankTitle || '初入山海') + (stats.isFollower ? '  ✦ 天命秘境认证' : ''),
      W * 0.5,
      116
    );

    // Hero Top Card Row: Left = Destiny Beast Art, Right = Luck Medal + Stats
    var panelX = 56;
    var panelY = 142;
    var panelW = W - 112;
    var panelH = 342;

    drawRoundRect(ctx, panelX, panelY, panelW, panelH, 18);
    ctx.fillStyle = 'rgba(18, 26, 44, 0.88)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(240, 202, 126, 0.42)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Left hero card art
    var cX = panelX + 20;
    var cY = panelY + 20;
    var cW = 226;
    var cH = 302;
    try {
      var heroImg = await loadImage(focusCard.img);
      ctx.save();
      drawRoundRect(ctx, cX, cY, cW, cH, 14);
      ctx.clip();
      ctx.drawImage(heroImg, cX, cY, cW, cH);
      var grad = ctx.createLinearGradient(0, cY + cH - 86, 0, cY + cH);
      grad.addColorStop(0, 'rgba(8,12,22,0)');
      grad.addColorStop(1, 'rgba(8,12,22,0.92)');
      ctx.fillStyle = grad;
      ctx.fillRect(cX, cY + cH - 86, cW, 86);
      ctx.restore();
    } catch (e) {}

    ctx.save();
    drawRoundRect(ctx, cX, cY, cW, cH, 14);
    ctx.strokeStyle = DATA.RARITY_META[focusCard.rarity].color;
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.restore();

    // Badge on hero art
    drawRoundRect(ctx, cX + 10, cY + 10, 108, 28, 14);
    ctx.fillStyle = 'rgba(176, 44, 34, 0.92)';
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff4de';
    ctx.font = 'bold 13px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.fillText(stats.destinyCardId ? '✦ 本命守护兽' : '✦ 镇馆神兽', cX + 64, cY + 29);

    ctx.fillStyle = '#fff4dd';
    ctx.font = 'bold 26px "Songti SC", "STSong", serif';
    ctx.fillText(focusCard.name, cX + cW * 0.5, cY + cH - 34);
    ctx.fillStyle = '#e8c987';
    ctx.font = '14px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.fillText(DATA.RARITY_META[focusCard.rarity].shortLabel, cX + cW * 0.5, cY + cH - 12);

    // Right column: Big Luck Grade + 4 Stat Cards
    var rX = cX + cW + 24;
    var rW = panelX + panelW - rX - 20;

    // Big grade badge
    drawRoundRect(ctx, rX, cY, rW, 118, 14);
    var gGrad = ctx.createLinearGradient(rX, cY, rX + rW, cY + 118);
    gGrad.addColorStop(0, 'rgba(204, 136, 42, 0.28)');
    gGrad.addColorStop(1, 'rgba(201, 68, 51, 0.22)');
    ctx.fillStyle = gGrad;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 224, 148, 0.55)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd97a';
    ctx.font = 'bold 46px "Songti SC", "STSong", Georgia, serif';
    ctx.fillText(luck.grade, rX + rW * 0.5, cY + 56);

    ctx.fillStyle = '#fff3d6';
    ctx.font = 'bold 18px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.fillText(luck.title, rX + rW * 0.5, cY + 86);

    ctx.fillStyle = '#7ee8ce';
    ctx.font = '14px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.fillText('欧气超越 ' + luck.beatPct + '% 山海藏家', rX + rW * 0.5, cY + 108);

    // 2x2 Stat grid
    var statItems = [
      { label: '图鉴收录', val: stats.ownedCount + ' / ' + stats.totalCount },
      { label: '累计祈福', val: stats.totalDraws + ' 抽' },
      { label: '金光逆转', val: (stats.reversalCount || 0) + ' 次' },
      { label: '白泽答对', val: (stats.quizCorrect || 0) + ' 题' }
    ];
    var cellW = (rW - 12) * 0.5;
    var cellH = 78;
    for (var s = 0; s < statItems.length; s++) {
      var col = s % 2;
      var row = Math.floor(s / 2);
      var sx = rX + col * (cellW + 12);
      var sy = cY + 134 + row * (cellH + 12);
      drawRoundRect(ctx, sx, sy, cellW, cellH, 12);
      ctx.fillStyle = 'rgba(11, 16, 28, 0.78)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(232, 194, 118, 0.24)';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffe5a3';
      ctx.font = 'bold 24px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
      ctx.fillText(statItems[s].val, sx + cellW * 0.5, sy + 38);

      ctx.fillStyle = '#b4b0a2';
      ctx.font = '14px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
      ctx.fillText(statItems[s].label, sx + cellW * 0.5, sy + 64);
    }

    // Middle Section: 5x4 Museum Plaque Wall for all 20 Shan Hai Beasts!
    ctx.textAlign = 'left';
    ctx.fillStyle = '#f2d394';
    ctx.font = 'bold 20px "Songti SC", "STSong", serif';
    ctx.fillText('✦ 我的廿兽山海图鉴墙 (' + stats.ownedCount + '/' + DATA.CARDS.length + ')', panelX, 514);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#9aa3b6';
    ctx.font = '14px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.fillText('亮起为已收录神兽', panelX + panelW, 514);

    var cols = 5;
    var gapX = 9;
    var gapY = 9;
    var tileW = Math.floor((panelW - gapX * (cols - 1)) / cols); // ~114px
    var tileH = 82;
    var gridStartY = 528;

    for (var idx = 0; idx < DATA.CARDS.length; idx++) {
      var cardItem = DATA.CARDS[idx];
      var tCol = idx % cols;
      var tRow = Math.floor(idx / cols);
      var tx = panelX + tCol * (tileW + gapX);
      var ty = gridStartY + tRow * (tileH + gapY);
      var isOwned = !!(stats.ownedMap && stats.ownedMap[cardItem.id] > 0);
      var rColor = DATA.RARITY_META[cardItem.rarity].color;

      // Plaque box
      drawRoundRect(ctx, tx, ty, tileW, tileH, 10);
      ctx.fillStyle = isOwned ? 'rgba(20, 30, 52, 0.92)' : 'rgba(12, 18, 32, 0.72)';
      ctx.fill();
      ctx.strokeStyle = isOwned ? rColor : 'rgba(130, 142, 168, 0.22)';
      ctx.lineWidth = isOwned ? 1.6 : 1;
      ctx.stroke();

      // Left crisp 3:4 mini portrait (48 x 64)
      var pX = tx + 7;
      var pY = ty + 9;
      var pW = 48;
      var pH = 64;
      try {
        var tImg = await loadImage(cardItem.img);
        ctx.save();
        drawRoundRect(ctx, pX, pY, pW, pH, 6);
        ctx.clip();
        if (!isOwned) {
          ctx.globalAlpha = 0.22;
        }
        ctx.drawImage(tImg, pX, pY, pW, pH);
        ctx.restore();
      } catch (e2) {}

      ctx.save();
      drawRoundRect(ctx, pX, pY, pW, pH, 6);
      ctx.strokeStyle = isOwned ? 'rgba(255, 224, 150, 0.45)' : 'rgba(130, 142, 168, 0.2)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();

      if (!isOwned) {
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(232, 194, 118, 0.72)';
        ctx.font = 'bold 20px "Songti SC", serif';
        ctx.fillText('？', pX + pW * 0.5, pY + pH * 0.62);
      }

      // Right text column: rarity pill + short beast name
      var textX = pX + pW + 7;
      ctx.textAlign = 'left';
      ctx.fillStyle = isOwned ? rColor : '#6e788e';
      ctx.font = 'bold 11px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
      ctx.fillText(cardItem.rarity + ' · ' + cardItem.no, textX, ty + 28);

      var shortName = cardItem.name.length > 4 ? cardItem.name.slice(0, 4) : cardItem.name;
      ctx.fillStyle = isOwned ? '#f8efd8' : '#6c7488';
      ctx.font = 'bold 13px "Songti SC", "STSong", serif';
      if (isOwned) {
        if (shortName.length <= 3) {
          ctx.fillText(shortName, textX, ty + 52);
        } else {
          ctx.fillText(shortName.slice(0, 2), textX, ty + 48);
          ctx.fillText(shortName.slice(2), textX, ty + 65);
        }
      } else {
        ctx.fillText('未结缘', textX, ty + 54);
      }
    }

    // Viral Challenge Hook Box
    var hookY = 900;
    drawRoundRect(ctx, panelX, hookY, panelW, 88, 14);
    ctx.fillStyle = 'rgba(201, 68, 51, 0.16)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(242, 206, 134, 0.44)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe6a8';
    ctx.font = 'bold 20px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    wrapChineseText(ctx, luck.hook, W * 0.5, hookY + 38, panelW - 40, 28, 2);

    ctx.fillStyle = 'rgba(182, 188, 204, 0.78)';
    ctx.font = '15px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.fillText('在小红书打开「山海鎏金录」小工具 · 评论区晒战报一决欧气', W * 0.5, 1028);

    return canvas.toDataURL('image/png');
  }

  global.PosterMaker = {
    renderCollectorPoster: renderCollectorPoster,
    renderBattleReportPoster: renderBattleReportPoster
  };
})(window);
