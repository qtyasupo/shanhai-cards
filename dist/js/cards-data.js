(function (global) {
  'use strict';

  var RARITY_META = {
    SP: {
      code: 'SP',
      label: '传世秘藏',
      shortLabel: 'SP · 秘藏',
      color: '#ffd97a',
      badgeBg: 'linear-gradient(135deg, #c9892b 0%, #fff0a8 48%, #c97c24 100%)',
      badgeText: '#231304',
      foilClass: 'foil-sp',
      spiritValue: 60,
      vibrate: 'heavy',
      foilStrength: 1.0,
      leakColor: [255, 214, 112]
    },
    SSR: {
      code: 'SSR',
      label: '镇世神兽',
      shortLabel: 'SSR · 镇世',
      color: '#ff9d6e',
      badgeBg: 'linear-gradient(135deg, #b83b28 0%, #f5b963 52%, #a62c21 100%)',
      badgeText: '#fff8ec',
      foilClass: 'foil-ssr',
      spiritValue: 35,
      vibrate: 'heavy',
      foilStrength: 0.86,
      leakColor: [255, 148, 86]
    },
    SR: {
      code: 'SR',
      label: '灵山瑞兽',
      shortLabel: 'SR · 瑞兽',
      color: '#7fe3c9',
      badgeBg: 'linear-gradient(135deg, #1b6f6a 0%, #6fd4bc 55%, #165458 100%)',
      badgeText: '#f4fffc',
      foilClass: 'foil-sr',
      spiritValue: 20,
      vibrate: 'medium',
      foilStrength: 0.68,
      leakColor: [96, 224, 196]
    },
    R: {
      code: 'R',
      label: '上古灵萌',
      shortLabel: 'R · 灵萌',
      color: '#c4d8f2',
      badgeBg: 'linear-gradient(135deg, #2d4b73 0%, #7da4cf 55%, #233c5d 100%)',
      badgeText: '#f5f9ff',
      foilClass: 'foil-r',
      spiritValue: 12,
      vibrate: 'light',
      foilStrength: 0.50,
      leakColor: [132, 184, 245]
    }
  };

  /* patternType: 0=星轨Cosmos, 1=放射日冕, 2=丝绸水波, 3=古典几何 */
  var CARDS = [
    {
      id: 'sp_zhulong',
      no: '01',
      name: '烛龙',
      epithet: '衔烛照幽 · 司掌昼夜',
      rarity: 'SP',
      img: './img/sp_zhulong.jpg',
      chapter: '《山海经 · 大荒北经》',
      location: '西北海之外 · 章尾山',
      quote: '视为昼，瞑为夜，吹为冬，呼为夏，不饮，不食，不息，息为风。',
      lore: '章尾山之神，人面蛇身而赤，身长千里。睁眼便是白昼朗照，闭目即成星夜深沉，口衔神烛照彻九幽寒渊，乃上古司掌时光与四时的至尊神灵。',
      blessing: '破暗明心 · 拨云见日，所行皆有明光相引。',
      accent: '#e85d3f',
      accentGlow: 'rgba(255, 178, 86, 0.44)',
      secretHint: '章尾赤神，睁目为昼，闭目为夜',
      shader: {
        patternType: 0,
        metalColor: [0.96, 0.77, 0.38],
        studioBg: ['#1f1314', '#08070d'],
        auraRgba: [248, 152, 74],
        protectCenter: [0.51, 0.28, 0.22, 0.16],
        anchors: [[0.53, 0.28], [0.73, 0.08], [0.52, 0.12], [0.22, 0.25], [0.85, 0.12]]
      }
    },
    {
      id: 'sp_jiuselu',
      no: '02',
      name: '九色鹿',
      epithet: '九彩矿华 · 护佑良善',
      rarity: 'SP',
      img: './img/sp_jiuselu.jpg',
      chapter: '《鹿王本生》× 山海瑞兽录',
      location: '流沙净水 · 青绿灵崖',
      quote: '毛色九种，其角如雪，行步生莲，见者蒙福。',
      lore: '融敦煌莫高窟壁画岩彩与上古瑞鹿意象而生，身披石青、石绿、朱砂、泥金九彩灵纹，双角流光溢彩，象征信义、慈悲与逢凶化吉之大吉。',
      blessing: '瑞彩临门 · 善念有回响，贵人与好运并行。',
      accent: '#59c7b2',
      accentGlow: 'rgba(116, 224, 198, 0.42)',
      secretHint: '踏玉崖生莲，身披九彩流霞',
      shader: {
        patternType: 1,
        metalColor: [0.95, 0.84, 0.54],
        studioBg: ['#111e24', '#070a12'],
        auraRgba: [112, 222, 196],
        protectCenter: [0.54, 0.44, 0.28, 0.26],
        anchors: [[0.43, 0.08], [0.29, 0.12], [0.74, 0.14], [0.19, 0.26], [0.84, 0.48]]
      }
    },
    {
      id: 'ssr_jiuweihu',
      no: '03',
      name: '青丘九尾狐',
      epithet: '青丘月华 · 太平祥瑞',
      rarity: 'SSR',
      img: './img/ssr_jiuweihu.jpg',
      chapter: '《山海经 · 南山经》',
      location: '青丘之山',
      quote: '有兽焉，其状如狐而九尾，其音如婴儿，能食人，食者不蛊。',
      lore: '早在上古先秦与汉代画像石中，九尾狐并非妖魅，而是与西王母并列的「太平瑞兽」，世道清明方现其踪，亦寓意人缘和合、灵智通透。',
      blessing: '青丘得缘 · 灵气生辉，人缘与灵感俱旺。',
      accent: '#e6786a',
      accentGlow: 'rgba(246, 178, 124, 0.4)',
      secretHint: '青丘月下，九尾绯金映寒梅',
      shader: {
        patternType: 3,
        metalColor: [0.95, 0.80, 0.50],
        studioBg: ['#1a1624', '#080912'],
        auraRgba: [242, 186, 118],
        protectCenter: [0.56, 0.42, 0.26, 0.26],
        anchors: [[0.54, 0.09], [0.27, 0.18], [0.79, 0.21], [0.89, 0.52], [0.21, 0.69]]
      }
    },
    {
      id: 'ssr_yinglong',
      no: '04',
      name: '应龙',
      epithet: '翼卷风雷 · 蓄水行雨',
      rarity: 'SSR',
      img: './img/ssr_yinglong.jpg',
      chapter: '《山海经 · 大荒东经》',
      location: '凶犁土丘 · 东海云渊',
      quote: '应龙处南极，杀蚩尤与夸父，不得复上，故下数旱，旱而为应龙之状，乃得大雨。',
      lore: '上古唯一生有双翼的真龙，曾助黄帝定鼎中原，又以龙尾画地成川助大禹治水。它是华夏龙图腾中最具开拓与破局气魄的始祖神龙。',
      blessing: '乘风破局 · 蓄势已足，宜大胆挥翼成事。',
      accent: '#4aa8c5',
      accentGlow: 'rgba(110, 208, 235, 0.42)',
      secretHint: '生双翼之古龙，掌风雷甘霖',
      shader: {
        patternType: 2,
        metalColor: [0.84, 0.86, 0.64],
        studioBg: ['#0f1c28', '#060a12'],
        auraRgba: [110, 206, 234],
        protectCenter: [0.55, 0.34, 0.28, 0.24],
        anchors: [[0.62, 0.44], [0.16, 0.09], [0.87, 0.40], [0.47, 0.14], [0.76, 0.60]]
      }
    },
    {
      id: 'ssr_fenghuang',
      no: '05',
      name: '丹穴凤凰',
      epithet: '五文彩羽 · 天下安宁',
      rarity: 'SSR',
      img: './img/ssr_fenghuang.jpg',
      chapter: '《山海经 · 南山经》',
      location: '丹穴之山',
      quote: '首文曰德，翼文曰义，背文曰礼，膺文曰仁，腹文曰信。是鸟也，饮食自然，自歌自舞，见则天下安宁。',
      lore: '栖于丹穴梧桐，一身五彩翎羽暗合「德、义、礼、仁、信」五常文采，非梧桐不栖、非练实不食，现世即兆四海升平、万事顺遂。',
      blessing: '凤鸣朝阳 · 才华显露，自有高枝可栖。',
      accent: '#e86843',
      accentGlow: 'rgba(250, 152, 86, 0.42)',
      secretHint: '丹穴五彩神鸟，见则天下安宁',
      shader: {
        patternType: 1,
        metalColor: [0.96, 0.76, 0.42],
        studioBg: ['#201316', '#090810'],
        auraRgba: [248, 138, 76],
        protectCenter: [0.55, 0.32, 0.26, 0.22],
        anchors: [[0.56, 0.15], [0.14, 0.14], [0.88, 0.14], [0.13, 0.72], [0.82, 0.79]]
      }
    },
    {
      id: 'sr_baize',
      no: '06',
      name: '白泽',
      epithet: '通晓万灵 · 驱邪镇宅',
      rarity: 'SR',
      img: './img/sr_baize.jpg',
      chapter: '《云笈七签》· 轩辕东巡记',
      location: '东望山 · 东海之滨',
      quote: '东望山有兽，名曰白泽，能言语，达于万物之情。',
      lore: '黄帝东巡至东海之滨所遇神兽，通晓天下鬼神精怪一万一千五百二十种名讳与化解之法，乃博学多识、逢难必解的智慧祥兽。',
      blessing: '慧眼解惑 · 思路清明，难题迎刃而解。',
      accent: '#d8c28c',
      accentGlow: 'rgba(222, 206, 158, 0.38)',
      secretHint: '东海雪鬃神兽，通晓天下万灵',
      shader: {
        patternType: 0,
        metalColor: [0.90, 0.84, 0.66],
        studioBg: ['#141b26', '#070a11'],
        auraRgba: [224, 210, 168],
        protectCenter: [0.56, 0.38, 0.28, 0.26],
        anchors: [[0.36, 0.22], [0.74, 0.25], [0.92, 0.38], [0.28, 0.10], [0.86, 0.18]]
      }
    },
    {
      id: 'sr_qilin',
      no: '07',
      name: '麒麟',
      epithet: '仁厚玉鳞 · 瑞气盈庭',
      rarity: 'SR',
      img: './img/sr_qilin.jpg',
      chapter: '《礼记 · 礼运》× 上古四灵',
      location: '昆仑瑞云 · 青山花涧',
      quote: '麟凤龟龙，谓之四灵。不履生虫，不折生草。',
      lore: '古称仁兽，龙头鹿角、翡翠龙鳞、步踏祥云而不伤一花一草，集温润谦和与尊贵气象于一身，历来是护家安康与文运昌隆之吉兆。',
      blessing: '仁厚致远 · 稳中生福，静水流深得厚报。',
      accent: '#5bc29e',
      accentGlow: 'rgba(116, 224, 186, 0.4)',
      secretHint: '不履生虫，不折生草，踏云玉鳞',
      shader: {
        patternType: 3,
        metalColor: [0.84, 0.88, 0.68],
        studioBg: ['#0f1f1d', '#060b11'],
        auraRgba: [110, 218, 178],
        protectCenter: [0.56, 0.36, 0.28, 0.24],
        anchors: [[0.15, 0.08], [0.60, 0.11], [0.16, 0.24], [0.70, 0.64], [0.24, 0.62]]
      }
    },
    {
      id: 'sr_kunpeng',
      no: '08',
      name: '鲲鹏',
      epithet: '北冥扶摇 · 垂天星翼',
      rarity: 'SR',
      img: './img/sr_kunpeng.jpg',
      chapter: '《庄子 · 逍遥游》× 上古海经',
      location: '北冥之渊 · 九万里长空',
      quote: '北冥有鱼，其名为鲲……化而为鸟，其名为鹏，怒而飞，其翼若垂天之云。',
      lore: '潜于北冥深海则为不知几千里之巨鲲，水击三千里而化垂天大鹏，抟扶摇直上九万里，寄托着古人对辽阔胸襟与远大志向的极致浪漫。',
      blessing: '扶摇直上 · 眼界所及皆广阔，前程万里。',
      accent: '#4d8cd8',
      accentGlow: 'rgba(110, 176, 250, 0.4)',
      secretHint: '潜于北冥沧海，怒而化翼垂天',
      shader: {
        patternType: 0,
        metalColor: [0.82, 0.84, 0.92],
        studioBg: ['#0d182b', '#050812'],
        auraRgba: [116, 178, 248],
        protectCenter: [0.58, 0.42, 0.26, 0.22],
        anchors: [[0.77, 0.08], [0.27, 0.20], [0.11, 0.16], [0.91, 0.20], [0.51, 0.62]]
      }
    },
    {
      id: 'r_fuzhu',
      no: '09',
      name: '夫诸',
      epithet: '四角白鹿 · 清泉灵韵',
      rarity: 'R',
      img: './img/r_fuzhu.jpg',
      chapter: '《山海经 · 中山经》',
      location: '敖岸之山',
      quote: '有兽焉，其状如白鹿而四角，名曰夫诸，见则其邑大水。',
      lore: '敖岸山间的温柔水灵白鹿，头生四只莹白玉角，姿容清雅出尘。古人视其为水泽丰沛之预兆，现代亦常用来寄寓「心若清泉、润物无声」。',
      blessing: '清心润泽 · 放缓脚步，自有清风明月相伴。',
      accent: '#91c9d4',
      accentGlow: 'rgba(164, 224, 238, 0.36)',
      secretHint: '敖岸山白鹿，生四角踏玉泉',
      shader: {
        patternType: 2,
        metalColor: [0.82, 0.89, 0.94],
        studioBg: ['#101e24', '#060b11'],
        auraRgba: [158, 220, 236],
        protectCenter: [0.52, 0.44, 0.26, 0.26],
        anchors: [[0.87, 0.09], [0.52, 0.11], [0.76, 0.11], [0.87, 0.84], [0.10, 0.71]]
      }
    },
    {
      id: 'r_chenghuang',
      no: '10',
      name: '乘黄',
      epithet: '白民吉兽 · 乘之寿二千岁',
      rarity: 'R',
      img: './img/r_chenghuang.jpg',
      chapter: '《山海经 · 海外西经》',
      location: '白民之国',
      quote: '白民之国有乘黄，其状如狐，其背上有角，乘之寿二千岁。',
      lore: '又称飞黄，「飞黄腾达」的典故便源于此兽！形似赤金灵狐、背生双角，性情温顺喜伴祥云，古籍载乘之可享二千岁安康长寿。',
      blessing: '飞黄腾达 · 福寿绵长，小确幸接连到来。',
      accent: '#e2a34c',
      accentGlow: 'rgba(242, 188, 108, 0.38)',
      secretHint: '白民之国瑞狐，背生双角，飞黄腾达之源',
      shader: {
        patternType: 3,
        metalColor: [0.94, 0.80, 0.50],
        studioBg: ['#1a161c', '#080911'],
        auraRgba: [240, 186, 106],
        protectCenter: [0.46, 0.38, 0.26, 0.24],
        anchors: [[0.62, 0.27], [0.70, 0.28], [0.49, 0.62], [0.21, 0.50], [0.89, 0.45]]
      }
    },
    {
      id: 'sp_baihu',
      no: '11',
      name: '监兵白虎',
      epithet: '西方七宿 · 庚金战神',
      rarity: 'SP',
      img: './img/sp_baihu.jpg',
      chapter: '《三辅黄图》× 四象神兽录',
      location: '西方奎娄 · 寒岳星崖',
      quote: '白虎者，西方金精，司秋杀伐，镇护四方，威震百邪。',
      lore: '四象西方至尊神兽，古号监兵神君。身披霜雪白毛与玄墨金纹，脚踏西方七宿寒崖，凛冽秋风随行而不伤良善，既主破局决断，亦为避邪镇宅之最强护法。',
      blessing: '白虎开道 · 斩断内耗与阻碍，决断如风必成大事。',
      accent: '#d8e4f2',
      accentGlow: 'rgba(214, 228, 245, 0.42)',
      secretHint: '西方七宿白虎，踏霜月而镇百邪',
      shader: {
        patternType: 0,
        metalColor: [0.92, 0.90, 0.78],
        studioBg: ['#141923', '#07090f'],
        auraRgba: [220, 228, 242],
        protectCenter: [0.50, 0.22, 0.22, 0.16],
        anchors: [[0.24, 0.14], [0.78, 0.14], [0.80, 0.40], [0.52, 0.62], [0.20, 0.42]]
      }
    },
    {
      id: 'sp_xuanwu',
      no: '12',
      name: '执明玄武',
      epithet: '北溟龟蛇 · 紫微镇水',
      rarity: 'SP',
      img: './img/sp_xuanwu.jpg',
      chapter: '《楚辞 · 远游》× 四象神兽录',
      location: '北方玄溟 · 紫微星海',
      quote: '玄武者，北方水德，龟蛇合体，镇守沧溟，寿与天齐。',
      lore: '四象北方水神，古号执明神君。古玄龟甲嵌青铜星图与云雷金纹，碧鳞神蛇盘绕其身，上承北极紫微星辉、下镇沧溟寒涛，主定力、长寿与守财稳健。',
      blessing: '玄武镇海 · 心若止水，根基稳固，财禄安康长伴。',
      accent: '#4fa8a0',
      accentGlow: 'rgba(108, 198, 188, 0.42)',
      secretHint: '龟蛇合体镇北溟，星甲嵌金辉',
      shader: {
        patternType: 2,
        metalColor: [0.86, 0.80, 0.56],
        studioBg: ['#0d1724', '#06080f'],
        auraRgba: [118, 206, 196],
        protectCenter: [0.74, 0.40, 0.22, 0.26],
        anchors: [[0.52, 0.10], [0.42, 0.44], [0.65, 0.16], [0.22, 0.66], [0.88, 0.26]]
      }
    },
    {
      id: 'ssr_xiangliu',
      no: '13',
      name: '九首相柳',
      epithet: '九首玄鳞 · 泽水诡谲',
      rarity: 'SSR',
      img: './img/ssr_xiangliu.jpg',
      chapter: '《山海经 · 海外北经》',
      location: '昆仑之北 · 九泽幽渊',
      quote: '共工之臣曰相柳氏，九首，以食于九山。相柳之所抵，厥为泽溪。',
      lore: '上古水神共工麾下大将，九首人面共一巨蛇玄身，威仪幽深宛如古壁画神明。虽曾肆虐九泽，被大禹镇于昆仑之北，却亦是《山海经》中最具暗黑美学张力的传奇神祇。',
      blessing: '破界生威 · 锋芒藏于幽微，化险为夷反客为主。',
      accent: '#56a882',
      accentGlow: 'rgba(104, 196, 152, 0.40)',
      secretHint: '共工之臣九首蛇身，盘踞昆仑幽泽',
      shader: {
        patternType: 2,
        metalColor: [0.82, 0.84, 0.58],
        studioBg: ['#101c1a', '#06090e'],
        auraRgba: [116, 202, 162],
        protectCenter: [0.50, 0.26, 0.44, 0.22],
        anchors: [[0.16, 0.78], [0.38, 0.72], [0.90, 0.80], [0.84, 0.12], [0.52, 0.56]]
      }
    },
    {
      id: 'ssr_dijiang',
      no: '14',
      name: '天山帝江',
      epithet: '六足四翼 · 浑敦歌舞',
      rarity: 'SSR',
      img: './img/ssr_dijiang.jpg',
      chapter: '《山海经 · 西山经》',
      location: '天山 · 昆仑西麓',
      quote: '有神焉，其状如黄囊，赤如丹火，六足四翼，浑敦无面目，是识歌舞，实惟帝江也。',
      lore: '栖于天山的赤金神鸟，形似发光丹囊，虽无眼耳口鼻，却天生通晓天地音律与歌舞。它是《山海经》里最反差萌的大神，象征赤子之心、无拘无束的灵性与艺术直觉。',
      blessing: '浑敦自在 · 卸下焦虑与包袱，随心起舞自有妙韵。',
      accent: '#e65a44',
      accentGlow: 'rgba(246, 128, 92, 0.44)',
      secretHint: '天山赤如丹火，六足四翼识歌舞',
      shader: {
        patternType: 1,
        metalColor: [0.96, 0.74, 0.44],
        studioBg: ['#211317', '#080910'],
        auraRgba: [248, 132, 92],
        protectCenter: [0.54, 0.44, 0.26, 0.24],
        anchors: [[0.86, 0.12], [0.20, 0.18], [0.92, 0.26], [0.52, 0.18], [0.78, 0.62]]
      }
    },
    {
      id: 'ssr_bifang',
      no: '15',
      name: '章莪毕方',
      epithet: '青羽独足 · 衔焰栖松',
      rarity: 'SSR',
      img: './img/ssr_bifang.jpg',
      chapter: '《山海经 · 西山经》',
      location: '章莪之山',
      quote: '有鸟焉，其状如鹤，一足，赤文青质而白喙，名曰毕方，其鸣自叫也。',
      lore: '章莪山中的木火神鹤，青碧羽衣饰以朱砂赤文，白喙独足立于暗夜古松之上，相传曾为黄帝御车护驾。孤高冷峻而自带星火，象征独树一帜的才气与破晓热忱。',
      blessing: '星火照夜 · 保持独特锋芒，微光亦能燎原。',
      accent: '#4aa3b8',
      accentGlow: 'rgba(245, 162, 78, 0.42)',
      secretHint: '状如鹤而独足，青质赤文白喙衔火',
      shader: {
        patternType: 1,
        metalColor: [0.94, 0.78, 0.46],
        studioBg: ['#141a22', '#07090f'],
        auraRgba: [242, 168, 88],
        protectCenter: [0.38, 0.24, 0.20, 0.16],
        anchors: [[0.24, 0.22], [0.84, 0.12], [0.18, 0.78], [0.76, 0.78], [0.48, 0.10]]
      }
    },
    {
      id: 'sr_taotie',
      no: '16',
      name: '钩吾饕餮',
      epithet: '青铜云雷 · 鼎彝重器',
      rarity: 'SR',
      img: './img/sr_taotie.jpg',
      chapter: '《山海经 · 北山经》',
      location: '钩吾之山',
      quote: '钩吾之山其上多玉，其下多铜。有兽焉，其状如羊身人面……名曰狍鸮。',
      lore: '商周青铜礼器上最威严的神秘纹章化身，羊身卷角、肩凝铜绿云雷古纹，既警示世人戒贪守度，亦寓意钟鸣鼎食、食禄丰盈，是兼具厚重青铜美学与气场的上古异兽。',
      blessing: '鼎食丰盈 · 胃口与野心兼得，守度方能聚大财。',
      accent: '#b89a5a',
      accentGlow: 'rgba(210, 176, 102, 0.40)',
      secretHint: '钩吾山羊身巨角，青铜鼎彝之纹',
      shader: {
        patternType: 3,
        metalColor: [0.88, 0.76, 0.46],
        studioBg: ['#181614', '#08080d'],
        auraRgba: [212, 178, 108],
        protectCenter: [0.54, 0.24, 0.22, 0.18],
        anchors: [[0.14, 0.76], [0.88, 0.72], [0.34, 0.16], [0.74, 0.16], [0.56, 0.50]]
      }
    },
    {
      id: 'sr_jingwei',
      no: '17',
      name: '发鸠精卫',
      epithet: '衔石沧海 · 孤勇不渝',
      rarity: 'SR',
      img: './img/sr_jingwei.jpg',
      chapter: '《山海经 · 北山经》',
      location: '发鸠之山 · 东海苍涛',
      quote: '其状如乌，文首，白喙，赤足，名曰精卫，其鸣自詨。常衔西山之木石，以堙于东海。',
      lore: '炎帝少女女娃所化灵鸟，虽身形小巧，却日复一日衔西山木石逆风掠过无垠东海。它是中国神话中最动人的执着与孤勇符号——凡心所向，纵海阔浪急亦不回头。',
      blessing: '积石成山 · 长期主义终有回响，坚持之事必见曙光。',
      accent: '#54a6b8',
      accentGlow: 'rgba(120, 206, 224, 0.40)',
      secretHint: '白喙赤足青鸟，衔西山木石填东海',
      shader: {
        patternType: 2,
        metalColor: [0.86, 0.88, 0.72],
        studioBg: ['#101b26', '#060a12'],
        auraRgba: [132, 206, 224],
        protectCenter: [0.58, 0.42, 0.26, 0.22],
        anchors: [[0.82, 0.16], [0.78, 0.44], [0.16, 0.14], [0.24, 0.76], [0.84, 0.74]]
      }
    },
    {
      id: 'sr_zouyu',
      no: '18',
      name: '林氏驺吾',
      epithet: '五采长尾 · 日行千里',
      rarity: 'SR',
      img: './img/sr_zouyu.jpg',
      chapter: '《山海经 · 海内北经》',
      location: '林氏国 · 瑞云仙山',
      quote: '林氏国有珍兽，大若虎，五采毕具，尾长于身，名曰驺吾，乘之日行千里。',
      lore: '《山海经》里的顶级“神仙大猫”！体型如白虎而性情极度仁慈，不食生物、不践青草，生有一条比身体还长的绝美蓬松长尾，踏云疾行日越千里，是兼顾温柔与效率的祥瑞灵兽。',
      blessing: '日行千里 · 事半功倍，温柔笃定却快人一步。',
      accent: '#d6c8b4',
      accentGlow: 'rgba(228, 212, 184, 0.40)',
      secretHint: '大若虎而尾长于身，仁厚日行千里',
      shader: {
        patternType: 0,
        metalColor: [0.92, 0.86, 0.72],
        studioBg: ['#151a24', '#070910'],
        auraRgba: [226, 210, 178],
        protectCenter: [0.64, 0.46, 0.24, 0.22],
        anchors: [[0.84, 0.18], [0.24, 0.18], [0.58, 0.24], [0.70, 0.72], [0.86, 0.56]]
      }
    },
    {
      id: 'r_danghang',
      no: '19',
      name: '钦山当康',
      epithet: '玉青瑞豚 · 天下大穰',
      rarity: 'R',
      img: './img/r_danghang.jpg',
      chapter: '《山海经 · 东山经》',
      location: '钦山 · 丰年稻云',
      quote: '有兽焉，其状如豚而有牙，其名曰当康，其鸣自叫，见则天下大穰。',
      lore: '钦山最讨喜的丰收报喜小神兽！圆滚滚如玉青小猪，嘴角生着精致弯白小牙，每逢五谷丰登、仓廪富足之前便踏金穗祥云现身欢鸣，堪称上古“暴富丰收吉祥物”。',
      blessing: '五谷丰登 · 财气与口福齐至，收获满满小金库。',
      accent: '#98c97a',
      accentGlow: 'rgba(235, 198, 108, 0.42)',
      secretHint: '钦山玉青小瑞豚，现则天下大穰',
      shader: {
        patternType: 1,
        metalColor: [0.95, 0.84, 0.48],
        studioBg: ['#181b15', '#080a0d'],
        auraRgba: [236, 202, 114],
        protectCenter: [0.58, 0.42, 0.24, 0.22],
        anchors: [[0.18, 0.36], [0.84, 0.56], [0.52, 0.72], [0.84, 0.14], [0.36, 0.22]]
      }
    },
    {
      id: 'r_wenyao',
      no: '20',
      name: '泰器文鳐鱼',
      epithet: '苍文鸟翼 · 夜飞月海',
      rarity: 'R',
      img: './img/r_wenyao.jpg',
      chapter: '《山海经 · 西山经》',
      location: '泰器之山 · 观水西海',
      quote: '状如鲤鱼，鱼身而鸟翼，苍文而白首赤喙，常行西海，游于东海，以夜飞。见则天下大穰。',
      lore: '栖于观水、能于月夜振翅飞越东西沧海的梦幻飞鱼，鱼身苍青纹路配洁白首级与朱红小喙，其音如鸾鸡，食之已狂，现世亦兆天下丰年大穰，浪漫至极。',
      blessing: '夜飞沧海 · 跨界自由无拘，灵感与丰收双至。',
      accent: '#68a8d8',
      accentGlow: 'rgba(136, 196, 238, 0.40)',
      secretHint: '鱼身鸟翼赤喙，夜飞东海兆丰年',
      shader: {
        patternType: 2,
        metalColor: [0.86, 0.90, 0.96],
        studioBg: ['#0e1a28', '#060a12'],
        auraRgba: [142, 198, 240],
        protectCenter: [0.56, 0.44, 0.24, 0.24],
        anchors: [[0.76, 0.18], [0.18, 0.18], [0.88, 0.46], [0.22, 0.74], [0.82, 0.68]]
      }
    }
  ];

  var QUIZ_BANK = [
    {
      q: '成语「飞黄腾达」中的「飞黄」，原指《山海经》里哪只背生双角的祥瑞灵兽？',
      options: ['乘黄', '夫诸', '白泽'],
      answer: 0,
      note: '《海外西经》载「白民之国有乘黄，其状如狐，其背上有角」，古亦称飞黄，乘之寿二千岁。'
    },
    {
      q: '《大荒北经》记载「视为昼，瞑为夜，吹为冬，呼为夏」的章尾山大神是谁？',
      options: ['应龙', '烛龙', '鲲鹏'],
      answer: 1,
      note: '烛龙人面蛇身而赤，口衔神烛照彻九幽，一睁一闭便主宰世间昼夜与寒暑。'
    },
    {
      q: '先秦与汉代画像石中，「青丘九尾狐」最初象征的是什么？',
      options: ['迷人心智的妖魅', '与西王母并列的太平瑞兽', '掌管洪水的海兽'],
      answer: 1,
      note: '《白虎通》云「德至鸟兽则九尾狐见」，在汉唐以前九尾狐一直是盛世祥瑞的象征。'
    },
    {
      q: '上古传说中，曾生出双翼、既助黄帝战蚩尤又以尾画川助大禹治水的是哪只真龙？',
      options: ['应龙', '烛龙', '麒麟'],
      answer: 0,
      note: '应龙是有翼之龙，《大荒东经》记其蓄水行雨，大旱时古人常效仿应龙之状祈雨。'
    },
    {
      q: '《南山经》中「首文曰德，翼文曰义，背文曰礼，膺文曰仁，腹文曰信」赞美的是谁？',
      options: ['九色鹿', '丹穴凤凰', '鲲鹏'],
      answer: 1,
      note: '丹穴山凤凰一身五彩翎羽暗合五常美德，古籍称「见则天下安宁」。'
    },
    {
      q: '敖岸之山有兽「其状如白鹿而四角」，见之多伴清泉水泽，它的名字是？',
      options: ['九色鹿', '夫诸', '乘黄'],
      answer: 1,
      note: '夫诸出自《中山经》，白鹿四角、姿容温柔清雅，是颇具辨识度的水灵瑞兽。'
    },
    {
      q: '哪只神兽曾向东巡的黄帝讲尽天下鬼神精怪一万一千五百二十种名讳与化解之法？',
      options: ['白泽', '麒麟', '九尾狐'],
      answer: 0,
      note: '黄帝据此命人绘成《白泽图》，后世常悬白泽像以求博学解惑、驱邪镇宅。'
    },
    {
      q: '古称「不履生虫，不折生草」、踏祥云而不伤一花一草的仁厚瑞兽是？',
      options: ['应龙', '麒麟', '白泽'],
      answer: 1,
      note: '麒麟居《礼记》四灵之首，以仁厚谦和著称，历来是文运昌隆与家宅安康之吉兆。'
    },
    {
      q: '《山海经 · 西山经》中「状如黄囊，赤如丹火，六足四翼，浑敦无面目，是识歌舞」的是哪位大神？',
      options: ['帝江', '毕方', '当康'],
      answer: 0,
      note: '天山帝江虽无面目却天生通晓音律歌舞，是《山海经》里极具反差萌的上古神明。'
    },
    {
      q: '「大若虎，五采毕具，尾长于身，乘之日行千里」的仁厚大猫瑞兽名叫？',
      options: ['监兵白虎', '林氏驺吾', '钩吾饕餮'],
      answer: 1,
      note: '《海内北经》记载林氏国珍兽驺吾不食生物、尾长于身，堪称上古神仙大猫。'
    },
    {
      q: '《东山经》记载「状如豚而有牙，见则天下大穰（大丰收）」的丰年报喜小灵兽是？',
      options: ['当康', '夫诸', '乘黄'],
      answer: 0,
      note: '钦山当康形似生着精致小獠牙的瑞猪，现世即兆五谷丰登、财禄丰足。'
    },
    {
      q: '《海外北经》中「九首，以食于九山」、作为水神共工之臣的传奇巨蛇神是？',
      options: ['执明玄武', '九首相柳', '烛龙'],
      answer: 1,
      note: '相柳九首共身，所抵之处化作泽溪，后被大禹镇于昆仑之北。'
    },
    {
      q: '《西山经》记载「状如鹤，一足，赤文青质而白喙」，常与灵火相伴的神鸟叫什么？',
      options: ['发鸠精卫', '丹穴凤凰', '章莪毕方'],
      answer: 2,
      note: '毕方出自章莪之山，独足青羽饰赤文，鸣声自叫其名，相传曾为黄帝护驾。'
    },
    {
      q: '「常衔西山之木石，以堙于东海」的执着灵鸟精卫，原居于哪座山？',
      options: ['发鸠之山', '青丘之山', '章尾山'],
      answer: 0,
      note: '《北山经》载发鸠之山有精卫鸟，白喙赤足，日夜衔石填海，象征孤勇不渝。'
    },
    {
      q: '《西山经》中「鱼身而鸟翼，苍文而白首赤喙，以夜飞」的丰年飞鱼名叫？',
      options: ['鲲鹏', '文鳐鱼', '应龙'],
      answer: 1,
      note: '文鳐鱼常行西海、游于东海，在月夜展翼飞翔，见则同样预示天下大穰。'
    },
    {
      q: '古代星象四灵之中，镇守北方水德、以龟蛇合体形象现世的是哪位神君？',
      options: ['执明玄武', '监兵白虎', '青丘九尾狐'],
      answer: 0,
      note: '北方执明玄武由玄龟与灵蛇合体而成，主镇沧溟、长寿与稳健护佑。'
    },
    {
      q: '商周青铜鼎彝上著名的威严兽面纹「饕餮」，在《北山经》中最早被称为？',
      options: ['狍鸮', '蒙贵', '飞黄'],
      answer: 0,
      note: '《北山经》钩吾之山载「有兽焉，其状如羊身人面……名曰狍鸮」，晋代郭璞注即饕餮。'
    },
    {
      q: '古代星象四灵之中，司掌西方庚金与秋风肃杀、号称「监兵神君」的是？',
      options: ['林氏驺吾', '监兵白虎', '麒麟'],
      answer: 1,
      note: '西方七宿白虎号监兵神君，主破局决断与镇宅驱邪。'
    }
  ];

  var RANK_TIERS = [
    { minOwned: 20, title: '山海博物大宗师', badge: '大宗师', nextAt: 20 },
    { minOwned: 16, title: '大荒万灵主',     badge: '万灵主', nextAt: 20 },
    { minOwned: 12, title: '四象星阁使',     badge: '星阁使', nextAt: 16 },
    { minOwned: 8,  title: '青丘客卿',       badge: '客卿',   nextAt: 12 },
    { minOwned: 4,  title: '寻灵画师',       badge: '画师',   nextAt: 8 },
    { minOwned: 0,  title: '初入山海',       badge: '初见',   nextAt: 4 }
  ];

  function getCollectorRank(ownedNum) {
    for (var i = 0; i < RANK_TIERS.length; i++) {
      if (ownedNum >= RANK_TIERS[i].minOwned) {
        return RANK_TIERS[i];
      }
    }
    return RANK_TIERS[RANK_TIERS.length - 1];
  }

  function calcLuckProfile(ownedMap, totalDraws, reversalCount) {
    var spCount = 0;
    var ssrCount = 0;
    var srCount = 0;
    var uniqueCount = 0;
    for (var i = 0; i < CARDS.length; i++) {
      var c = CARDS[i];
      var n = ownedMap[c.id] || 0;
      if (n > 0) {
        uniqueCount++;
        if (c.rarity === 'SP') spCount += n;
        else if (c.rarity === 'SSR') ssrCount += n;
        else if (c.rarity === 'SR') srCount += n;
      }
    }
    if (totalDraws <= 0) {
      return {
        grade: '待测',
        title: '灵缘未启',
        beatPct: 50,
        hook: '启封首张山海神兽，测出你的本命守护神兽！'
      };
    }
    var ratio = (spCount * 3.4 + ssrCount * 1.9 + srCount * 0.8 + (reversalCount || 0) * 0.9) / Math.max(1, totalDraws);
    if (spCount >= 2 || (spCount >= 1 && ratio >= 1.15)) {
      return {
        grade: 'SSS',
        title: '天选山海欧皇',
        beatPct: Math.min(99, 92 + Math.min(7, uniqueCount)),
        hook: '仅用 ' + totalDraws + ' 抽收获 ' + spCount + ' 张 SP 秘藏！评论区敢来晒卡 PK 吗？'
      };
    }
    if (spCount >= 1 || ssrCount >= 2 || ratio >= 0.85) {
      return {
        grade: 'S',
        title: '祥瑞护体藏家',
        beatPct: Math.min(94, 76 + uniqueCount),
        hook: '图鉴已收录 ' + uniqueCount + '/' + CARDS.length + ' 只山海神兽，手气红到发紫！'
      };
    }
    if (ssrCount >= 1 || srCount >= 2) {
      return {
        grade: 'A',
        title: '稳中带欧画师',
        beatPct: Math.min(82, 58 + uniqueCount * 3),
        hook: '已解锁 ' + uniqueCount + ' 只上古灵兽，离 SP 烛龙只差临门一脚！'
      };
    }
    return {
      grade: '非酋',
      title: '上古非酋护法',
      beatPct: Math.max(18, 42 - totalDraws * 2),
      hook: '救命！连抽 ' + totalDraws + ' 次全是灵萌兽，求评论区欧皇借点仙气！'
    };
  }

  var CARD_MAP = {};
  for (var j = 0; j < CARDS.length; j++) {
    CARD_MAP[CARDS[j].id] = CARDS[j];
  }

  global.SHANHAI_DATA = {
    CARD_BACK_IMG: './img/card_back.jpg',
    RARITY_META: RARITY_META,
    CARDS: CARDS,
    CARD_MAP: CARD_MAP,
    QUIZ_BANK: QUIZ_BANK,
    getCollectorRank: getCollectorRank,
    calcLuckProfile: calcLuckProfile
  };
})(window);
