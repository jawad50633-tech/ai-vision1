// Landmark-based gesture classification (MediaPipe 21-point hand model).
const d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, (a.z - b.z) * 0.5);

export const GESTURES = [
  { id: 'OPEN PALM', emoji: '✋', desc: 'All five fingers extended. Activates interaction mode.' },
  { id: 'FIST', emoji: '✊', desc: 'All fingers curled. Pauses interactions.' },
  { id: 'THUMBS UP', emoji: '👍', desc: 'Only the thumb extended, pointing up. Triggers success.' },
  { id: 'THUMBS DOWN', emoji: '👎', desc: 'Only the thumb extended, pointing down.' },
  { id: 'V SIGN', emoji: '✌️', desc: 'Index and middle fingers extended. Switches theme.' },
  { id: 'OK', emoji: '👌', desc: 'Thumb and index touching, other three fingers extended.' },
  { id: 'POINTING', emoji: '☝️', desc: 'Only the index finger extended. Moves the cursor and ball.' },
  { id: 'THREE FINGERS', emoji: '🤟', desc: 'Index, middle and ring extended. Changes the ball color.' },
  { id: 'FOUR FINGERS', emoji: '🖐️', desc: 'Four fingers extended with the thumb tucked in.' },
  { id: 'ROCK', emoji: '🤘', desc: 'Index and pinky extended.' },
  { id: 'PINCH', emoji: '🤏', desc: 'Thumb tip touching index tip. Grabs and drags objects.' },
  { id: 'NO HAND DETECTED', emoji: '🚫', desc: 'No hand visible in the frame.' }
];
export const GESTURE_IDS = GESTURES.map((g) => g.id).filter((id) => id !== 'NO HAND DETECTED');

// Ratio of wrist->tip vs wrist->pip distance: >1.15 means extended, <1 means curled.
export function classify(lm) {
  const size = d(lm[0], lm[9]) || 1e-6;
  const ratios = [
    d(lm[4], lm[17]) / d(lm[3], lm[17]), // thumb: tip vs IP distance from pinky base
    ...[[8, 6], [12, 10], [16, 14], [20, 18]].map(([t, p]) => d(lm[0], lm[t]) / d(lm[0], lm[p]))
  ];
  const thr = [1.05, 1.15, 1.15, 1.15, 1.15];
  const ext = ratios.map((r, i) => r > thr[i]);
  const margin = ratios.reduce((s, r, i) => s + Math.min(1, Math.abs(r - thr[i]) / 0.3), 0) / 5;
  const [t, i, m, r, p] = ext;
  const pinch = d(lm[4], lm[8]) / size;
  const tdy = (lm[4].y - lm[2].y) / size;
  let g = 'UNKNOWN', conf = 0.55 + 0.45 * margin;

  if (pinch < 0.35 && m && r && p) g = 'OK';
  else if (pinch < 0.3 && !(m && r && p)) { g = 'PINCH'; conf = 0.6 + 0.4 * (1 - pinch / 0.3); }
  else if (t && !i && !m && !r && !p) {
    if (tdy < -0.6) g = 'THUMBS UP'; else if (tdy > 0.6) g = 'THUMBS DOWN';
  }
  else if (i && !m && !r && !p) g = 'POINTING';
  else if (i && m && !r && !p) g = 'V SIGN';
  else if (i && m && r && !p) g = 'THREE FINGERS';
  else if (i && !m && !r && p) g = 'ROCK';
  else if (i && m && r && p) g = t ? 'OPEN PALM' : 'FOUR FINGERS';
  else if (!t && !i && !m && !r && !p) g = 'FIST';

  return { gesture: g, confidence: Math.min(0.99, conf), fingers: ext };
}
