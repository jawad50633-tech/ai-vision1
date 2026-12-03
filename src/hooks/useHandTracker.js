import { useCallback, useRef, useState } from 'react';
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import { classify, GESTURE_IDS } from '../lib/gestures.js';

const WASM = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm';
const MODEL = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
const NONE = 'NO HAND DETECTED';
const TIPS = [4, 8, 12, 16, 20];

const explain = (e) => {
  if (e?.message === 'INSECURE') return 'Camera API unavailable. Open the app on localhost or over HTTPS.';
  if (e?.name === 'NotAllowedError') return 'Camera permission was denied. Allow camera access in your browser settings, then press Start Camera.';
  if (e?.name === 'NotFoundError') return 'No camera found. Connect a webcam and try again.';
  if (e?.name === 'NotReadableError') return 'The camera is in use by another app. Close it and try again.';
  return `Could not start tracking: ${e?.message || e}`;
};

function draw(ctx, h, c, s, color) {
  const W = c.width, H = c.height, k = W / 640;
  const P = h.lm.map((p) => [p.x * W, p.y * H]);
  if (s.showSkeleton) {
    ctx.fillStyle = `rgba(${color},.12)`;
    ctx.beginPath();
    [0, 1, 5, 9, 13, 17].forEach((i, n) => (n ? ctx.lineTo(...P[i]) : ctx.moveTo(...P[i])));
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = `rgba(${color},.9)`; ctx.lineWidth = 2.5 * k; ctx.lineCap = 'round';
    HandLandmarker.HAND_CONNECTIONS.forEach(({ start, end }) => {
      ctx.beginPath(); ctx.moveTo(...P[start]); ctx.lineTo(...P[end]); ctx.stroke();
    });
  }
  if (s.showLandmarks) {
    P.forEach(([x, y], i) => {
      const tip = TIPS.includes(i);
      ctx.beginPath(); ctx.arc(x, y, (tip ? 5 : 3.5) * k, 0, 7);
      ctx.fillStyle = tip ? `rgb(${color})` : '#fff'; ctx.fill();
      ctx.strokeStyle = `rgba(${color},.6)`; ctx.lineWidth = 1.5 * k; ctx.stroke();
    });
  }
  const xs = P.map((p) => p[0]), ys = P.map((p) => p[1]), pad = 18 * k, L = 16 * k;
  const x0 = Math.min(...xs) - pad, x1 = Math.max(...xs) + pad, y0 = Math.min(...ys) - pad, y1 = Math.max(...ys) + pad;
  ctx.strokeStyle = `rgba(${color},.8)`; ctx.lineWidth = 2 * k;
  [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]].forEach(([x, y, sx, sy]) => {
    ctx.beginPath(); ctx.moveTo(x + sx * L, y); ctx.lineTo(x, y); ctx.lineTo(x, y + sy * L); ctx.stroke();
  });
}

export function useHandTracker(settings, onGesture) {
  const videoRef = useRef(null), canvasRef = useRef(null);
  const S = useRef(settings); S.current = settings;
  const CB = useRef(onGesture); CB.current = onGesture;
  const live = useRef({ hands: [], gesture: NONE, conf: 0 });
  const R = useRef({ run: false, raf: 0, stream: null, lm: null, hist: [], stable: NONE, lastT: -1, prev: 0, fps: 0, lastUI: 0, total: 0, fpsSum: 0, fpsN: 0, t0: 0, key: '' });
  const [running, setRunning] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [devices, setDevices] = useState([]);
  const [dims, setDims] = useState({ w: 16, h: 9 });
  const [info, setInfo] = useState({ gesture: NONE, conf: 0, fps: 0, hands: [], total: 0, avgFps: 0, duration: 0 });

  const stop = useCallback(() => {
    const r = R.current;
    r.run = false; cancelAnimationFrame(r.raf);
    r.stream?.getTracks().forEach((t) => t.stop()); r.stream = null; // release camera
    if (videoRef.current) videoRef.current.srcObject = null;
    const c = canvasRef.current; c?.getContext('2d').clearRect(0, 0, c.width, c.height);
    live.current = { hands: [], gesture: NONE, conf: 0 };
    setRunning(false);
    setInfo((i) => ({ ...i, gesture: NONE, conf: 0, fps: 0, hands: [] }));
  }, []);

  const loop = () => {
    const r = R.current;
    if (!r.run) return;
    r.raf = requestAnimationFrame(loop);
    const v = videoRef.current, c = canvasRef.current, s = S.current;
    if (!v || !c || v.readyState < 2 || v.currentTime === r.lastT) return;
    r.lastT = v.currentTime;
    const key = `${s.numHands}-${s.sensitivity}`;
    if (r.key !== key) {
      r.key = key;
      r.lm.setOptions({ numHands: s.numHands, minHandDetectionConfidence: s.sensitivity, minHandPresenceConfidence: s.sensitivity, minTrackingConfidence: s.sensitivity });
    }
    const now = performance.now();
    const res = r.lm.detectForVideo(v, now);
    const dt = now - (r.prev || now); r.prev = now;
    if (dt > 0) r.fps = r.fps ? r.fps * 0.9 + 0.1 * (1000 / dt) : 1000 / dt;
    if (c.width !== v.videoWidth) { c.width = v.videoWidth; c.height = v.videoHeight; }
    const ctx = c.getContext('2d'); ctx.clearRect(0, 0, c.width, c.height);
    const color = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim().split(/\s+/).join(',');

    const hands = res.landmarks.map((lm, i) => {
      // Camera frames are not mirrored, so MediaPipe's handedness is swapped.
      const label = res.handedness[i]?.[0]?.categoryName === 'Left' ? 'Right' : 'Left';
      const k = classify(lm);
      return { lm, label, gesture: k.confidence >= s.sensitivity * 0.8 ? k.gesture : 'UNKNOWN', conf: k.confidence, fingers: k.fingers };
    });
    hands.forEach((h) => draw(ctx, h, c, s, color));

    // Stabilisation: majority vote over the last 8 frames for the primary hand.
    r.hist.push(hands[0] ? hands[0].gesture : NONE);
    if (r.hist.length > 8) r.hist.shift();
    const counts = {};
    r.hist.forEach((g) => (counts[g] = (counts[g] || 0) + 1));
    const [top, n] = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
    if (top !== r.stable && n >= 5) {
      r.stable = top;
      if (GESTURE_IDS.includes(top)) { r.total++; CB.current?.(top); }
    }
    if (hands[0]) hands[0].gesture = r.stable;
    const conf = hands[0]?.conf || 0;
    live.current = { hands, gesture: r.stable, conf, t: now };

    if (now - r.lastUI > 100) { // throttle React updates
      r.lastUI = now; r.fpsSum += r.fps; r.fpsN++;
      setInfo({
        gesture: r.stable, conf, fps: Math.round(r.fps), total: r.total,
        avgFps: Math.round(r.fpsSum / r.fpsN), duration: (now - r.t0) / 1000,
        hands: hands.map((h) => ({ label: h.label, gesture: h.gesture, conf: h.conf, fingers: h.fingers, idx: h.lm[8], wrist: h.lm[0] }))
      });
    }
  };

  const start = useCallback(async (deviceId) => {
    const r = R.current;
    stop(); setError(null); setLoading(true);
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('INSECURE');
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { ...(deviceId ? { deviceId: { exact: deviceId } } : { facingMode: 'user' }), width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false
      });
      r.stream = stream;
      const v = videoRef.current; v.srcObject = stream; await v.play();
      setDevices((await navigator.mediaDevices.enumerateDevices()).filter((x) => x.kind === 'videoinput'));
      setDims({ w: v.videoWidth, h: v.videoHeight });
      if (!r.lm) {
        const fs = await FilesetResolver.forVisionTasks(WASM);
        const s = S.current;
        const mk = (delegate) => HandLandmarker.createFromOptions(fs, { baseOptions: { modelAssetPath: MODEL, delegate }, runningMode: 'VIDEO', numHands: s.numHands, minHandDetectionConfidence: s.sensitivity, minHandPresenceConfidence: s.sensitivity, minTrackingConfidence: s.sensitivity });
        try { r.lm = await mk('GPU'); } catch { r.lm = await mk('CPU'); }
      }
      Object.assign(r, { run: true, t0: performance.now(), lastT: -1, hist: [], stable: NONE, total: 0, fpsSum: 0, fpsN: 0, fps: 0, prev: 0, key: '' });
      setRunning(true); loop();
    } catch (e) { stop(); setError(explain(e)); }
    finally { setLoading(false); }
  }, [stop]);

  return { videoRef, canvasRef, live, running, loading, error, devices, dims, info, start, stop };
}
