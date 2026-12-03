# AI Vision: Real-Time Hand Tracking and Gesture Recognition

Browser app using MediaPipe Hand Landmarker (21 landmarks per hand), React and Tailwind CSS.
Inference runs locally in the browser. No video is uploaded or stored.

## Run locally
Requires Node.js 18+ and a webcam.

    npm install
    npm run dev        # http://localhost:5173

Camera access needs `localhost` or HTTPS.

## Production
    npm run build
    npm run preview    # serve dist/ locally

## Structure
- `src/hooks/useHandTracker.js`: camera, MediaPipe, rendering, stabilization, stats
- `src/lib/gestures.js`: landmark-based classifier for the 12 gestures
- `src/components/`: Workspace (camera + HUD), Playground, Sections (nav, library, analytics, settings)

## Notes
- The first start downloads the WASM runtime (jsDelivr) and the model (storage.googleapis.com). To work fully offline, copy `node_modules/@mediapipe/tasks-vision/wasm` and the `.task` model into `public/` and update `WASM` and `MODEL` in `useHandTracker.js`.
- MediaPipe runs its own WASM/GPU pipeline, so a separate Web Worker was not added.
- Gesture thresholds live in `gestures.js`. Tune them if your camera or lighting differs.

## Gestures
Open palm, fist, thumbs up/down, V sign, OK, pointing, three fingers, four fingers, rock, pinch, no hand.
Peace sign switches theme; thumbs up, open palm, pinch and pointing drive the Playground.
