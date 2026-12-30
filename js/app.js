/* 舞师工作台 MVP — 主交互控制器 */
window.DanceMVP = window.DanceMVP || {};

(function (ns) {
  const { store, audio, beatEditor, generatePolishComment, generateRenewalScripts } = ns;

  // 本地 UI 瞬态状态
  const ui = {
    viewMode: "dual", // dual | teacher | parent
    teacherTab: "prep", // prep | review | crm | editor
    parentTab: "feed", // feed | report | video
    prepSearch: "",
    prepAge: "全部年龄",
    prepStyle: "全部舞种",
    activeClassId: "c1",
    reviewDrafts: {}, // studentId -> { present, tags, voiceNote, aiText, hasVideo }
    crmFilter: "all", // all | red | yellow | green
    selectedReportStudentId: "s1",
    editorTemplateId: "bt1",
    editorSelectedClipIds: ["clip1", "clip2", "clip3", "clip4"],
    editorFx: ["flash", "zoom", "stars"],
    editorStudentId: "s1",
    currentBeatBar: -1,
    publishedVideos: [
      {
        id: "pv1",
        studentId: "s1",
        studentName: "陈朵朵",
        studioName: "星光少儿艺术中心",
        templateName: "元气少儿快闪卡点 · 120 BPM",
        date: "2026-12-28",
        videoUrl: ""
      }
    ]
  };

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function showToast(msg) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.remove("show"), 2600);
  }

  function openModal(html) {
    const backdrop = document.getElementById("modalBackdrop");
    const sheet = document.getElementById("modalSheet");
    sheet.innerHTML = html;
    backdrop.classList.add("open");
  }

  function closeModal() {
    document.getElementById("modalBackdrop").classList.remove("open");
  }

  function copyText(text, label) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        () => showToast(`${label || "内容"}已复制到剪贴板，可直接粘贴到微信发送`),
        () => showToast("请长按选中文本手动复制")
      );
    } else {
      showToast("已生成文案，请手动复制");
    }
  }

  function getFilteredStudents(state) {
    if (state.activeStudioId === "all") return state.students;
    return state.students.filter((s) => s.studioId === state.activeStudioId);
  }

  function getFilteredClasses(state) {
    if (state.activeStudioId === "all") return state.classes;
    return state.classes.filter((c) => c.studioId === state.activeStudioId);
  }

  function ensureReviewDraft(student, lesson) {
    if (!ui.reviewDrafts[student.id]) {
      ui.reviewDrafts[student.id] = {
        present: true,
        tags: student.id === "s1" ? ["体态更挺拔", "软开度进步"] : ["课堂很专注"],
        voiceNote: "",
        aiText: generatePolishComment(
          student.name,
          student.id === "s1" ? ["体态更挺拔", "软开度进步"] : ["课堂很专注"],
          "",
          lesson ? lesson.title : "舞蹈常规课"
        ),
        hasVideo: true,
        published: false
      };
    }
    return ui.reviewDrafts[student.id];
  }

  // =============================================
  // 顶部栏与全局指标渲染
  // =============================================
  function renderHeader(state) {
    const select = document.getElementById("studioFilter");
    select.innerHTML = state.studios
      .map(
        (st) =>
          `<option value="${escapeHtml(st.id)}" ${
            state.activeStudioId === st.id ? "selected" : ""
          }>${escapeHtml(st.name)}</option>`
      )
      .join("");

    const scopedStudents = getFilteredStudents(state);
    const urgentCount = scopedStudents.filter((s) => s.renewalStatus === "red").length;
    const warnCount = scopedStudents.filter((s) => s.renewalStatus === "yellow").length;

    document.getElementById("crmBadge").textContent = urgentCount + warnCount;
    document.getElementById("quickMetrics").innerHTML = `
      <div class="metric-chip">
        <div class="metric-val">${state.lessons.length} 份</div>
        <div class="metric-lbl">云端课案库</div>
      </div>
      <div class="metric-chip">
        <div class="metric-val">${state.publishedReviews.length} 条</div>
        <div class="metric-lbl">已推送复盘</div>
      </div>
      <div class="metric-chip">
        <div class="metric-val">${urgentCount + warnCount} 人</div>
        <div class="metric-lbl">待跟进续费</div>
      </div>
    `;
  }

  // =============================================
  // 模块 1：智能备课中心
  // =============================================
  function renderPrepTab(state) {
    const body = document.getElementById("teacherBody");
    const filteredLessons = state.lessons.filter((l) => {
      const matchAge = ui.prepAge === "全部年龄" || l.ageStage === ui.prepAge;
      const matchStyle = ui.prepStyle === "全部舞种" || l.style === ui.prepStyle;
      const q = ui.prepSearch.trim().toLowerCase();
      const matchQ =
        !q ||
        l.title.toLowerCase().includes(q) ||
        l.style.toLowerCase().includes(q) ||
        l.ageStage.toLowerCase().includes(q) ||
        l.blocks.some((b) => b.content.toLowerCase().includes(q));
      return matchAge && matchStyle && matchQ;
    });

    body.innerHTML = `
      <div class="card" style="padding:12px;">
        <div class="search-row">
          <input id="prepSearchInput" class="input-box" type="search" value="${escapeHtml(
            ui.prepSearch
          )}" placeholder="搜课案/动作关键词，如：青蛙趴、Wave、K-POP..." />
        </div>
        <div style="margin-top:8px;" class="filter-scroll">
          ${state.ageStages
            .map(
              (age) =>
                `<button class="pill ${ui.prepAge === age ? "active" : ""}" data-prep-age="${escapeHtml(
                  age
                )}">${escapeHtml(age)}</button>`
            )
            .join("")}
        </div>
        <div style="margin-top:6px;" class="filter-scroll">
          ${state.danceStyles
            .map(
              (st) =>
                `<button class="pill coral ${ui.prepStyle === st ? "active" : ""}" data-prep-style="${escapeHtml(
                  st
                )}">${escapeHtml(st)}</button>`
            )
            .join("")}
        </div>
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-top:10px;">
          <button id="btnClipLink" class="btn-soft">🔗 剪藏抖音/小红书链接</button>
          <button id="btnNewLesson" class="btn-primary btn-sm">✨ AI 一键生成课案</button>
        </div>
      </div>

      <!-- 随身课堂八拍节拍器 -->
      <div class="metronome-bar">
        <div>
          <div style="font-size:12px; font-weight:700;">🥁 上课随身节拍器（1-8 拍提示）</div>
          <div class="beat-dots" id="metroDots">
            ${Array.from({ length: 8 })
              .map((_, i) => `<span class="beat-dot ${i === 0 ? "accent" : ""}" data-dot="${i}"></span>`)
              .join("")}
          </div>
        </div>
        <div style="display:flex; align-items:center; gap:6px;">
          <input id="metroBpm" type="number" min="60" max="160" value="108" style="width:54px; padding:4px 6px; border-radius:8px; border:none; color:#1f1926; font-weight:700; text-align:center;" />
          <span style="font-size:11px; opacity:.8;">BPM</span>
          <button id="btnToggleMetro" class="btn-primary btn-sm">${
            audio.isMetronomeRunning() ? "停止" : "打拍"
          }</button>
        </div>
      </div>

      ${
        filteredLessons.length === 0
          ? `<div class="card" style="text-align:center; color:var(--text-muted); padding:28px 14px;">
              未找到匹配课案，试试点击上方「AI 一键生成课案」快速生成！
            </div>`
          : filteredLessons
              .map(
                (l) => `
          <div class="card lesson-card">
            <div class="lesson-card-top">
              <div>
                <div style="font-weight:700; font-size:14px;">${escapeHtml(l.title)}</div>
                <div class="section-sub" style="margin-top:2px;">🎵 ${escapeHtml(l.bgmName)} · ${
                  l.bpm
                } BPM · ${l.duration} 分钟</div>
              </div>
              <span class="pill-tag ${l.sourceTag.includes("全网") ? "purple" : "coral"}">${escapeHtml(
                  l.sourceTag
                )}</span>
            </div>
            <div style="display:flex; gap:6px; flex-wrap:wrap;">
              <span class="pill-tag">${escapeHtml(l.ageStage)}</span>
              <span class="pill-tag">${escapeHtml(l.style)}</span>
            </div>
            <div class="lesson-blocks-preview">
              ${l.blocks
                .map(
                  (b) =>
                    `<span class="block-mini">${escapeHtml(b.phase)} ${b.mins}m</span>`
                )
                .join("")}
            </div>
            <div style="display:flex; gap:8px; margin-top:4px;">
              <button class="btn-soft" style="flex:1;" data-edit-lesson="${escapeHtml(l.id)}">查看 / 调整结构</button>
              <button class="btn-secondary" style="flex:1;" data-use-lesson="${escapeHtml(l.id)}">带入今日复盘 →</button>
            </div>
          </div>`
              )
              .join("")
      }
    `;

    // 绑定备课事件
    document.getElementById("prepSearchInput").addEventListener("input", (e) => {
      ui.prepSearch = e.target.value;
      renderPrepTab(store.getState());
      const inp = document.getElementById("prepSearchInput");
      if (inp) {
        inp.focus();
        inp.setSelectionRange(inp.value.length, inp.value.length);
      }
    });

    body.querySelectorAll("[data-prep-age]").forEach((btn) => {
      btn.addEventListener("click", () => {
        ui.prepAge = btn.dataset.prepAge;
        renderPrepTab(store.getState());
      });
    });

    body.querySelectorAll("[data-prep-style]").forEach((btn) => {
      btn.addEventListener("click", () => {
        ui.prepStyle = btn.dataset.prepStyle;
        renderPrepTab(store.getState());
      });
    });

    document.getElementById("btnToggleMetro").addEventListener("click", () => {
      const bpm = parseInt(document.getElementById("metroBpm").value, 10) || 108;
      if (audio.isMetronomeRunning()) {
        audio.stopMetronome();
      } else {
        audio.startMetronome(bpm, (beatIdx) => {
          const dots = document.querySelectorAll("#metroDots .beat-dot");
          dots.forEach((d, idx) => d.classList.toggle("lit", idx === beatIdx));
        });
      }
      renderPrepTab(store.getState());
    });

    document.getElementById("btnClipLink").addEventListener("click", openClipLinkModal);
    document.getElementById("btnNewLesson").addEventListener("click", openNewLessonModal);

    body.querySelectorAll("[data-edit-lesson]").forEach((btn) => {
      btn.addEventListener("click", () => openLessonDetailModal(btn.dataset.editLesson));
    });

    body.querySelectorAll("[data-use-lesson]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const lid = btn.dataset.useLesson;
        const st = store.getState();
        const cls = st.classes.find((c) => c.lessonId === lid) || st.classes[0];
        if (cls) ui.activeClassId = cls.id;
        switchTeacherTab("review");
        showToast("已关联该课案目标，直接开始 3 分钟课后复盘！");
      });
    });
  }

  function openClipLinkModal() {
    openModal(`
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <h3 style="font-size:16px;">🔗 全网灵感一键剪藏</h3>
        <button onclick="document.getElementById('modalBackdrop').classList.remove('open')">✕</button>
      </div>
      <p class="section-sub">粘贴小红书、抖音、B站看到的舞蹈热身/成品舞链接，自动提取结构化笔记存入个人云端教案库（合规收藏模式，不盗传原视频）。</p>
      <label style="font-size:12px; font-weight:600;">灵感链接</label>
      <input id="clipUrlInput" class="input-box" value="https://www.xiaohongshu.com/explore/dance-warmup-6yrs" />
      <label style="font-size:12px; font-weight:600;">课案标题</label>
      <input id="clipTitleInput" class="input-box" value="网红节奏拍手热身游戏（6-8岁适用）" />
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
        <div>
          <label style="font-size:12px; font-weight:600;">适用年龄段</label>
          <select id="clipAgeInput" class="input-box">
            ${store.getState().ageStages
              .filter((a) => a !== "全部年龄")
              .map((a) => `<option value="${escapeHtml(a)}">${escapeHtml(a)}</option>`)
              .join("")}
          </select>
        </div>
        <div>
          <label style="font-size:12px; font-weight:600;">舞种</label>
          <select id="clipStyleInput" class="input-box">
            ${store.getState().danceStyles
              .filter((s) => s !== "全部舞种")
              .map((s) => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`)
              .join("")}
          </select>
        </div>
      </div>
      <button id="btnConfirmClip" class="btn-primary">解析并存入我的课案库</button>
    `);

    document.getElementById("btnConfirmClip").addEventListener("click", () => {
      const url = document.getElementById("clipUrlInput").value.trim();
      const title = document.getElementById("clipTitleInput").value.trim() || "全网剪藏舞蹈灵感";
      const ageStage = document.getElementById("clipAgeInput").value;
      const style = document.getElementById("clipStyleInput").value;

      store.update((s) => {
        s.lessons.unshift({
          id: "l_" + Date.now(),
          title,
          ageStage,
          style,
          duration: 45,
          bpm: 110,
          bgmName: "自动识别关联伴奏(110 BPM)",
          sourceTag: "全网灵感收藏",
          sourceUrl: url,
          objectives: ["兴趣激发", "节奏感建立", "安全热身"],
          blocks: [
            { phase: "热身律动", mins: 10, content: "导入剪藏视频中的互动拍手节奏游戏" },
            { phase: "软开基训", mins: 10, content: "常规压腿与肩背激活" },
            { phase: "核心动作", mins: 15, content: "结合本节课主题拆解 2 个八拍动作" },
            { phase: "拉伸放松", mins: 10, content: "舒缓呼吸与表扬鼓励" }
          ]
        });
      });
      closeModal();
      showToast("已剪藏并自动生成结构化课案卡片！");
    });
  }

  function openNewLessonModal() {
    const st = store.getState();
    openModal(`
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <h3 style="font-size:16px;">✨ AI 智能生成标准化舞蹈课案</h3>
        <button onclick="document.getElementById('modalBackdrop').classList.remove('open')">✕</button>
      </div>
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
        <div>
          <label style="font-size:12px; font-weight:600;">年级段</label>
          <select id="newAge" class="input-box">
            ${st.ageStages.filter((a) => a !== "全部年龄").map((a) => `<option>${escapeHtml(a)}</option>`).join("")}
          </select>
        </div>
        <div>
          <label style="font-size:12px; font-weight:600;">舞种</label>
          <select id="newStyle" class="input-box">
            ${st.danceStyles.filter((a) => a !== "全部舞种").map((a) => `<option>${escapeHtml(a)}</option>`).join("")}
          </select>
        </div>
      </div>
      <label style="font-size:12px; font-weight:600;">本节课教学核心目标</label>
      <input id="newGoal" class="input-box" value="改善含胸驼背 + 学会副歌 2 个八拍手位" />
      <label style="font-size:12px; font-weight:600;">课时长度</label>
      <select id="newDur" class="input-box">
        <option value="45">45 分钟（幼儿/体验课）</option>
        <option value="60" selected>60 分钟（标准少儿班）</option>
        <option value="75">75 分钟（成人塑形/进阶）</option>
      </select>
      <button id="btnCreateAiLesson" class="btn-primary">立即生成并保存</button>
    `);

    document.getElementById("btnCreateAiLesson").addEventListener("click", () => {
      const ageStage = document.getElementById("newAge").value;
      const style = document.getElementById("newStyle").value;
      const goal = document.getElementById("newGoal").value.trim() || "基础体态与组合训练";
      const duration = parseInt(document.getElementById("newDur").value, 10) || 60;

      store.update((s) => {
        s.lessons.unshift({
          id: "l_" + Date.now(),
          title: `${style} · ${goal.slice(0, 14)}`,
          ageStage,
          style,
          duration,
          bpm: style.includes("街舞") || style.includes("爵士") ? 114 : 92,
          bgmName: "AI 推荐匹配伴奏",
          sourceTag: "AI 生成教案",
          sourceUrl: "",
          objectives: [goal, "音乐节拍精准度", "安全拉伸保护"],
          blocks: [
            { phase: "热身律动", mins: Math.round(duration * 0.16), content: `针对${ageStage}的关节激活与肩颈打开` },
            { phase: "软开基训", mins: Math.round(duration * 0.25), content: "核心稳定性与针对性柔韧控制" },
            { phase: "核心动作", mins: Math.round(duration * 0.28), content: `围绕「${goal}」逐拍拆解示范` },
            { phase: "组合片段", mins: Math.round(duration * 0.22), content: "带音乐完整串联 + 分组拍摄记录" },
            { phase: "拉伸放松", mins: Math.round(duration * 0.09), content: "肌肉放松 + 本节课复盘要点预告" }
          ]
        });
      });
      closeModal();
      showToast("AI 舞蹈课案已生成并存入云端库！");
    });
  }

  function openLessonDetailModal(lessonId) {
    const lesson = store.getState().lessons.find((l) => l.id === lessonId);
    if (!lesson) return;
    openModal(`
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <h3 style="font-size:15px;">📖 ${escapeHtml(lesson.title)}</h3>
        <button onclick="document.getElementById('modalBackdrop').classList.remove('open')">✕</button>
      </div>
      <div style="display:flex; gap:6px; flex-wrap:wrap;">
        <span class="pill-tag coral">${escapeHtml(lesson.ageStage)}</span>
        <span class="pill-tag purple">${escapeHtml(lesson.style)} · ${lesson.duration}分钟</span>
        <span class="pill-tag">🎵 ${escapeHtml(lesson.bgmName)}</span>
      </div>
      <div style="font-size:12px; font-weight:700; margin-top:4px;">课堂结构积木（可直接修改保存）</div>
      <div style="display:flex; flex-direction:column; gap:8px;" id="modalBlockList">
        ${lesson.blocks
          .map(
            (b, idx) => `
          <div style="background:#f8f6fa; padding:8px 10px; border-radius:10px; border:1px solid var(--border-light);">
            <div style="display:flex; justify-content:space-between; font-size:12px; font-weight:700; margin-bottom:4px;">
              <span>${idx + 1}. ${escapeHtml(b.phase)}</span>
              <span>${b.mins} 分钟</span>
            </div>
            <input class="input-box" data-block-idx="${idx}" value="${escapeHtml(b.content)}" style="font-size:12px; padding:6px 8px;" />
          </div>`
          )
          .join("")}
      </div>
      <button id="btnSaveLessonEdits" class="btn-primary">保存教案修改</button>
    `);

    document.getElementById("btnSaveLessonEdits").addEventListener("click", () => {
      const inputs = document.querySelectorAll("#modalBlockList [data-block-idx]");
      store.update((s) => {
        const target = s.lessons.find((l) => l.id === lessonId);
        if (!target) return;
        inputs.forEach((inp) => {
          const i = parseInt(inp.dataset.blockIdx, 10);
          if (target.blocks[i]) target.blocks[i].content = inp.value;
        });
      });
      closeModal();
      showToast("教案修改已同步云端！");
    });
  }

  // =============================================
  // 模块 2：3 分钟极速课后复盘
  // =============================================
  function renderReviewTab(state) {
    const body = document.getElementById("teacherBody");
    const classes = getFilteredClasses(state);
    let activeClass = classes.find((c) => c.id === ui.activeClassId) || classes[0];
    if (activeClass) ui.activeClassId = activeClass.id;

    const lesson = activeClass
      ? state.lessons.find((l) => l.id === activeClass.lessonId)
      : state.lessons[0];
    const classStudents = activeClass
      ? state.students.filter((s) => s.classId === activeClass.id)
      : [];

    body.innerHTML = `
      <div class="card">
        <div class="card-header" style="margin-bottom:6px;">
          <span class="card-title">选择今日上课班级</span>
          <span class="pill-tag green">预计耗时 3 分钟</span>
        </div>
        <select id="reviewClassSelect" class="input-box">
          ${classes
            .map(
              (c) =>
                `<option value="${escapeHtml(c.id)}" ${
                  c.id === ui.activeClassId ? "selected" : ""
                }>${escapeHtml(c.name)}（${escapeHtml(c.studioName)}）</option>`
            )
            .join("")}
        </select>
        <div class="section-sub" style="margin-top:6px;">
          关联教案：${escapeHtml(lesson ? lesson.title : "常规训练")}
        </div>
        <div style="display:flex; gap:8px; margin-top:10px;">
          <button id="btnBatchAiPolish" class="btn-secondary" style="flex:1;">✨ 一键生成全班点评</button>
          <button id="btnBatchPublish" class="btn-primary" style="flex:1;">🚀 一键发布到家长端</button>
        </div>
      </div>

      ${classStudents
        .map((stu) => {
          const draft = ensureReviewDraft(stu, lesson);
          return `
          <div class="student-review-item ${draft.present ? "" : "absent"}">
            <div class="student-row-head">
              <div style="display:flex; align-items:center; gap:9px;">
                <div class="avatar-circle">${escapeHtml(stu.name.slice(0, 1))}</div>
                <div>
                  <div style="font-weight:700; font-size:14px;">${escapeHtml(stu.name)}
                    <span class="section-sub" style="font-weight:400;">· ${escapeHtml(stu.parentName)}</span>
                  </div>
                  <div class="section-sub">剩余课时：${stu.remainingLessons} 节</div>
                </div>
              </div>
              <button class="pill ${draft.present ? "coral active" : ""}" data-toggle-present="${escapeHtml(
            stu.id
          )}">
                ${draft.present ? "✓ 已签到" : "已请假"}
              </button>
            </div>

            ${
              draft.present
                ? `
              <div class="tag-selector">
                ${state.reviewTagPool
                  .map(
                    (tag) =>
                      `<button class="tag-chip ${
                        draft.tags.includes(tag) ? "selected" : ""
                      }" data-rev-tag="${escapeHtml(stu.id)}::${escapeHtml(tag)}">${escapeHtml(
                        tag
                      )}</button>`
                  )
                  .join("")}
              </div>
              <div style="display:flex; gap:6px; align-items:center;">
                <input class="input-box" data-voice-input="${escapeHtml(
                  stu.id
                )}" value="${escapeHtml(
                    draft.voiceNote
                  )}" placeholder="口述/速记一句重点，如：压胯比上周稳，下腰注意保护..." style="padding:7px 10px; font-size:12px;" />
                <button class="btn-soft btn-sm" data-sim-voice="${escapeHtml(stu.id)}" title="模拟语音输入">🎙️ 语音</button>
              </div>
              <div class="ai-draft-box">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
                  <span style="font-weight:700; color:var(--brand-accent); font-size:11px;">AI 润色后的家长端反馈（自动适配微信语境）</span>
                  <button class="btn-soft btn-sm" data-polish-one="${escapeHtml(stu.id)}">重写一句</button>
                </div>
                <textarea class="input-box" data-aitext-input="${escapeHtml(
                  stu.id
                )}" style="min-height:68px; font-size:12px; border-color:transparent; background:#fff;">${escapeHtml(
                    draft.aiText
                  )}</textarea>
              </div>
              <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
                <label style="font-size:12px; color:var(--text-secondary); display:flex; align-items:center; gap:4px; cursor:pointer;">
                  <input type="checkbox" data-has-video="${escapeHtml(stu.id)}" ${
                    draft.hasVideo ? "checked" : ""
                  } />
                  附带今日课堂 15s 集体高光视频
                </label>
                <div style="display:flex; gap:6px;">
                  <button class="btn-soft btn-sm" data-copy-one="${escapeHtml(stu.id)}">复制微信文案</button>
                  <button class="btn-primary btn-sm" data-publish-one="${escapeHtml(stu.id)}">推送家长端</button>
                </div>
              </div>`
                : `<div class="section-sub">本节课标为请假，不计入消课与复盘发送。</div>`
            }
          </div>`;
        })
        .join("")}
    `;

    document.getElementById("reviewClassSelect").addEventListener("change", (e) => {
      ui.activeClassId = e.target.value;
      renderReviewTab(store.getState());
    });

    body.querySelectorAll("[data-toggle-present]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const sid = btn.dataset.togglePresent;
        ui.reviewDrafts[sid].present = !ui.reviewDrafts[sid].present;
        renderReviewTab(store.getState());
      });
    });

    body.querySelectorAll("[data-rev-tag]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const [sid, tag] = btn.dataset.revTag.split("::");
        const draft = ui.reviewDrafts[sid];
        if (draft.tags.includes(tag)) {
          draft.tags = draft.tags.filter((t) => t !== tag);
        } else {
          draft.tags.push(tag);
        }
        const stu = store.getState().students.find((s) => s.id === sid);
        draft.aiText = generatePolishComment(
          stu.name,
          draft.tags,
          draft.voiceNote,
          lesson ? lesson.title : ""
        );
        renderReviewTab(store.getState());
      });
    });

    body.querySelectorAll("[data-voice-input]").forEach((inp) => {
      inp.addEventListener("input", (e) => {
        ui.reviewDrafts[inp.dataset.voiceInput].voiceNote = e.target.value;
      });
    });

    body.querySelectorAll("[data-sim-voice]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const sid = btn.dataset.simVoice;
        const samples = [
          "今天核心肌肉控制很稳，音乐八拍一进就能卡准点，回家多练习压脚背",
          "比上节课明显更放得开了，眼神有自信，就是转身时重心再稳一点",
          "主动站第一排做示范特别棒，动作记性很快，继续保持"
        ];
        const sample = samples[Math.floor(Math.random() * samples.length)];
        const stu = store.getState().students.find((s) => s.id === sid);
        ui.reviewDrafts[sid].voiceNote = sample;
        ui.reviewDrafts[sid].aiText = generatePolishComment(
          stu.name,
          ui.reviewDrafts[sid].tags,
          sample,
          lesson ? lesson.title : ""
        );
        renderReviewTab(store.getState());
        showToast("已完成语音转文字并智能润色！");
      });
    });

    body.querySelectorAll("[data-polish-one]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const sid = btn.dataset.polishOne;
        const stu = store.getState().students.find((s) => s.id === sid);
        const draft = ui.reviewDrafts[sid];
        draft.aiText = generatePolishComment(
          stu.name,
          draft.tags,
          draft.voiceNote,
          lesson ? lesson.title : ""
        );
        renderReviewTab(store.getState());
      });
    });

    body.querySelectorAll("[data-aitext-input]").forEach((ta) => {
      ta.addEventListener("input", (e) => {
        ui.reviewDrafts[ta.dataset.aitextInput].aiText = e.target.value;
      });
    });

    body.querySelectorAll("[data-has-video]").forEach((chk) => {
      chk.addEventListener("change", (e) => {
        ui.reviewDrafts[chk.dataset.hasVideo].hasVideo = e.target.checked;
      });
    });

    body.querySelectorAll("[data-copy-one]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const sid = btn.dataset.copyOne;
        const draft = ui.reviewDrafts[sid];
        copyText(draft.aiText, "家长反馈文案");
      });
    });

    body.querySelectorAll("[data-publish-one]").forEach((btn) => {
      btn.addEventListener("click", () => {
        publishStudents([btn.dataset.publishOne], activeClass);
      });
    });

    document.getElementById("btnBatchAiPolish").addEventListener("click", () => {
      classStudents.forEach((stu) => {
        const d = ensureReviewDraft(stu, lesson);
        if (!d.present) return;
        d.aiText = generatePolishComment(
          stu.name,
          d.tags,
          d.voiceNote || "全程跟拍完成度很高",
          lesson ? lesson.title : ""
        );
      });
      renderReviewTab(store.getState());
      showToast("已一键生成全班差异化点评，请过目后直接发布！");
    });

    document.getElementById("btnBatchPublish").addEventListener("click", () => {
      const ids = classStudents
        .filter((s) => ensureReviewDraft(s, lesson).present)
        .map((s) => s.id);
      publishStudents(ids, activeClass);
    });
  }

  function publishStudents(studentIds, activeClass) {
    if (!studentIds.length) {
      showToast("没有需要发布的出勤学员");
      return;
    }
    store.update((s) => {
      studentIds.forEach((sid) => {
        const stu = s.students.find((x) => x.id === sid);
        const draft = ui.reviewDrafts[sid];
        if (!stu || !draft) return;

        s.publishedReviews.unshift({
          id: "rev_" + Date.now() + "_" + sid,
          studentId: stu.id,
          studentName: stu.name,
          className: activeClass ? activeClass.name : "常规舞蹈课",
          studioName: stu.studioName,
          teacherName: s.teacherName,
          date: "2026-12-28 刚刚",
          tags: [...draft.tags],
          voiceNote: draft.voiceNote,
          aiText: draft.aiText,
          hasVideo: draft.hasVideo,
          videoLabel: "课堂集体展示 · 15秒高光片段"
        });

        stu.reviewCount += 1;
        if (!draft.published && stu.remainingLessons > 0) {
          stu.remainingLessons -= 1;
          draft.published = true;
        }
        // 自动更新红黄绿状态
        if (stu.remainingLessons <= 2 || stu.consecutiveAbsences >= 2) {
          stu.renewalStatus = "red";
          stu.stageLabel = "红灯·急需续费";
        } else if (stu.remainingLessons <= 5) {
          stu.renewalStatus = "yellow";
          stu.stageLabel = "黄灯·预热期";
        }
      });
    });

    ui.parentTab = "feed";
    renderParentSimulator(store.getState());
    showToast(`已成功推送 ${studentIds.length} 条复盘至家长端小程序，可看右侧实时效果！`);
  }

  // =============================================
  // 模块 3：学员续费雷达 & 成长报告促单 CRM
  // =============================================
  function renderCrmTab(state) {
    const body = document.getElementById("teacherBody");
    const scoped = getFilteredStudents(state);
    const reds = scoped.filter((s) => s.renewalStatus === "red");
    const yellows = scoped.filter((s) => s.renewalStatus === "yellow");
    const greens = scoped.filter((s) => s.renewalStatus === "green");

    const shown =
      ui.crmFilter === "all"
        ? scoped
        : scoped.filter((s) => s.renewalStatus === ui.crmFilter);

    body.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <div class="card-title">学员续费预警雷达</div>
            <div class="section-sub">集中跟进进度与生成成长报告，促单后回机构前台办理缴费</div>
          </div>
          <button id="btnAddTrial" class="btn-soft btn-sm">+ 记试听生</button>
        </div>
        <div class="radar-summary">
          <div class="radar-box red ${ui.crmFilter === "red" ? "selected" : ""}" data-crm-filter="red">
            <div style="font-size:18px; font-weight:800;">${reds.length}</div>
            <div style="font-size:11px; font-weight:600;">红灯 · 急需跟进</div>
          </div>
          <div class="radar-box yellow ${ui.crmFilter === "yellow" ? "selected" : ""}" data-crm-filter="yellow">
            <div style="font-size:18px; font-weight:800;">${yellows.length}</div>
            <div style="font-size:11px; font-weight:600;">黄灯 · 预热期</div>
          </div>
          <div class="radar-box green ${ui.crmFilter === "green" ? "selected" : ""}" data-crm-filter="green">
            <div style="font-size:18px; font-weight:800;">${greens.length}</div>
            <div style="font-size:11px; font-weight:600;">绿灯 · 稳定中</div>
          </div>
        </div>
      </div>

      ${shown
        .map((stu) => {
          const pct = Math.min(
            100,
            Math.max(6, Math.round((stu.remainingLessons / Math.max(stu.totalLessons, 1)) * 100))
          );
          const colorVar =
            stu.renewalStatus === "red"
              ? "var(--status-red)"
              : stu.renewalStatus === "yellow"
              ? "var(--status-yellow)"
              : "var(--status-green)";

          return `
          <div class="card crm-student-card">
            <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px;">
              <div style="display:flex; gap:9px; align-items:center;">
                <div class="avatar-circle">${escapeHtml(stu.name.slice(0, 1))}</div>
                <div>
                  <div style="font-weight:700; font-size:14px;">${escapeHtml(stu.name)}
                    <span class="section-sub" style="font-weight:400;">(${stu.age}岁 · ${escapeHtml(
            stu.parentName
          )})</span>
                  </div>
                  <div class="section-sub">${escapeHtml(stu.studioName)} · ${escapeHtml(stu.trialStage)}</div>
                </div>
              </div>
              <span class="pill-tag ${stu.renewalStatus}">${escapeHtml(stu.stageLabel)}</span>
            </div>

            <div>
              <div style="display:flex; justify-content:space-between; font-size:12px; margin-bottom:4px;">
                <span>剩余课时：<b>${stu.remainingLessons}</b> / ${stu.totalLessons} 节</span>
                <span style="color:var(--text-muted);">出勤率 ${stu.attendanceRate}% · 已发复盘 ${stu.reviewCount} 次</span>
              </div>
              <div class="progress-track">
                <div class="progress-fill" style="width:${pct}%; background:${colorVar};"></div>
              </div>
            </div>

            <div style="background:#f8f6fa; border-radius:8px; padding:7px 9px; font-size:12px; color:var(--text-secondary);">
              <b>家长关注点：</b>${escapeHtml(stu.parentConcern)}<br/>
              <b>老师备忘：</b>${escapeHtml(stu.advisorNote)}
            </div>

            <div style="display:flex; gap:6px; flex-wrap:wrap;">
              <button class="btn-primary btn-sm" style="flex:1;" data-push-report="${escapeHtml(stu.id)}">📊 推送成长报告促单</button>
              <button class="btn-secondary btn-sm" style="flex:1;" data-open-script="${escapeHtml(stu.id)}">💬 AI 续费话术</button>
              <button class="btn-soft btn-sm" data-renew-done="${escapeHtml(stu.id)}" title="确认已在机构前台完成续费">+10节已续</button>
            </div>
          </div>`;
        })
        .join("")}
    `;

    body.querySelectorAll("[data-crm-filter]").forEach((box) => {
      box.addEventListener("click", () => {
        const f = box.dataset.crmFilter;
        ui.crmFilter = ui.crmFilter === f ? "all" : f;
        renderCrmTab(store.getState());
      });
    });

    body.querySelectorAll("[data-push-report]").forEach((btn) => {
      btn.addEventListener("click", () => {
        ui.selectedReportStudentId = btn.dataset.pushReport;
        ui.parentTab = "report";
        renderParentSimulator(store.getState());
        showToast("已为该学员生成专属《阶段成长报告》，右侧家长端可直接查看！");
      });
    });

    body.querySelectorAll("[data-open-script]").forEach((btn) => {
      btn.addEventListener("click", () => openRenewalScriptModal(btn.dataset.openScript));
    });

    body.querySelectorAll("[data-renew-done]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const sid = btn.dataset.renewDone;
        store.update((s) => {
          const stu = s.students.find((x) => x.id === sid);
          if (!stu) return;
          stu.remainingLessons += 10;
          stu.totalLessons += 10;
          stu.consecutiveAbsences = 0;
          stu.renewalStatus = "green";
          stu.stageLabel = "绿灯·已完成续费";
          stu.trialStage = "老生已续费";
        });
        showToast("已同步标记该学员在机构完成续报 (+10课时)！");
      });
    });

    document.getElementById("btnAddTrial").addEventListener("click", openAddTrialModal);
  }

  function openRenewalScriptModal(studentId) {
    const stu = store.getState().students.find((s) => s.id === studentId);
    if (!stu) return;
    const scripts = generateRenewalScripts(stu);

    openModal(`
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <h3 style="font-size:15px;">💬 ${escapeHtml(stu.name)} · AI 续费沟通话术</h3>
        <button onclick="document.getElementById('modalBackdrop').classList.remove('open')">✕</button>
      </div>
      <p class="section-sub">先点击「推送成长报告」，再选一条自然有温度的话术发微信，引导家长找【${escapeHtml(
        stu.studioName
      )}】前台办理缴费：</p>
      ${[
        { key: "growth", val: scripts.growth },
        { key: "warm", val: scripts.warm },
        { key: "milestone", val: scripts.milestone }
      ]
        .map(
          (item) => `
        <div style="background:#f8f6fa; border-radius:12px; padding:10px; border:1px solid var(--border-light);">
          <div style="font-size:12px; line-height:1.6;">${escapeHtml(item.val)}</div>
          <div style="display:flex; justify-content:flex-end; margin-top:6px;">
            <button class="btn-primary btn-sm" data-copy-script="${escapeHtml(item.val)}">一键复制去微信发送</button>
          </div>
        </div>`
        )
        .join("")}
    `);

    document.querySelectorAll("[data-copy-script]").forEach((btn) => {
      btn.addEventListener("click", () => {
        copyText(btn.dataset.copyScript, "续费话术");
        closeModal();
      });
    });
  }

  function openAddTrialModal() {
    const st = store.getState();
    openModal(`
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <h3 style="font-size:16px;">📝 新增试听 / 跟进学员</h3>
        <button onclick="document.getElementById('modalBackdrop').classList.remove('open')">✕</button>
      </div>
      <input id="trName" class="input-box" placeholder="学员姓名（如：刘安琪）" />
      <input id="trParent" class="input-box" placeholder="家长称呼（如：安琪妈妈）" />
      <select id="trClass" class="input-box">
        ${st.classes.map((c) => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.name)}</option>`).join("")}
      </select>
      <input id="trConcern" class="input-box" placeholder="家长顾虑或需求（如：担心孩子坐不住、想看课堂氛围）" />
      <button id="btnSaveTrial" class="btn-primary">加入红灯待回访名单</button>
    `);

    document.getElementById("btnSaveTrial").addEventListener("click", () => {
      const name = document.getElementById("trName").value.trim() || "新试听学员";
      const parentName = document.getElementById("trParent").value.trim() || "学员家长";
      const classId = document.getElementById("trClass").value;
      const cls = st.classes.find((c) => c.id === classId) || st.classes[0];
      const concern = document.getElementById("trConcern").value.trim() || "试听后待 24 小时内回访";

      store.update((s) => {
        s.students.unshift({
          id: "s_" + Date.now(),
          name: `${name}(试听)`,
          age: 6,
          classId: cls.id,
          studioId: cls.studioId,
          studioName: cls.studioName,
          parentName,
          totalLessons: 1,
          remainingLessons: 0,
          consecutiveAbsences: 0,
          attendanceRate: 100,
          stageLabel: "红灯·试听未转化",
          renewalStatus: "red",
          trialStage: "试听 24h 待回访",
          parentConcern: concern,
          unlockedSkills: ["首次体验律动"],
          lastReviewedAt: "2026-12-28",
          reviewCount: 1,
          advisorNote: "发送试听高光片段 + 推荐班型"
        });
      });
      closeModal();
      showToast("试听学员已建档并触发红灯提醒！");
    });
  }

  // =============================================
  // 模块 4：AI 音乐卡点推广视频剪辑工坊
  // =============================================
  function renderEditorTab(state) {
    const body = document.getElementById("teacherBody");
    const tpl = state.beatTemplates.find((t) => t.id === ui.editorTemplateId) || state.beatTemplates[0];
    const allClips = [...beatEditor.getUserClips(), ...state.demoClips];
    const selectedClips = allClips.filter((c) => ui.editorSelectedClipIds.includes(c.id));
    const effectiveClips = selectedClips.length ? selectedClips : [state.demoClips[0]];
    const targetStu = state.students.find((s) => s.id === ui.editorStudentId) || state.students[0];

    body.innerHTML = `
      <div class="editor-stage">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <div>
            <div style="font-size:13px; font-weight:700;">🎬 AI 音乐卡点剪辑实时预览</div>
            <div style="font-size:11px; color:rgba(255,255,255,0.68);">自动对齐鼓点切镜 + 轻特效 + 机构学员角标</div>
          </div>
          <span class="pill-tag coral">${tpl.bpm} BPM</span>
        </div>

        <div class="editor-canvas-wrap">
          <canvas id="beatCanvas" width="360" height="480"></canvas>
        </div>

        <div class="beat-timeline" id="beatTimeline">
          ${Array.from({ length: 16 })
            .map(
              (_, i) =>
                `<div class="beat-bar ${i % tpl.cutIntervalBeats === 0 ? "strong" : ""} ${
                  ui.currentBeatBar === i ? "current" : ""
                }" data-bbar="${i}"></div>`
            )
            .join("")}
        </div>

        <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
          <button id="btnPlayBeat" class="btn-primary">${
            beatEditor.isPlaying() ? "⏹ 停止预览" : "▶ AI 卡点预览"
          }</button>
          <button id="btnExportVideo" class="btn-secondary">💾 导出成片(.webm)</button>
        </div>
        <button id="btnPushPromoParent" class="btn-soft" style="width:100%; background:rgba(255,255,255,0.14); color:#fff;">
          📤 将卡点大片同步至家长端小程序
        </button>
      </div>

      <div class="card">
        <div class="card-header" style="margin-bottom:6px;">
          <span class="card-title">1. 选择推广主体学员 & 节奏曲风</span>
        </div>
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-bottom:8px;">
          <select id="edStudentSel" class="input-box" style="font-size:12px;">
            ${state.students
              .map(
                (s) =>
                  `<option value="${escapeHtml(s.id)}" ${
                    s.id === ui.editorStudentId ? "selected" : ""
                  }>${escapeHtml(s.name)}</option>`
              )
              .join("")}
          </select>
          <select id="edTplSel" class="input-box" style="font-size:12px;">
            ${state.beatTemplates
              .map(
                (t) =>
                  `<option value="${escapeHtml(t.id)}" ${
                    t.id === ui.editorTemplateId ? "selected" : ""
                  }>${escapeHtml(t.name)} (${t.bpm}BPM)</option>`
              )
              .join("")}
          </select>
        </div>

        <div class="card-header" style="margin:6px 0;">
          <span class="card-title">2. 挑选或上传实拍舞蹈素材</span>
          <label class="btn-soft btn-sm" style="cursor:pointer;">
            + 上传本地视频/图
            <input id="edUploadFiles" type="file" accept="video/*,image/*" multiple style="display:none;" />
          </label>
        </div>
        <div class="clip-grid">
          ${allClips
            .map((clip) => {
              const picked = ui.editorSelectedClipIds.includes(clip.id);
              return `
              <div class="clip-card ${picked ? "selected" : ""}" data-pick-clip="${escapeHtml(clip.id)}">
                <div class="clip-thumb" style="background:${clip.bg};">${clip.emoji}</div>
                <div style="overflow:hidden;">
                  <div style="font-size:12px; font-weight:700; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${escapeHtml(
                    clip.title
                  )}</div>
                  <div style="font-size:10px; color:var(--text-muted);">${escapeHtml(clip.duration)}</div>
                </div>
              </div>`;
            })
            .join("")}
        </div>

        <div class="card-header" style="margin:10px 0 6px;">
          <span class="card-title">3. 轻特效与卡点装饰</span>
        </div>
        <div style="display:flex; flex-wrap:wrap; gap:6px;">
          ${[
            { id: "flash", label: "⚡ 鼓点闪白" },
            { id: "zoom", label: "💓 节奏缩放" },
            { id: "stars", label: "✨ 星光粒子" },
            { id: "neon", label: "🌈 霓虹边框" }
          ]
            .map(
              (fx) =>
                `<button class="tag-chip ${ui.editorFx.includes(fx.id) ? "selected" : ""}" data-toggle-fx="${
                  fx.id
                }">${fx.label}</button>`
            )
            .join("")}
        </div>
      </div>
    `;

    const canvas = document.getElementById("beatCanvas");
    const editorConfig = {
      template: tpl,
      clips: effectiveClips,
      fxList: ui.editorFx,
      studentName: targetStu ? targetStu.name : "学员风采",
      studioName: targetStu ? targetStu.studioName : "星光少儿艺术中心"
    };
    beatEditor.drawStaticFrame(canvas, editorConfig);

    document.getElementById("edStudentSel").addEventListener("change", (e) => {
      ui.editorStudentId = e.target.value;
      renderEditorTab(store.getState());
    });

    document.getElementById("edTplSel").addEventListener("change", (e) => {
      beatEditor.stopPreview();
      ui.editorTemplateId = e.target.value;
      const newTpl = store.getState().beatTemplates.find((t) => t.id === ui.editorTemplateId);
      if (newTpl) ui.editorFx = [...newTpl.defaultFx];
      renderEditorTab(store.getState());
    });

    document.getElementById("edUploadFiles").addEventListener("change", (e) => {
      const added = beatEditor.addUserFiles(e.target.files);
      added.forEach((c) => {
        if (!ui.editorSelectedClipIds.includes(c.id)) {
          ui.editorSelectedClipIds.unshift(c.id);
        }
      });
      renderEditorTab(store.getState());
      showToast("本地实拍素材已导入！点击「AI 卡点预览」即可体验自动踩点剪辑。");
    });

    body.querySelectorAll("[data-pick-clip]").forEach((card) => {
      card.addEventListener("click", () => {
        const cid = card.dataset.pickClip;
        if (ui.editorSelectedClipIds.includes(cid)) {
          if (ui.editorSelectedClipIds.length > 1) {
            ui.editorSelectedClipIds = ui.editorSelectedClipIds.filter((x) => x !== cid);
          }
        } else {
          ui.editorSelectedClipIds.push(cid);
        }
        renderEditorTab(store.getState());
      });
    });

    body.querySelectorAll("[data-toggle-fx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const fx = btn.dataset.toggleFx;
        if (ui.editorFx.includes(fx)) {
          ui.editorFx = ui.editorFx.filter((x) => x !== fx);
        } else {
          ui.editorFx.push(fx);
        }
        renderEditorTab(store.getState());
      });
    });

    const onBeatUi = (beatIdx) => {
      const barIdx = beatIdx % 16;
      const bars = document.querySelectorAll("#beatTimeline .beat-bar");
      bars.forEach((b, idx) => b.classList.toggle("current", idx === barIdx));
    };

    document.getElementById("btnPlayBeat").addEventListener("click", () => {
      if (beatEditor.isPlaying()) {
        beatEditor.stopPreview();
        renderEditorTab(store.getState());
      } else {
        beatEditor.startPreview(canvas, editorConfig, onBeatUi, () => {
          renderEditorTab(store.getState());
        });
        document.getElementById("btnPlayBeat").textContent = "⏹ 停止预览";
      }
    });

    document.getElementById("btnExportVideo").addEventListener("click", () => {
      showToast("正在录制合成卡点成片（约10秒），请勿切换页面...");
      beatEditor.exportWebm(
        canvas,
        editorConfig,
        onBeatUi,
        (blobUrl) => {
          // 触发下载并写入家长端成片展示
          const a = document.createElement("a");
          a.href = blobUrl;
          a.download = `${editorConfig.studentName}-舞蹈卡点推广成片.webm`;
          a.click();

          ui.publishedVideos.unshift({
            id: "pv_" + Date.now(),
            studentId: targetStu.id,
            studentName: targetStu.name,
            studioName: targetStu.studioName,
            templateName: `${tpl.name} · ${tpl.bpm} BPM`,
            date: "刚刚导出",
            videoUrl: blobUrl
          });
          ui.parentTab = "video";
          renderParentSimulator(store.getState());
          showToast("成片导出成功！已下载并同步至右侧家长端。");
        },
        (err) => showToast(err)
      );
    });

    document.getElementById("btnPushPromoParent").addEventListener("click", () => {
      ui.publishedVideos.unshift({
        id: "pv_" + Date.now(),
        studentId: targetStu.id,
        studentName: targetStu.name,
        studioName: targetStu.studioName,
        templateName: `${tpl.name} · ${tpl.bpm} BPM`,
        date: "刚刚发布",
        videoUrl: ""
      });
      ui.parentTab = "video";
      renderParentSimulator(store.getState());
      showToast("已将推广成片卡片推送到家长端微信小程序！");
    });
  }

  // =============================================
  // 家长端微信小程序/H5 实时联动渲染
  // =============================================
  function renderParentSimulator(state) {
    document.querySelectorAll("[data-parent-tab]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.parentTab === ui.parentTab);
    });

    const body = document.getElementById("parentBody");

    if (ui.parentTab === "feed") {
      body.innerHTML = `
        <div class="wx-notice-card" style="background:#f9fafb;">
          <div class="wx-service-tag">● 微信服务通知 · 课后学习反馈</div>
          <div style="font-size:12px; color:#4b5563;">家长无需下载 App，点击微信推送卡片即可查看孩子本节课视频、动作亮点及老师建议。</div>
        </div>
        ${state.publishedReviews
          .map(
            (r) => `
          <div class="wx-notice-card">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
              <span style="font-weight:700; font-size:14px;">${escapeHtml(r.studentName)} 的课后复盘</span>
              <span style="font-size:11px; color:#9ca3af;">${escapeHtml(r.date)}</span>
            </div>
            <div style="font-size:11px; color:#6b7280; margin-bottom:8px;">
              ${escapeHtml(r.studioName)} · ${escapeHtml(r.className)}
            </div>
            ${
              r.hasVideo
                ? `<div style="background:linear-gradient(135deg,#251d33,#68304d); color:#fff; border-radius:10px; padding:18px 12px; text-align:center; margin-bottom:8px;">
                    <div style="font-size:22px;">🎥</div>
                    <div style="font-size:12px; font-weight:600; margin-top:4px;">${escapeHtml(r.videoLabel)}</div>
                  </div>`
                : ""
            }
            <div style="display:flex; flex-wrap:wrap; gap:4px; margin-bottom:8px;">
              ${r.tags.map((t) => `<span class="pill-tag green">✓ ${escapeHtml(t)}</span>`).join("")}
            </div>
            <div style="font-size:13px; color:#1f2937; line-height:1.65; background:#f8fafc; padding:10px; border-radius:8px;">
              ${escapeHtml(r.aiText)}
            </div>
            <div style="display:flex; justify-content:space-between; align-items:center; margin-top:10px;">
              <span style="font-size:11px; color:#6b7280;">点评老师：${escapeHtml(r.teacherName)}</span>
              <button class="btn-soft btn-sm" onclick="window.DanceMVP.toast('家长点赞已反馈给老师，并弹出分享朋友圈引导')">❤️ 感谢老师 / 晒娃</button>
            </div>
          </div>`
          )
          .join("")}
      `;
    } else if (ui.parentTab === "report") {
      const stu =
        state.students.find((s) => s.id === ui.selectedReportStudentId) || state.students[0];
      const completed = Math.max(1, stu.totalLessons - stu.remainingLessons);

      body.innerHTML = `
        <div class="growth-banner">
          <div style="font-size:11px; opacity:0.85;">${escapeHtml(stu.studioName)} · 专属成长档案</div>
          <div style="font-size:19px; font-weight:800; margin-top:4px;">${escapeHtml(stu.name)} 阶段学习成长报告</div>
          <div style="font-size:12px; opacity:0.85; margin-top:2px;">指导老师：${escapeHtml(state.teacherName)}</div>

          <div class="growth-stat-grid">
            <div class="growth-stat-item">
              <div style="font-size:16px; font-weight:800;">${completed} 节</div>
              <div style="font-size:11px; opacity:0.85;">累计完成</div>
            </div>
            <div class="growth-stat-item">
              <div style="font-size:16px; font-weight:800;">${stu.attendanceRate}%</div>
              <div style="font-size:11px; opacity:0.85;">出勤表现</div>
            </div>
            <div class="growth-stat-item">
              <div style="font-size:16px; font-weight:800;">${stu.unlockedSkills.length} 项</div>
              <div style="font-size:11px; opacity:0.85;">解锁技能</div>
            </div>
          </div>
        </div>

        <div class="wx-notice-card">
          <div style="font-weight:700; font-size:13px; margin-bottom:8px;">🏅 本阶段已掌握核心技能</div>
          <div style="display:flex; flex-wrap:wrap; gap:6px;">
            ${stu.unlockedSkills
              .map((sk) => `<span class="pill-tag coral">★ ${escapeHtml(sk)}</span>`)
              .join("")}
          </div>
          <div style="font-weight:700; font-size:13px; margin:12px 0 6px;">👩‍🏫 老师阶段总评与下阶段建议</div>
          <div style="font-size:12px; color:#374151; line-height:1.65;">
            ${escapeHtml(stu.name)}在本阶段学习中展现了很好的韧性与节奏感，目前已具备向下一阶段进阶的条件。建议保持每周固定训练频率，避免动作记忆断层。
          </div>

          <div class="wx-cta-box">
            <div style="font-size:12px; font-weight:700; color:#15803d;">
              📌 温馨续报提示（当前剩余 ${stu.remainingLessons} 课时）
            </div>
            <div style="font-size:12px; color:#166534; margin-top:4px; line-height:1.5;">
              为锁定原班黄金时段名额，请家长联系<b>「${escapeHtml(
                stu.studioName
              )}」前台或课程顾问</b>办理续费手续（本报告仅展示学习成果，不直接线上代收学费）。
            </div>
            <button class="btn-primary btn-sm" style="width:100%; margin-top:8px; background:#07c160; box-shadow:none;" onclick="window.DanceMVP.toast('已唤起机构课程顾问微信名片/预约到店登记')">
              联系机构顾问预约续班名额
            </button>
          </div>
        </div>
      `;
    } else {
      body.innerHTML = `
        <div class="wx-notice-card" style="background:#f9fafb;">
          <div style="font-weight:700; font-size:13px;">🎬 学员专属舞蹈卡点大片</div>
          <div style="font-size:12px; color:#6b7280; margin-top:2px;">支持一键保存发朋友圈 / 小红书，带机构专属品牌角标，天然口碑裂变招生！</div>
        </div>
        ${ui.publishedVideos
          .map(
            (v) => `
          <div class="wx-notice-card">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
              <span style="font-weight:700; font-size:14px;">${escapeHtml(v.studentName)} · 课堂风采短片</span>
              <span style="font-size:11px; color:#9ca3af;">${escapeHtml(v.date)}</span>
            </div>
            <div style="font-size:11px; color:#6b7280; margin-bottom:8px;">模板：${escapeHtml(
              v.templateName
            )} · ${escapeHtml(v.studioName)}</div>
            ${
              v.videoUrl
                ? `<video src="${v.videoUrl}" controls playsinline style="width:100%; border-radius:10px; max-height:260px; background:#000;"></video>`
                : `<div style="background:linear-gradient(135deg,#1d142c,#6b274b); color:#fff; border-radius:12px; padding:26px 14px; text-align:center;">
                    <div style="font-size:26px;">💃✨</div>
                    <div style="font-size:13px; font-weight:700; margin-top:6px;">卡点成片已就绪</div>
                    <div style="font-size:11px; opacity:0.8; margin-top:2px;">可在左侧点击「导出成片(.webm)」生成可播放真实视频</div>
                  </div>`
            }
            <div style="display:flex; gap:8px; margin-top:8px;">
              <button class="btn-soft btn-sm" style="flex:1;" onclick="window.DanceMVP.toast('已生成带机构角标的朋友圈晒娃海报')">转发朋友圈炫娃</button>
              <button class="btn-secondary btn-sm" style="flex:1;" onclick="window.DanceMVP.toast('跳转联系机构试听报名页')">好友扫码约试听</button>
            </div>
          </div>`
          )
          .join("")}
      `;
    }
  }

  // =============================================
  // 切换 Tab 与初始化绑定
  // =============================================
  function switchTeacherTab(tab) {
    if (tab !== "prep" && audio.isMetronomeRunning()) {
      audio.stopMetronome();
    }
    if (tab !== "editor" && beatEditor.isPlaying()) {
      beatEditor.stopPreview();
    }
    ui.teacherTab = tab;
    document.querySelectorAll(".bottom-nav .nav-item").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === tab);
    });
    renderTeacherActiveTab(store.getState());
  }

  function renderTeacherActiveTab(state) {
    if (ui.teacherTab === "prep") renderPrepTab(state);
    else if (ui.teacherTab === "review") renderReviewTab(state);
    else if (ui.teacherTab === "crm") renderCrmTab(state);
    else renderEditorTab(state);
  }

  function renderAll(state) {
    renderHeader(state);
    renderTeacherActiveTab(state);
    renderParentSimulator(state);
  }

  function applyViewMode(mode) {
    ui.viewMode = mode;
    document.querySelectorAll("[data-view-mode]").forEach((b) =>
      b.classList.toggle("active", b.dataset.viewMode === mode)
    );
    const shell = document.getElementById("stageShell");
    shell.classList.remove("mode-dual", "mode-teacher", "mode-parent");
    shell.classList.add(`mode-${ui.viewMode}`);
  }

  function init() {
    // 顶部视图模式切换（手机端默认高亮“教师端 App”）
    applyViewMode(window.innerWidth <= 900 ? "teacher" : "dual");
    document.querySelectorAll("[data-view-mode]").forEach((btn) => {
      btn.addEventListener("click", () => applyViewMode(btn.dataset.viewMode));
    });

    // 底部 4 个工作流 Tab
    document.querySelectorAll(".bottom-nav .nav-item").forEach((btn) => {
      btn.addEventListener("click", () => switchTeacherTab(btn.dataset.tab));
    });

    // 家长端顶部 3 个预览 Tab
    document.querySelectorAll("[data-parent-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        ui.parentTab = btn.dataset.parentTab;
        renderParentSimulator(store.getState());
      });
    });

    // 机构筛选
    document.getElementById("studioFilter").addEventListener("change", (e) => {
      store.update((s) => {
        s.activeStudioId = e.target.value;
      });
    });

    // 重置演示数据
    document.getElementById("btnResetDemo").addEventListener("click", () => {
      ui.reviewDrafts = {};
      store.reset();
      showToast("已恢复初始演示数据");
    });

    // 点击遮罩关闭弹窗
    document.getElementById("modalBackdrop").addEventListener("click", (e) => {
      if (e.target.id === "modalBackdrop") closeModal();
    });

    ns.toast = showToast;
    store.subscribe(renderAll);
    renderAll(store.getState());
  }

  document.addEventListener("DOMContentLoaded", init);
})(window.DanceMVP);
