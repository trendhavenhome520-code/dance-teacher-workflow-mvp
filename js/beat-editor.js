/* 舞师工作台 MVP — AI 舞蹈音乐卡点自动剪辑预览与 WebM 导出引擎 */
window.DanceMVP = window.DanceMVP || {};

(function (ns) {
  let rafId = null;
  let playing = false;
  let startTime = 0;
  let lastBeatIndex = -1;
  let flashAlpha = 0;
  let pulseScale = 1;
  let particles = [];
  let userMediaClips = []; // { id, title, type: 'video'|'image', el, url }
  let activeRecordDest = null;

  function initParticles(count) {
    particles = [];
    for (let i = 0; i < count; i++) {
      particles.push({
        x: Math.random(),
        y: Math.random(),
        r: 1.5 + Math.random() * 3.5,
        vy: 0.002 + Math.random() * 0.005,
        alpha: 0.3 + Math.random() * 0.7
      });
    }
  }
  initParticles(28);

  function drawCoverMedia(ctx, mediaEl, cw, ch, scale, isVideo) {
    const mw = isVideo ? mediaEl.videoWidth || cw : mediaEl.naturalWidth || cw;
    const mh = isVideo ? mediaEl.videoHeight || ch : mediaEl.naturalHeight || ch;
    const baseRatio = Math.max(cw / mw, ch / mh);
    const drawW = mw * baseRatio * scale;
    const drawH = mh * baseRatio * scale;
    const dx = (cw - drawW) / 2;
    const dy = (ch - drawH) / 2;
    ctx.drawImage(mediaEl, dx, dy, drawW, drawH);
  }

  function drawStylizedDanceCard(ctx, clip, cw, ch, scale, elapsed, template, beatIndex) {
    ctx.save();
    ctx.translate(cw / 2, ch / 2);
    ctx.scale(scale, scale);
    ctx.translate(-cw / 2, -ch / 2);

    const grad = ctx.createLinearGradient(0, 0, cw, ch);
    const palettes = {
      clip1: ["#c9344c", "#ff7c63"],
      clip2: ["#5a33b8", "#a855f7"],
      clip3: ["#d9385a", "#f59e0b"],
      clip4: ["#0f766e", "#34d399"]
    };
    const [c1, c2] = palettes[clip.id] || [template.colorA, template.colorB];
    grad.addColorStop(0, c1);
    grad.addColorStop(1, c2);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, cw, ch);

    // 舞台灯光聚光灯波纹
    const sway = Math.sin(elapsed * 4.2) * 26;
    const radial = ctx.createRadialGradient(cw / 2 + sway, ch * 0.36, 10, cw / 2, ch * 0.42, cw * 0.72);
    radial.addColorStop(0, "rgba(255,255,255,0.34)");
    radial.addColorStop(1, "rgba(0,0,0,0.35)");
    ctx.fillStyle = radial;
    ctx.fillRect(0, 0, cw, ch);

    // 动态剪影舞者图形（随节拍摇摆）
    const bounceY = Math.abs(Math.sin(elapsed * (template.bpm / 60) * Math.PI)) * 10;
    const armAngle = Math.sin(elapsed * 5 + beatIndex) * 0.38;

    ctx.save();
    ctx.translate(cw / 2, ch * 0.46 - bounceY);
    ctx.strokeStyle = "rgba(255,255,255,0.92)";
    ctx.fillStyle = "rgba(255,255,255,0.92)";
    ctx.lineCap = "round";
    ctx.lineWidth = 8;

    // 头部
    ctx.beginPath();
    ctx.arc(0, -56, 18, 0, Math.PI * 2);
    ctx.fill();

    // 躯干
    ctx.beginPath();
    ctx.moveTo(0, -36);
    ctx.lineTo(0, 26);
    ctx.stroke();

    // 左/右手臂随节拍摆动
    ctx.beginPath();
    ctx.moveTo(0, -24);
    ctx.lineTo(-44, -44 + armAngle * 42);
    ctx.moveTo(0, -24);
    ctx.lineTo(44, -14 - armAngle * 42);
    ctx.stroke();

    // 舞姿腿部
    ctx.beginPath();
    ctx.moveTo(0, 26);
    ctx.lineTo(-26, 78);
    ctx.moveTo(0, 26);
    ctx.lineTo(32, 66 - bounceY * 0.6);
    ctx.stroke();
    ctx.restore();

    // 片段主题标签
    ctx.fillStyle = "rgba(0,0,0,0.38)";
    ctx.fillRect(18, ch * 0.67, cw - 36, 56);
    ctx.fillStyle = "#fff";
    ctx.font = "bold 16px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(clip.title, cw / 2, ch * 0.67 + 24);
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.font = "13px sans-serif";
    ctx.fillText(clip.pose, cw / 2, ch * 0.67 + 44);

    ctx.restore();
  }

  function renderFrame(canvas, config, elapsedSec, onBeatUpdate) {
    const ctx = canvas.getContext("2d");
    const cw = canvas.width;
    const ch = canvas.height;
    const { template, clips, fxList, studentName, studioName } = config;

    const beatDuration = 60 / (template.bpm || 120);
    const beatIndex = Math.floor(elapsedSec / beatDuration);
    const cutEvery = template.cutIntervalBeats || 2;
    const clipIndex = Math.floor(beatIndex / cutEvery) % clips.length;
    const activeClip = clips[clipIndex];

    // 触发卡点动作与音效
    if (beatIndex !== lastBeatIndex) {
      lastBeatIndex = beatIndex;
      if (fxList.includes("zoom")) {
        pulseScale = 1.09;
      }
      if (beatIndex % cutEvery === 0 && fxList.includes("flash")) {
        flashAlpha = 0.72;
      }
      if (playing) {
        ns.audio.triggerGrooveBeat(beatIndex, template.id, activeRecordDest);
      }
      if (onBeatUpdate) {
        onBeatUpdate(beatIndex, activeClip);
      }
    }

    // 平滑衰减缩放和闪白
    pulseScale += (1.0 - pulseScale) * 0.16;
    flashAlpha *= 0.84;

    ctx.clearRect(0, 0, cw, ch);

    if (activeClip.isUserFile && activeClip.el) {
      ctx.save();
      if (activeClip.type === "video" && activeClip.el.paused) {
        activeClip.el.play().catch(() => {});
      }
      drawCoverMedia(ctx, activeClip.el, cw, ch, pulseScale, activeClip.type === "video");
      ctx.restore();
    } else {
      drawStylizedDanceCard(ctx, activeClip, cw, ch, pulseScale, elapsedSec, template, beatIndex);
    }

    // 星光粒子特效
    if (fxList.includes("stars")) {
      particles.forEach((p) => {
        p.y -= p.vy;
        if (p.y < 0) p.y = 1;
        ctx.fillStyle = `rgba(255, 240, 180, ${p.alpha})`;
        ctx.beginPath();
        ctx.arc(p.x * cw, p.y * ch, p.r * (pulseScale > 1.03 ? 1.5 : 1), 0, Math.PI * 2);
        ctx.fill();
      });
    }

    // 炫酷霓虹框特效
    if (fxList.includes("neon")) {
      ctx.save();
      ctx.lineWidth = pulseScale > 1.04 ? 8 : 4;
      ctx.strokeStyle = beatIndex % 2 === 0 ? template.colorA : template.colorB;
      ctx.strokeRect(8, 8, cw - 16, ch - 16);
      ctx.restore();
    }

    // 顶部角标与拍子提示
    ctx.fillStyle = "rgba(18, 12, 28, 0.65)";
    ctx.fillRect(14, 14, cw - 28, 34);
    ctx.fillStyle = "#fff";
    ctx.font = "bold 12px sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(`🎵 ${template.name} · ${template.bpm} BPM`, 24, 35);
    ctx.textAlign = "right";
    ctx.fillStyle = "#ffd166";
    ctx.fillText(`拍 ${(beatIndex % 8) + 1}/8`, cw - 24, 35);

    // 底部学员宣传花字与机构水印
    const footerGrad = ctx.createLinearGradient(0, ch - 95, 0, ch);
    footerGrad.addColorStop(0, "rgba(0,0,0,0)");
    footerGrad.addColorStop(1, "rgba(0,0,0,0.82)");
    ctx.fillStyle = footerGrad;
    ctx.fillRect(0, ch - 95, cw, 95);

    ctx.textAlign = "left";
    ctx.fillStyle = "#ffd166";
    ctx.font = "bold 13px sans-serif";
    ctx.fillText(`✨ 今日之星 · ${studentName || "全体学员"}`, 18, ch - 44);
    ctx.fillStyle = "rgba(255,255,255,0.88)";
    ctx.font = "12px sans-serif";
    ctx.fillText(`${studioName || "星光舞蹈"} · 林悦老师课堂实拍`, 18, ch - 22);

    // 闪白转场层
    if (flashAlpha > 0.03) {
      ctx.fillStyle = `rgba(255,255,255,${flashAlpha.toFixed(2)})`;
      ctx.fillRect(0, 0, cw, ch);
    }
  }

  ns.beatEditor = {
    getUserClips() {
      return userMediaClips;
    },
    addUserFiles(fileList) {
      const files = Array.from(fileList || []);
      files.forEach((file, idx) => {
        const url = URL.createObjectURL(file);
        const isVideo = file.type.startsWith("video/");
        const el = document.createElement(isVideo ? "video" : "img");
        el.src = url;
        if (isVideo) {
          el.muted = true;
          el.loop = true;
          el.playsInline = true;
        }
        userMediaClips.push({
          id: `user_${Date.now()}_${idx}`,
          title: file.name.slice(0, 12),
          pose: isVideo ? "本地实拍视频" : "课堂精彩照片",
          emoji: isVideo ? "🎬" : "📸",
          bg: "linear-gradient(135deg,#2b5876,#4e4376)",
          duration: "自动卡点",
          isUserFile: true,
          type: isVideo ? "video" : "image",
          el,
          url
        });
      });
      return userMediaClips;
    },
    isPlaying() {
      return playing;
    },
    startPreview(canvas, config, onBeatUpdate, onStop) {
      this.stopPreview();
      if (!canvas || !config.clips.length) return;
      playing = true;
      lastBeatIndex = -1;
      startTime = performance.now();

      const loop = (now) => {
        if (!playing) return;
        const elapsedSec = (now - startTime) / 1000;
        if (elapsedSec >= config.template.durationSec) {
          this.stopPreview();
          if (onStop) onStop();
          return;
        }
        renderFrame(canvas, config, elapsedSec, onBeatUpdate);
        rafId = requestAnimationFrame(loop);
      };
      rafId = requestAnimationFrame(loop);
    },
    drawStaticFrame(canvas, config) {
      if (!canvas || !config.clips.length) return;
      lastBeatIndex = -1;
      pulseScale = 1;
      flashAlpha = 0;
      renderFrame(canvas, config, 0, null);
    },
    stopPreview() {
      playing = false;
      activeRecordDest = null;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      userMediaClips.forEach((c) => {
        if (c.type === "video" && c.el && !c.el.paused) {
          c.el.pause();
        }
      });
    },
    exportWebm(canvas, config, onBeatUpdate, onSuccess, onError) {
      if (!canvas.captureStream || typeof MediaRecorder === "undefined") {
        onError && onError("当前浏览器不支持直接合成 WebM 视频，请使用最新版 Chrome/Edge 桌面端导出。");
        return;
      }
      this.stopPreview();
      const videoStream = canvas.captureStream(30);
      const audioDest = ns.audio.createRecordDestination();
      activeRecordDest = audioDest;

      let combinedStream = videoStream;
      if (audioDest && audioDest.stream) {
        combinedStream = new MediaStream([
          ...videoStream.getVideoTracks(),
          ...audioDest.stream.getAudioTracks()
        ]);
      }

      const chunks = [];
      let recorder;
      try {
        recorder = new MediaRecorder(combinedStream, { mimeType: "video/webm" });
      } catch (e) {
        recorder = new MediaRecorder(videoStream);
      }

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunks.push(ev.data);
      };
      recorder.onstop = () => {
        activeRecordDest = null;
        const blob = new Blob(chunks, { type: "video/webm" });
        const url = URL.createObjectURL(blob);
        onSuccess && onSuccess(url);
      };

      recorder.start();
      playing = true;
      lastBeatIndex = -1;
      startTime = performance.now();

      const loop = (now) => {
        if (!playing) return;
        const elapsedSec = (now - startTime) / 1000;
        if (elapsedSec >= Math.min(config.template.durationSec, 10)) {
          playing = false;
          recorder.stop();
          return;
        }
        renderFrame(canvas, config, elapsedSec, onBeatUpdate);
        rafId = requestAnimationFrame(loop);
      };
      rafId = requestAnimationFrame(loop);
    }
  };
})(window.DanceMVP);
