import { useEffect, useRef, useState } from 'react';

const FINGERS = ['T', 'I', 'M', 'R', 'P'];

export default function Workspace({ tracker, settings, deviceId }) {
  const { videoRef, canvasRef, running, loading, error, dims, info, start, stop } = tracker;
  const box = useRef(null);
  const [fs, setFs] = useState(false);
  useEffect(() => {
    const f = () => setFs(document.fullscreenElement === box.current);
    document.addEventListener('fullscreenchange', f);
    return () => document.removeEventListener('fullscreenchange', f);
  }, []);
  const ratio = dims.w / dims.h;
  const h0 = info.hands[0];
  const toggleFs = () => (document.fullscreenElement ? document.exitFullscreen() : box.current?.requestFullscreen());

  return (
    <section id="live" className="mx-auto max-w-6xl px-4 py-16">
      <h2 className="text-2xl font-semibold">Live tracking</h2>
      <p className="mt-1 mb-6 text-slate-400">Video stays in your browser. Nothing is recorded or uploaded.</p>
      <div ref={box} className={`glass overflow-hidden p-2 ${fs ? 'flex items-center justify-center !rounded-none bg-black' : ''}`}>
        <div className="relative mx-auto overflow-hidden rounded-xl bg-black/60"
          style={{ aspectRatio: ratio, width: fs ? `min(100vw, calc(100vh * ${ratio}))` : '100%' }}>
          <video ref={videoRef} playsInline muted className="absolute inset-0 h-full w-full -scale-x-100" />
          <canvas ref={canvasRef} className="absolute inset-0 h-full w-full -scale-x-100" />

          {!running && (
            <div className="absolute inset-0 grid place-items-center p-6 text-center">
              <div>
                <p className="text-lg">{loading ? 'Loading hand model…' : 'Camera is off'}</p>
                {error && <p role="alert" className="mx-auto mt-3 max-w-md rounded-lg border border-red-400/40 bg-red-500/10 p-3 text-sm text-red-200">{error}</p>}
                {!loading && <button className="btn-primary mt-4" onClick={() => start(deviceId)}>Start camera</button>}
              </div>
            </div>
          )}

          {running && settings.showOverlay && (
            <>
              <div className="pointer-events-none absolute left-3 top-3 text-sm font-semibold tracking-wide">AI VISION</div>
              <div className="pointer-events-none absolute right-3 top-3 flex items-center gap-2 rounded-full bg-black/50 px-3 py-1 text-xs">
                <span className={`h-2 w-2 rounded-full ${info.hands.length ? 'bg-emerald-400' : 'bg-amber-400'}`} />
                {info.hands.length ? 'TRACKING ACTIVE' : 'SEARCHING'} · LIVE
              </div>
              <div className="pointer-events-none absolute bottom-10 left-3 rounded-xl border border-white/10 bg-black/50 p-3 text-sm backdrop-blur sm:bottom-12">
                <div className="text-lg font-semibold text-accent transition-all">{info.gesture}</div>
                <div className="text-slate-300">Confidence {Math.round(info.conf * 100)}%</div>
                <div className="text-slate-300">Hand {info.hands.map((h) => h.label.toUpperCase()).join(' + ') || '-'}</div>
              </div>
              <div className="pointer-events-none absolute bottom-10 right-3 max-w-[55%] space-y-2 text-xs sm:bottom-12">
                {info.hands.map((h, i) => (
                  <div key={i} className="rounded-xl border border-white/10 bg-black/50 p-2 backdrop-blur">
                    <div className="mb-1 font-semibold">{h.label} · {h.gesture}</div>
                    <div className="flex gap-1">
                      {FINGERS.map((f, j) => (
                        <span key={f} className={`grid h-6 w-6 place-items-center rounded ${h.fingers[j] ? 'bg-accent text-bg' : 'bg-white/10 text-slate-400'}`}>{f}</span>
                      ))}
                    </div>
                    <div className="mt-1 font-mono text-slate-300">idx {h.idx.x.toFixed(2)}, {h.idx.y.toFixed(2)} · wrist {h.wrist.x.toFixed(2)}, {h.wrist.y.toFixed(2)}</div>
                  </div>
                ))}
              </div>
            </>
          )}
          {running && (settings.showFps || settings.showOverlay) && (
            <div className="pointer-events-none absolute bottom-3 left-3 flex gap-4 font-mono text-xs text-slate-200">
              {settings.showFps && <span>FPS {info.fps}</span>}
              <span>HANDS {info.hands.length}</span>
            </div>
          )}
        </div>
        {!fs && (
          <div className="flex flex-wrap items-center gap-3 p-3">
            {running ? <button className="btn-ghost" onClick={stop}>Stop camera</button> : <button className="btn-primary" disabled={loading} onClick={() => start(deviceId)}>Start camera</button>}
            <button className="btn-ghost" onClick={toggleFs}>Fullscreen</button>
            <span className="text-sm text-slate-400">Tip: keep your hand 40–80 cm from the camera in good light.</span>
          </div>
        )}
      </div>
    </section>
  );
}
