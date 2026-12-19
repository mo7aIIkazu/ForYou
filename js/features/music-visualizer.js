/**
 * ForYou — Floating Rose-Gradient Music Visualizer (ES Module)
 * Exports `initMusicVisualizer` for `js/features/music.js`.
 *
 * NOTE: Do NOT add a classic <script src="js/features/music-visualizer.js"> tag
 * in index.html — `music.js` already imports this file as an ES module.
 */

const STYLE_ID = "foryou-visualizer-styles";
const CONTAINER_ID = "musicVisualizer";

let activeApi = null;

function injectStyles() {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = `
    .music-visualizer {
      position: fixed;
      left: 50%;
      bottom: 20px;
      z-index: 40;
      display: flex;
      align-items: flex-end;
      justify-content: center;
      gap: 0.2cm;
      width: min(92vw, 920px);
      height: clamp(92px, 16vh, 160px);
      padding: 0 12px;
      pointer-events: none;
      opacity: 0;
      transform: translate(-50%, 18px) scaleY(0.92);
      transform-origin: bottom center;
      transition:
        opacity 0.6s ease,
        transform 0.6s cubic-bezier(0.22, 1, 0.36, 1);
      will-change: opacity, transform;
    }

    .music-visualizer.is-active {
      opacity: 0.56;
      transform: translate(-50%, 0) scaleY(1);
      animation: musicVisualizerFloat 4.8s ease-in-out infinite;
    }

    .music-visualizer .viz-bar {
      flex: 0 0 0.5cm;
      width: 0.5cm;
      height: 100%;
      border-radius: 999px 999px 4px 4px;
      background: linear-gradient(
        to top,
        rgba(156, 41, 72, 0.42) 0%,
        rgba(181, 46, 80, 0.58) 38%,
        rgba(255, 120, 159, 0.72) 76%,
        rgba(240, 179, 191, 0.92) 100%
      );
      box-shadow:
        0 0 12px rgba(255, 120, 159, 0.5),
        0 0 26px rgba(181, 46, 80, 0.36);
      transform: scaleY(0.06);
      transform-origin: bottom center;
      will-change: transform;
    }

    @keyframes musicVisualizerFloat {
      0%, 100% { transform: translate(-50%, 0) scaleY(1); }
      50% { transform: translate(-50%, -6px) scaleY(1); }
    }

    @media (max-width: 600px) {
      .music-visualizer {
        bottom: 16px;
        width: calc(100vw - 24px);
        height: clamp(72px, 13vh, 118px);
        gap: 0.2cm;
        padding: 0 8px;
      }
      .music-visualizer .viz-bar {
        flex: 0 0 0.5cm;
        width: 0.5cm;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .music-visualizer,
      .music-visualizer.is-active {
        animation: none !important;
        transition: opacity 0.25s ease !important;
        transform: translate(-50%, 0) !important;
      }
    }
  `;
  document.head.appendChild(style);
}

function resolveAudioElement(target) {
  if (target instanceof HTMLMediaElement) return target;
  if (target && target.audio instanceof HTMLMediaElement) return target.audio;
  if (typeof target === "string") {
    return document.querySelector(target);
  }
  return document.getElementById("music") || document.querySelector("audio");
}

function measureCmPx(cmValue) {
  const probe = document.createElement("div");
  probe.style.cssText = `position:absolute;visibility:hidden;pointer-events:none;width:${cmValue}cm;height:1px;`;
  document.body.appendChild(probe);
  const px = probe.getBoundingClientRect().width;
  probe.remove();
  return px > 0 ? px : cmValue * 37.7952755906;
}

const NOOP_API = {
  resume: () => {},
  play: () => {},
  pause: () => {},
  stop: () => {},
  start: () => {},
  update: () => {},
  resize: () => {},
  destroy: () => {},
  dispose: () => {},
  cleanup: () => {},
};

/**
 * Initialize the floating rose-gradient music visualizer.
 * Returns a controller object with `resume`, `play`, `pause`, `stop`, `destroy`, `dispose`, and `cleanup`.
 */
export function initMusicVisualizer(target) {
  if (activeApi) {
    return activeApi;
  }

  const audio = resolveAudioElement(target);
  if (!audio) {
    return NOOP_API;
  }

  injectStyles();

  let container = document.getElementById(CONTAINER_ID);
  if (!container) {
    container = document.createElement("div");
    container.id = CONTAINER_ID;
    container.className = "music-visualizer";
    container.setAttribute("aria-hidden", "true");
    document.body.appendChild(container);
  }

  const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)");

  let audioCtx = null;
  let analyser = null;
  let sourceNode = null;
  let freqData = null;
  let useWebAudio = true;

  let bars = [];
  let levels = [];
  let rafId = null;
  let isPlaying = !audio.paused && !audio.ended;
  let lastTime = 0;

  function rebuildBars() {
    const barPx = measureCmPx(0.5);
    const gapPx = measureCmPx(0.2);
    const style = window.getComputedStyle(container);
    const padX =
      parseFloat(style.paddingLeft || "0") +
      parseFloat(style.paddingRight || "0");
    const available = Math.max(barPx, container.clientWidth - padX);
    const count = Math.max(
      4,
      Math.min(34, Math.floor((available + gapPx) / (barPx + gapPx)))
    );

    if (bars.length === count) return;

    const frag = document.createDocumentFragment();
    bars = [];
    levels = new Array(count).fill(0.06);

    for (let i = 0; i < count; i++) {
      const bar = document.createElement("span");
      bar.className = "viz-bar";
      frag.appendChild(bar);
      bars.push(bar);
    }

    container.replaceChildren(frag);
  }

  function ensureAudioContext() {
    if (!useWebAudio) return false;
    if (audioCtx && analyser) {
      if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
      return true;
    }

    const AudioContextCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextCtor) {
      useWebAudio = false;
      return false;
    }

    try {
      audioCtx = new AudioContextCtor();
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 128;
      analyser.smoothingTimeConstant = 0.8;
      sourceNode = audioCtx.createMediaElementSource(audio);
      sourceNode.connect(analyser);
      analyser.connect(audioCtx.destination);
      freqData = new Uint8Array(analyser.frequencyBinCount);
      if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
      return true;
    } catch {
      useWebAudio = false;
      return false;
    }
  }

  function computeTarget(i, count, nowSec, binValues) {
    const center = (count - 1) / 2;
    const dist = Math.abs(i - center) / Math.max(1, center);
    const envelope = 1 - Math.pow(dist, 1.65) * 0.48;

    if (binValues) {
      const usable = Math.max(1, Math.floor(binValues.length * 0.72));
      const idx = Math.min(usable - 1, Math.floor(dist * (usable - 1)));
      const raw = binValues[idx] / 255;
      return Math.max(0.08, Math.min(1, Math.pow(raw, 1.15) * envelope));
    }

    const w1 = Math.sin(nowSec * 3.1 + i * 0.52) * 0.5 + 0.5;
    const w2 = Math.sin(nowSec * 1.9 - i * 0.34) * 0.5 + 0.5;
    const beat = Math.pow(Math.sin(nowSec * 2.15) * 0.5 + 0.5, 3) * 0.3;
    return Math.max(
      0.1,
      Math.min(0.95, (0.14 + (w1 * 0.6 + w2 * 0.4 + beat) * 0.74) * envelope)
    );
  }

  function renderFrame(timestamp) {
    if (!bars.length) {
      rafId = null;
      return;
    }

    const dt = lastTime ? Math.min(0.08, (timestamp - lastTime) / 1000) : 0.016;
    lastTime = timestamp;
    const nowSec = timestamp / 1000;

    let binValues = null;
    if (isPlaying && analyser && freqData && audioCtx?.state === "running") {
      analyser.getByteFrequencyData(freqData);
      let sum = 0;
      for (let i = 0; i < freqData.length; i++) sum += freqData[i];
      if (sum > 0) binValues = freqData;
    }

    let maxActive = 0;
    const attack = 1 - Math.exp(-16 * dt);
    const decay = 1 - Math.exp(-7 * dt);

    for (let i = 0; i < bars.length; i++) {
      const target = isPlaying
        ? reducedMotion?.matches
          ? 0.38
          : computeTarget(i, bars.length, nowSec, binValues)
        : 0.06;
      const curr = levels[i];
      const next = curr + (target - curr) * (target > curr ? attack : decay);
      levels[i] = next;
      if (next > maxActive) maxActive = next;
      bars[i].style.transform = `scaleY(${next.toFixed(4)})`;
    }

    if (isPlaying || maxActive > 0.068) {
      rafId = window.requestAnimationFrame(renderFrame);
    } else {
      rafId = null;
      lastTime = 0;
    }
  }

  function startLoop() {
    if (rafId === null) {
      lastTime = 0;
      rafId = window.requestAnimationFrame(renderFrame);
    }
  }

  function handlePlay() {
    isPlaying = true;
    rebuildBars();
    ensureAudioContext();
    container.classList.add("is-active");
    startLoop();
  }

  function handlePause() {
    isPlaying = false;
    container.classList.remove("is-active");
    startLoop();
  }

  function cleanup() {
    isPlaying = false;
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
    window.removeEventListener("resize", rebuildBars);
    audio.removeEventListener("play", handlePlay);
    audio.removeEventListener("pause", handlePause);
    audio.removeEventListener("ended", handlePause);
    audio.removeEventListener("emptied", handlePause);
    container.classList.remove("is-active");
    if (audioCtx && audioCtx.state !== "closed") {
      audioCtx.close().catch(() => {});
    }
    activeApi = null;
  }

  rebuildBars();
  window.addEventListener("resize", rebuildBars, { passive: true });
  audio.addEventListener("play", handlePlay);
  audio.addEventListener("pause", handlePause);
  audio.addEventListener("ended", handlePause);
  audio.addEventListener("emptied", handlePause);

  if (isPlaying) handlePlay();

  activeApi = {
    resume() {
      ensureAudioContext();
      if (!audio.paused && !audio.ended) handlePlay();
    },
    play: handlePlay,
    pause: handlePause,
    stop: handlePause,
    start: handlePlay,
    update() {
      rebuildBars();
      startLoop();
    },
    resize: rebuildBars,
    destroy: cleanup,
    dispose: cleanup,
    cleanup,
  };

  return activeApi;
}

export default initMusicVisualizer;