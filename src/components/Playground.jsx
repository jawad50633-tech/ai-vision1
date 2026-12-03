import { useEffect, useRef, useState } from 'react';

const COLORS = ['#22d3ee', '#a78bfa', '#f472b6', '#facc15', '#4ade80'];
const lerp = (a, b, t = 0.35) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
const place = (el, p) => el && (el.style.left = `${p.x * 100}%`, el.style.top = `${p.y * 100}%`);

export default function Playground({ live, running, event }) {
  const cursor = useRef(null), ball = useRef(null), box = useRef(null);
  const st = useRef({ ball: { x: 0.3, y: 0.5 }, box: { x: 0.7, y: 0.5 }, grab: false, active: true });
  const [active, setActive] = useState(true);
  const [color, setColor] = useState(0);
  const [fx, setFx] = useState({ ring: 0, win: 0 });

  useEffect(() => {
    let id;
    const loop = () => {
      id = requestAnimationFrame(loop);
      const s = st.current, h = live.current.hands?.[0];
      if (!h) { if (cursor.current) cursor.current.style.opacity = 0; s.grab = false; return; }
      const idx = h.lm[8], g = h.gesture;
      const tip = { x: 1 - idx.x, y: idx.y }; // mirrored to match the preview
      place(cursor.current, tip); cursor.current.style.opacity = s.active ? 1 : 0.3;
      if (g === 'FIST' && s.active) { s.active = false; s.grab = false; setActive(false); }
      if (g === 'OPEN PALM' && !s.active) { s.active = true; setActive(true); }
      if (s.active) {
        if (g === 'POINTING') s.ball = lerp(s.ball, tip);
        if (g === 'PINCH') {
          const mid = { x: 1 - (h.lm[4].x + h.lm[8].x) / 2, y: (h.lm[4].y + h.lm[8].y) / 2 };
          if (!s.grab && Math.hypot(mid.x - s.box.x, mid.y - s.box.y) < 0.14) s.grab = true;
          if (s.grab) s.box = lerp(s.box, mid, 0.5);
        } else s.grab = false;
      }
      place(ball.current, s.ball); place(box.current, s.box);
      if (box.current) box.current.style.boxShadow = s.grab ? '0 0 24px rgb(var(--accent))' : 'none';
    };
    loop();
    return () => cancelAnimationFrame(id);
  }, [live]);

  useEffect(() => {
    if (event.g === 'THUMBS UP') setFx((f) => ({ ...f, win: f.win + 1 }));
    if (event.g === 'THREE FINGERS') setColor((c) => (c + 1) % COLORS.length);
    if (event.g === 'OPEN PALM') setFx((f) => ({ ...f, ring: f.ring + 1 }));
  }, [event.id]); // eslint-disable-line

  return (
    <section id="playground" className="mx-auto max-w-6xl px-4 py-16">
      <h2 className="text-2xl font-semibold">Playground</h2>
      <p className="mt-1 mb-6 text-slate-400">Start the camera, then try it. Point to move the ball, pinch the square to drag it, open palm to ripple, thumbs up for success, three fingers to recolor, fist to pause.</p>
      <div className="glass relative h-[360px] overflow-hidden sm:h-[460px]">
        <div className="absolute right-3 top-3 z-10 rounded-full bg-black/40 px-3 py-1 text-xs">
          {!running ? 'Camera off' : active ? 'Interaction on' : 'Paused (open palm to resume)'}
        </div>
        <div ref={ball} className="absolute h-14 w-14 -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ left: '30%', top: '50%', background: COLORS[color], boxShadow: `0 0 28px ${COLORS[color]}88` }} />
        <div ref={box} className="absolute h-16 w-16 -translate-x-1/2 -translate-y-1/2 rounded-xl border-2 border-accent bg-accent/20" style={{ left: '70%', top: '50%' }} />
        <div ref={cursor} className="pointer-events-none absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white opacity-0" />
        {fx.ring > 0 && <div key={'r' + fx.ring} className="ring absolute left-1/2 top-1/2 h-40 w-40 rounded-full border-2 border-accent" />}
        {fx.win > 0 && <div key={'w' + fx.win} className="pop absolute left-1/2 top-1/2 text-4xl font-bold text-emerald-300">✓ Success</div>}
        {!running && <div className="absolute inset-0 grid place-items-center text-slate-400">Start the camera in Live tracking to play.</div>}
      </div>
    </section>
  );
}
