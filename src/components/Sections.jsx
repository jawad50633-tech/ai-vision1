import { GESTURES } from '../lib/gestures.js';

export function Navbar() {
  const links = [['Home', '#home'], ['Live Tracking', '#live'], ['Gestures', '#gestures'], ['About', '#about'], ['Settings', '#settings']];
  return (
    <nav className="sticky top-0 z-30 border-b border-white/10 bg-bg/80 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
        <a href="#home" className="font-bold tracking-wide text-accent">AI VISION</a>
        <div className="flex gap-4 overflow-x-auto text-sm text-slate-300">
          {links.map(([n, h]) => <a key={n} href={h} className="whitespace-nowrap hover:text-white">{n}</a>)}
        </div>
      </div>
    </nav>
  );
}

export function Hero({ onStart }) {
  return (
    <header id="home" className="mx-auto max-w-6xl px-4 pb-10 pt-20 text-center">
      <h1 className="mx-auto max-w-3xl text-4xl font-bold leading-tight sm:text-6xl">Experience AI Hand Tracking in Real Time.</h1>
      <p className="mx-auto mt-5 max-w-xl text-lg text-slate-400">Interact with artificial intelligence through natural hand gestures powered by computer vision.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <a href="#live" className="btn-primary" onClick={onStart}>START TRACKING</a>
        <a href="#gestures" className="btn-ghost">EXPLORE GESTURES</a>
      </div>
    </header>
  );
}

export function GestureLibrary({ current }) {
  return (
    <section id="gestures" className="mx-auto max-w-6xl px-4 py-16">
      <h2 className="text-2xl font-semibold">Gesture library</h2>
      <p className="mt-1 mb-6 text-slate-400">Recognized from the 21 landmarks of each hand. The card for your current gesture lights up.</p>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
        {GESTURES.map((g) => (
          <div key={g.id} className={`glass p-4 transition ${current === g.id ? 'border-accent shadow-[0_0_20px_rgb(var(--accent)/.35)]' : ''}`}>
            <div className="text-4xl" aria-hidden>{g.emoji}</div>
            <div className="mt-2 font-semibold">{g.id}</div>
            <p className="mt-1 text-sm text-slate-400">{g.desc}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

export function Analytics({ info, running }) {
  const m = Math.floor(info.duration / 60), s = Math.floor(info.duration % 60);
  const cards = [
    ['Gestures detected', info.total], ['Current gesture', info.gesture],
    ['Average FPS', info.avgFps || 0], ['Hands detected', info.hands.length],
    ['Tracking time', running ? `${m}:${String(s).padStart(2, '0')}` : '0:00']
  ];
  return (
    <section id="analytics" className="mx-auto max-w-6xl px-4 py-16">
      <h2 className="mb-6 text-2xl font-semibold">Analytics</h2>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        {cards.map(([l, v]) => (
          <div key={l} className="glass p-4"><div className="text-sm text-slate-400">{l}</div><div className="mt-1 break-words text-xl font-semibold">{v}</div></div>
        ))}
      </div>
    </section>
  );
}

export function Settings({ settings, set, devices, deviceId, onDevice }) {
  const Toggle = ({ k, label }) => (
    <label className="flex items-center justify-between gap-3 py-2">
      <span>{label}</span>
      <input type="checkbox" className="h-5 w-5 accent-cyan-400" checked={settings[k]} onChange={(e) => set({ ...settings, [k]: e.target.checked })} />
    </label>
  );
  return (
    <section id="settings" className="mx-auto max-w-6xl px-4 py-16">
      <h2 className="mb-6 text-2xl font-semibold">Settings</h2>
      <div className="glass grid gap-6 p-6 md:grid-cols-2">
        <div className="space-y-4">
          <label className="block">Camera
            <select className="mt-1 w-full rounded-lg border border-white/15 bg-bg p-2" value={deviceId} onChange={(e) => onDevice(e.target.value)}>
              <option value="">Default camera</option>
              {devices.map((d, i) => <option key={d.deviceId} value={d.deviceId}>{d.label || `Camera ${i + 1}`}</option>)}
            </select>
          </label>
          <label className="block">Detection sensitivity: {Math.round(settings.sensitivity * 100)}%
            <input type="range" min="0.3" max="0.9" step="0.05" className="mt-1 w-full accent-cyan-400" value={settings.sensitivity} onChange={(e) => set({ ...settings, sensitivity: +e.target.value })} />
            <span className="text-xs text-slate-400">Lower finds hands more easily. Higher gives fewer false detections.</span>
          </label>
          <label className="block">Tracking mode
            <select className="mt-1 w-full rounded-lg border border-white/15 bg-bg p-2" value={settings.numHands} onChange={(e) => set({ ...settings, numHands: +e.target.value })}>
              <option value={1}>One hand</option><option value={2}>Two hands</option>
            </select>
          </label>
        </div>
        <div className="divide-y divide-white/10">
          <Toggle k="showLandmarks" label="Show landmarks" />
          <Toggle k="showSkeleton" label="Show skeleton" />
          <Toggle k="showOverlay" label="Show gesture overlay" />
          <Toggle k="showFps" label="Show FPS" />
        </div>
      </div>
    </section>
  );
}

export function About() {
  return (
    <section id="about" className="mx-auto max-w-6xl px-4 py-16">
      <h2 className="mb-3 text-2xl font-semibold">About</h2>
      <p className="max-w-3xl text-slate-300">AI Vision runs Google's MediaPipe Hand Landmarker in your browser. Each frame yields 21 3D landmarks per hand. Gestures are classified from finger extension ratios and fingertip distances, then stabilized with a majority vote over recent frames so labels don't flicker.</p>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="border-t border-white/10 py-10 text-center text-sm text-slate-400">
      <p>Built with React, Tailwind CSS, MediaPipe Tasks Vision, WebRTC and Canvas.</p>
      <p className="mt-1">Privacy: video is processed locally in your browser. Nothing is uploaded or stored, and the camera is released when you stop.</p>
      <p className="mt-1">Hand model by Google MediaPipe (Apache 2.0).</p>
    </footer>
  );
}
