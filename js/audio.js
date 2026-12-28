/* 舞师工作台 MVP — Web Audio 节拍器与卡点律动合成器 */
window.DanceMVP = window.DanceMVP || {};

(function (ns) {
  let ctx = null;
  let metroTimer = null;
  let metroRunning = false;
  let metroBeat = 0;

  function ensureContext() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    }
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playClick(isStrong, destNode) {
    const audioCtx = ensureContext();
    if (!audioCtx) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = isStrong ? "triangle" : "sine";
    osc.frequency.setValueAtTime(isStrong ? 920 : 620, now);
    gain.gain.setValueAtTime(isStrong ? 0.35 : 0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

    osc.connect(gain);
    gain.connect(destNode || audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  function playKick(now, destNode) {
    const audioCtx = ensureContext();
    if (!audioCtx) return;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.14);
    gain.gain.setValueAtTime(0.65, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(gain);
    gain.connect(destNode || audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.23);
  }

  function playSnare(now, destNode) {
    const audioCtx = ensureContext();
    if (!audioCtx) return;
    const bufferSize = Math.floor(audioCtx.sampleRate * 0.12);
    const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.32));
    }
    const noise = audioCtx.createBufferSource();
    noise.buffer = buffer;

    const filter = audioCtx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.setValueAtTime(900, now);

    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(0.32, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.12);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(destNode || audioCtx.destination);
    noise.start(now);
  }

  function playSynthChord(now, beatInBar, templateId, destNode) {
    const audioCtx = ensureContext();
    if (!audioCtx) return;
    const scaleMap = {
      bt1: [523.25, 659.25, 783.99, 659.25], // 明亮少儿大调
      bt2: [220, 261.63, 293.66, 329.63], // 街舞小调律动
      bt3: [293.66, 349.23, 440, 392], // 爵士质感
      bt4: [392, 440, 523.25, 587.33] // 国风五声
    };
    const notes = scaleMap[templateId] || scaleMap.bt1;
    const freq = notes[beatInBar % notes.length];

    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = templateId === "bt4" ? "sine" : "triangle";
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

    osc.connect(gain);
    gain.connect(destNode || audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  ns.audio = {
    isMetronomeRunning() {
      return metroRunning;
    },
    startMetronome(bpm, onBeat) {
      this.stopMetronome();
      ensureContext();
      metroRunning = true;
      metroBeat = 0;
      const intervalMs = Math.max(200, Math.round(60000 / (bpm || 100)));

      const tick = () => {
        if (!metroRunning) return;
        const beatInEight = metroBeat % 8;
        playClick(beatInEight === 0);
        if (onBeat) onBeat(beatInEight);
        metroBeat += 1;
      };
      tick();
      metroTimer = setInterval(tick, intervalMs);
    },
    stopMetronome() {
      metroRunning = false;
      if (metroTimer) {
        clearInterval(metroTimer);
        metroTimer = null;
      }
    },
    triggerGrooveBeat(beatIndex, templateId, destNode) {
      const audioCtx = ensureContext();
      if (!audioCtx) return;
      const now = audioCtx.currentTime;
      const mod = beatIndex % 4;
      if (mod === 0 || mod === 2) {
        playKick(now, destNode);
      }
      if (mod === 1 || mod === 3) {
        playSnare(now, destNode);
      }
      playSynthChord(now, mod, templateId, destNode);
    },
    createRecordDestination() {
      const audioCtx = ensureContext();
      if (!audioCtx || !audioCtx.createMediaStreamDestination) return null;
      return audioCtx.createMediaStreamDestination();
    }
  };
})(window.DanceMVP);
