/* 舞师工作台 MVP — 真实业务演示数据与 AI 文案生成规则 */
window.DanceMVP = window.DanceMVP || {};

window.DanceMVP.SEED_DATA = {
  teacherName: "林悦老师",
  activeStudioId: "all",
  studios: [
    { id: "all", name: "全部任职机构" },
    { id: "xingguang", name: "星光少儿艺术中心" },
    { id: "momo", name: "MOMO 成人潮流舞社" }
  ],
  ageStages: [
    "全部年龄",
    "幼儿启蒙(3-5岁)",
    "少儿初级(6-8岁)",
    "少儿考级/提高(9-12岁)",
    "成人零基础/塑形",
    "成人成品舞"
  ],
  danceStyles: ["全部舞种", "中国舞", "街舞/HipHop", "爵士舞", "芭蕾基训", "拉丁舞"],

  // 课案库（包含个人已存教案 + 灵感库）
  lessons: [
    {
      id: "l1",
      title: "趣味动物模仿与前踢腿启蒙",
      ageStage: "幼儿启蒙(3-5岁)",
      style: "中国舞",
      duration: 45,
      bpm: 104,
      bgmName: "《小跳蛙变奏轻快版》",
      sourceTag: "我的云端教案",
      sourceUrl: "",
      objectives: ["勾绷脚意识建立", "地面压胯不害怕", "跟准四拍小碎步"],
      blocks: [
        { phase: "热身律动", mins: 8, content: "《身体部位拍拍歌》+ 小天鹅展翅肩部唤醒" },
        { phase: "软开基训", mins: 12, content: "地面青蛙趴（故事化：找小青蛙）+ 勾绷脚对话" },
        { phase: "核心动作", mins: 12, content: "把杆/中间前踢腿（要求膝盖像小筷子一样直）" },
        { phase: "组合片段", mins: 10, content: "小碎步+双晃手 2 个八拍小组合" },
        { phase: "拉伸放松", mins: 3, content: "躺地大蝴蝶晃一晃 + 贴小红花表扬" }
      ]
    },
    {
      id: "l2",
      title: "中国舞考级四级·提沉含腆与兰花掌",
      ageStage: "少儿初级(6-8岁)",
      style: "中国舞",
      duration: 60,
      bpm: 84,
      bgmName: "《江南烟雨古典伴奏》",
      sourceTag: "我的云端教案",
      sourceUrl: "",
      objectives: ["呼吸带动脊椎提沉", "兰花指手位精准", "行云流水步伐连贯"],
      blocks: [
        { phase: "热身律动", mins: 10, content: "头颈肩绕环 + 胸腰呼吸激活" },
        { phase: "软开基训", mins: 15, content: "耗竖叉左右各 2 分钟 + 跪下腰护腰练习" },
        { phase: "核心动作", mins: 15, content: "提沉含腆四拍分解 + 托按掌眼神跟随" },
        { phase: "组合片段", mins: 15, content: "《春晓》前 4 个八拍队形走位串联" },
        { phase: "拉伸放松", mins: 5, content: "背部抱膝滚动 + 呼吸收势" }
      ]
    },
    {
      id: "l3",
      title: "K-POP 副歌律动隔离与齐舞卡点",
      ageStage: "少儿考级/提高(9-12岁)",
      style: "街舞/HipHop",
      duration: 60,
      bpm: 118,
      bgmName: "《Neon Bounce 118BPM》",
      sourceTag: "全网灵感收藏",
      sourceUrl: "https://www.xiaohongshu.com/demo/kpop-118",
      objectives: ["Up/Down律动不抢拍", "Chest Isolation胸部隔离", "副歌爆发力卡点"],
      blocks: [
        { phase: "热身律动", mins: 10, content: "关节绕环 + Bounce 8分钟节拍踩点" },
        { phase: "基本功训练", mins: 15, content: "胸胯隔离 + 手臂框架定格练习（Stop & Go）" },
        { phase: "核心动作", mins: 15, content: "副歌前 2 个八拍慢速 0.75x 抠细节" },
        { phase: "分组展示", mins: 15, content: "分组录像 PK + 镜头感表情管理" },
        { phase: "拉伸放松", mins: 5, content: "大腿前侧与肩颈静态拉伸" }
      ]
    },
    {
      id: "l4",
      title: "零基础韩舞 Jazz·开肩天鹅臂与波浪Wave",
      ageStage: "成人零基础/塑形",
      style: "爵士舞",
      duration: 75,
      bpm: 112,
      bgmName: "《Midnight Silk 112BPM》",
      sourceTag: "我的云端教案",
      sourceUrl: "",
      objectives: ["告别含胸驼背", "身体Wave连贯传导", "零基础出片自信表情"],
      blocks: [
        { phase: "体态热身", mins: 12, content: "斜方肌放松 + 开肩扩胸 + 脊柱猫式伸展" },
        { phase: "基本功训练", mins: 15, content: "Body Wave 四节点拆解（头-胸-腹-胯）" },
        { phase: "成品舞分解", mins: 30, content: "副歌 4 个八拍镜面慢教 + 情绪抬头定格" },
        { phase: "高光拍摄", mins: 13, content: "分 2 组拍摄 15 秒推广成片素材" },
        { phase: "拉伸放松", mins: 5, content: "小腿与髂腰肌舒缓拉伸" }
      ]
    }
  ],

  // 班级排课
  classes: [
    {
      id: "c1",
      name: "周六 10:00 少儿中国舞启蒙一班",
      studioId: "xingguang",
      studioName: "星光少儿艺术中心",
      lessonId: "l1",
      ageStage: "幼儿启蒙(3-5岁)",
      style: "中国舞"
    },
    {
      id: "c2",
      name: "周六 14:00 少儿街舞进阶班",
      studioId: "xingguang",
      studioName: "星光少儿艺术中心",
      lessonId: "l3",
      ageStage: "少儿考级/提高(9-12岁)",
      style: "街舞/HipHop"
    },
    {
      id: "c3",
      name: "周日 19:30 成人零基础爵士塑形班",
      studioId: "momo",
      studioName: "MOMO 成人潮流舞社",
      lessonId: "l4",
      ageStage: "成人零基础/塑形",
      style: "爵士舞"
    }
  ],

  // 学员档案与续费雷达
  students: [
    {
      id: "s1",
      name: "陈朵朵",
      age: 5,
      classId: "c1",
      studioId: "xingguang",
      studioName: "星光少儿艺术中心",
      parentName: "朵朵妈妈",
      totalLessons: 40,
      remainingLessons: 2,
      consecutiveAbsences: 0,
      attendanceRate: 95,
      stageLabel: "红灯·急需续费",
      renewalStatus: "red",
      trialStage: "老生续费跟进",
      parentConcern: "妈妈关注孩子体态驼背改善，喜欢看对比视频",
      unlockedSkills: ["小碎步", "前踢腿绷脚", "双晃手"],
      lastReviewedAt: "2026-12-21",
      reviewCount: 18,
      advisorNote: "已满40节启蒙课，建议升入少儿初级考级班"
    },
    {
      id: "s2",
      name: "林小宇",
      age: 5,
      classId: "c1",
      studioId: "xingguang",
      studioName: "星光少儿艺术中心",
      parentName: "小宇爸爸",
      totalLessons: 40,
      remainingLessons: 4,
      consecutiveAbsences: 0,
      attendanceRate: 90,
      stageLabel: "黄灯·预热期",
      renewalStatus: "yellow",
      trialStage: "老生续费跟进",
      parentConcern: "爸爸比较看重节奏感和课堂纪律",
      unlockedSkills: ["青蛙趴达标", "八拍踩点"],
      lastReviewedAt: "2026-12-21",
      reviewCount: 14,
      advisorNote: "最近节奏感提升明显，适合发阶段报告预热"
    },
    {
      id: "s3",
      name: "周糖糖",
      age: 4,
      classId: "c1",
      studioId: "xingguang",
      studioName: "星光少儿艺术中心",
      parentName: "糖糖妈妈",
      totalLessons: 48,
      remainingLessons: 26,
      consecutiveAbsences: 0,
      attendanceRate: 98,
      stageLabel: "绿灯·稳定学习",
      renewalStatus: "green",
      trialStage: "在读稳定",
      parentConcern: "超爱晒朋友圈，经常转发孩子跳舞视频",
      unlockedSkills: ["勾绷脚标准", "站姿挺拔", "表现力佳"],
      lastReviewedAt: "2026-12-21",
      reviewCount: 22,
      advisorNote: "可邀请参与元旦汇报演出"
    },
    {
      id: "s4",
      name: "张子轩",
      age: 10,
      classId: "c2",
      studioId: "xingguang",
      studioName: "星光少儿艺术中心",
      parentName: "子轩妈妈",
      totalLessons: 32,
      remainingLessons: 1,
      consecutiveAbsences: 2,
      attendanceRate: 78,
      stageLabel: "红灯·连续请假预警",
      renewalStatus: "red",
      trialStage: "高危流失挽回",
      parentConcern: "最近学校期末考压力大，考虑寒假是否续卡",
      unlockedSkills: ["Bounce律动", "Chest Isolation", "副歌齐舞"],
      lastReviewedAt: "2026-12-14",
      reviewCount: 11,
      advisorNote: "需先发鼓励报告+寒假集训班衔接建议"
    },
    {
      id: "s5",
      name: "苏晚晴",
      age: 26,
      classId: "c3",
      studioId: "momo",
      studioName: "MOMO 成人潮流舞社",
      parentName: "本人对接",
      totalLessons: 24,
      remainingLessons: 5,
      consecutiveAbsences: 0,
      attendanceRate: 88,
      stageLabel: "黄灯·预热期",
      renewalStatus: "yellow",
      trialStage: "成人次卡续卡",
      parentConcern: "上班族，喜欢拍精致卡点小视频发小红书",
      unlockedSkills: ["开肩挺拔", "Body Wave", "副歌定格"],
      lastReviewedAt: "2026-12-22",
      reviewCount: 9,
      advisorNote: "帮剪一段卡点成片发她，续卡率极高"
    },
    {
      id: "s6",
      name: "王诗琪(试听)",
      age: 6,
      classId: "c1",
      studioId: "xingguang",
      studioName: "星光少儿艺术中心",
      parentName: "诗琪妈妈",
      totalLessons: 1,
      remainingLessons: 0,
      consecutiveAbsences: 0,
      attendanceRate: 100,
      stageLabel: "红灯·试听未转化",
      renewalStatus: "red",
      trialStage: "试听 24h 待回访",
      parentConcern: "刚试听完一节课，犹豫报中国舞还是街舞",
      unlockedSkills: ["试听积极配合", "协调性不错"],
      lastReviewedAt: "2026-12-27",
      reviewCount: 1,
      advisorNote: "24小时内发试听高光片段+首报建议"
    }
  ],

  reviewTagPool: [
    "体态更挺拔",
    "节奏卡点准",
    "软开度进步",
    "动作记忆快",
    "眼神有表现力",
    "课堂很专注",
    "膝盖需再绷直",
    "护腰下腰需注意"
  ],

  // 家长端已发布的复盘动态
  publishedReviews: [
    {
      id: "r1",
      studentId: "s1",
      studentName: "陈朵朵",
      className: "周六 10:00 少儿中国舞启蒙一班",
      studioName: "星光少儿艺术中心",
      teacherName: "林悦老师",
      date: "2026-12-28",
      tags: ["体态更挺拔", "软开度进步", "膝盖需再绷直"],
      voiceNote: "朵朵今天青蛙趴坚持了满一分钟，前踢腿脚背绷得很好，就是左腿踢起时膝盖再绷直一点就完美啦！",
      aiText:
        "朵朵妈妈您好，今天课堂上朵朵表现特别棒！在体态与软开度训练中能坚持完成全部地面青蛙趴，前踢腿脚背绷得很漂亮；小细节上，左腿上踢时膝盖再伸直一些会更出彩，回家每天可以配合音乐练 5 次控腿哦~",
      hasVideo: true,
      videoLabel: "课堂集体展示 · 15秒高光片段"
    }
  ],

  // 卡点剪辑模板库
  beatTemplates: [
    {
      id: "bt1",
      name: "元气少儿快闪卡点",
      bpm: 120,
      style: "少儿中国舞 / 启蒙展示",
      durationSec: 12,
      cutIntervalBeats: 2,
      colorA: "#ff6b81",
      colorB: "#ffb347",
      defaultFx: ["flash", "zoom", "stars"]
    },
    {
      id: "bt2",
      name: "酷飒街舞重拍炸场",
      bpm: 108,
      style: "街舞 / K-POP 齐舞",
      durationSec: 14,
      cutIntervalBeats: 2,
      colorA: "#7a4ce0",
      colorB: "#00d2ff",
      defaultFx: ["flash", "zoom", "neon"]
    },
    {
      id: "bt3",
      name: "成人爵士高级感慢卡点",
      bpm: 96,
      style: "成人爵士 / 塑形成品舞",
      durationSec: 15,
      cutIntervalBeats: 4,
      colorA: "#e2445c",
      colorB: "#432371",
      defaultFx: ["zoom", "neon"]
    },
    {
      id: "bt4",
      name: "国风韵律唯美渐变",
      bpm: 84,
      style: "古典舞 / 考级成果展示",
      durationSec: 16,
      cutIntervalBeats: 4,
      colorA: "#d4845a",
      colorB: "#2d5a4c",
      defaultFx: ["stars"]
    }
  ],

  // 演示用视频片段（同时支持用户上传自己的本地真实视频）
  demoClips: [
    {
      id: "clip1",
      title: "镜头1·热身律动入场",
      pose: "暖身拍手与肩部打开",
      emoji: "🩰",
      bg: "linear-gradient(135deg,#e2445c,#ff8e72)",
      duration: "4s"
    },
    {
      id: "clip2",
      title: "镜头2·基本功大踢腿",
      pose: "控腿定格 · 脚背绷直",
      emoji: "✨",
      bg: "linear-gradient(135deg,#7a4ce0,#b967ff)",
      duration: "4s"
    },
    {
      id: "clip3",
      title: "镜头3·副歌核心高潮段",
      pose: "全场齐舞爆发卡点",
      emoji: "🔥",
      bg: "linear-gradient(135deg,#ff5e62,#ff9966)",
      duration: "5s"
    },
    {
      id: "clip4",
      title: "镜头4·结尾定格微笑",
      pose: "完美收势 · 镜头比心",
      emoji: "🌟",
      bg: "linear-gradient(135deg,#1d976c,#93f9b9)",
      duration: "3s"
    }
  ]
};

// AI 课后评价润色引擎（本地可即时演示；正式版接入合规大模型 API）
window.DanceMVP.generatePolishComment = function (studentName, tags, rawVoiceNote, lessonTitle) {
  const safeName = studentName || "宝贝";
  const picked = tags && tags.length ? tags : ["课堂专注"];
  const positives = picked.filter((t) => !t.includes("需"));
  const improvements = picked.filter((t) => t.includes("需"));

  const opener = positives.length
    ? `${safeName}今天在《${lessonTitle || "常规课"}》中状态非常棒，重点在「${positives.join("、")}」方面有明显提升！`
    : `${safeName}今天全程认真跟完了《${lessonTitle || "常规课"}》训练，非常棒！`;

  const middle = rawVoiceNote && rawVoiceNote.trim()
    ? `老师课堂重点观察到：${rawVoiceNote.trim()}。`
    : `动作衔接比上周更加从容自信，能够紧跟音乐节拍完成组合。`;

  const closer = improvements.length
    ? `接下来小目标：注意「${improvements.join("、")}」，课后可以对着镜子每天巩固 5 分钟，期待下节课更大突破！`
    : `继续保持这份热爱与练习习惯，已经越来越有小舞者的风范啦！`;

  return `${opener}${middle}${closer}`;
};

// AI 续费/促单话术生成（严格回流机构前台/顾问缴费，不碰个人私收红线）
window.DanceMVP.generateRenewalScripts = function (student) {
  const studio = student.studioName || "咱们机构";
  const skills = (student.unlockedSkills || []).slice(0, 3).join("、");
  const remain = student.remainingLessons;

  return {
    growth: `【成果展示型】${student.parentName}您好~ 我把${student.name}最近几个月的课堂表现和视频整理成了一份《阶段成长报告》（点开链接就能看）。孩子这段时间已经解锁了「${skills}」，出勤率达到 ${student.attendanceRate}%。目前这期课还剩 ${remain} 节，为了不打断孩子刚建立起来的肌肉记忆，建议这周抽空在${studio}前台提前帮孩子衔接好下阶段课程哦！`,
    warm: `【温情鼓励型】${student.parentName}晚上好呀！今天翻看${student.name}刚入学时的照片和这周视频对比，真的感慨孩子进步太大了！尤其看到她/他在教室里越来越自信，作为老师特别开心。我看系统提示还剩 ${remain} 节课了，趁着机构最近老生续报有合适班型，您可以和前台老师了解下续课安排，我这边继续帮孩子稳稳带着往下一级走~`,
    milestone: `【考级/升班推进型】${student.parentName}您好，${student.name}这阶段在「${skills}」的基础已经打得很扎实了（附成长报告卡片）。接下来马上进入新阶段的组合编排与考级/展示储备期，如果中间断课太久孩子回来会比较吃力。目前剩余 ${remain} 节课，建议您提前找${studio}课程顾问锁定下期同时间段名额，避免好时段满班呀~`
  };
};
