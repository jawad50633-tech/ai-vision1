import { useCallback, useEffect, useState } from 'react';
import { useHandTracker } from './hooks/useHandTracker.js';
import Workspace from './components/Workspace.jsx';
import Playground from './components/Playground.jsx';
import { Navbar, Hero, GestureLibrary, Analytics, Settings, About, Footer } from './components/Sections.jsx';

export default function App() {
  const [settings, setSettings] = useState({ sensitivity: 0.6, numHands: 2, showLandmarks: true, showSkeleton: true, showOverlay: true, showFps: true });
  const [theme, setTheme] = useState('navy');
  const [deviceId, setDeviceId] = useState('');
  const [event, setEvent] = useState({ g: '', id: 0 });
  const onGesture = useCallback((g) => setEvent((e) => ({ g, id: e.id + 1 })), []);
  const tracker = useHandTracker(settings, onGesture);

  useEffect(() => { if (event.g === 'V SIGN') setTheme((t) => (t === 'navy' ? 'violet' : 'navy')); }, [event.id]); // eslint-disable-line
  useEffect(() => { document.documentElement.dataset.theme = theme === 'violet' ? 'violet' : ''; }, [theme]);
  useEffect(() => () => tracker.stop(), []); // eslint-disable-line

  const changeDevice = (id) => { setDeviceId(id); if (tracker.running) tracker.start(id); };
  const startFromHero = () => { if (!tracker.running && !tracker.loading) tracker.start(deviceId); };

  return (
    <>
      <Navbar />
      <Hero onStart={startFromHero} />
      <Workspace tracker={tracker} settings={settings} deviceId={deviceId} />
      <GestureLibrary current={tracker.info.gesture} />
      <Playground live={tracker.live} running={tracker.running} event={event} />
      <Analytics info={tracker.info} running={tracker.running} />
      <Settings settings={settings} set={setSettings} devices={tracker.devices} deviceId={deviceId} onDevice={changeDevice} />
      <About />
      <Footer />
    </>
  );
}
