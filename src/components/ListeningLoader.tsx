'use client';

import { useEffect, useRef } from 'react';

type Harmonic = {
  amp: number;
  k: number;
  phase: number;
  speed: number;
  chirp: number;
};

type Guide = {
  mid: number;
  env: number;
  envK: number;
  envPhase: number;
  envSpeed: number;
  harmonics: Harmonic[];
};

const VIEW_W = 1000;
const VIEW_H = 440;
const STEPS = 110;
const BLEND_STEPS = 12;
const PAD = 28;

const GUIDES: Guide[] = [
  {
    mid: 112,
    env: 0.55,
    envK: 0.7,
    envPhase: 0.4,
    envSpeed: 0.23,
    harmonics: [
      { amp: 18, k: 0.85, phase: 0.2, speed: 0.42, chirp: 0.55 },
      { amp: 14, k: 2.4, phase: 1.7, speed: -0.82, chirp: -0.28 },
      { amp: 7, k: 4.8, phase: 2.9, speed: 1.15, chirp: 0.4 },
    ],
  },
  {
    mid: 164,
    env: 0.62,
    envK: 1.35,
    envPhase: 1.8,
    envSpeed: -0.31,
    harmonics: [
      { amp: 42, k: 1.15, phase: 1.1, speed: -0.41, chirp: -0.48 },
      { amp: 12, k: 2.9, phase: 0.3, speed: 0.73, chirp: 0.36 },
      { amp: 9, k: 0.55, phase: 2.4, speed: -1.05, chirp: 0.2 },
    ],
  },
  {
    mid: 214,
    env: 0.48,
    envK: 0.48,
    envPhase: 2.6,
    envSpeed: 0.19,
    harmonics: [
      { amp: 28, k: 1.85, phase: 2.2, speed: 0.67, chirp: 0.62 },
      { amp: 22, k: 0.62, phase: 0.8, speed: -0.36, chirp: -0.33 },
      { amp: 8, k: 3.7, phase: 3.5, speed: 1.42, chirp: 0.18 },
    ],
  },
  {
    mid: 268,
    env: 0.58,
    envK: 1.1,
    envPhase: 0.9,
    envSpeed: -0.27,
    harmonics: [
      { amp: 36, k: 0.95, phase: 0.6, speed: -0.58, chirp: 0.44 },
      { amp: 15, k: 2.65, phase: 2.1, speed: 0.91, chirp: -0.4 },
      { amp: 10, k: 4.3, phase: 1.3, speed: -1.22, chirp: 0.26 },
    ],
  },
  {
    mid: 322,
    env: 0.5,
    envK: 1.6,
    envPhase: 3.1,
    envSpeed: 0.16,
    harmonics: [
      { amp: 16, k: 1.7, phase: 2.7, speed: 0.48, chirp: -0.5 },
      { amp: 13, k: 3.2, phase: 0.5, speed: -0.77, chirp: 0.34 },
      { amp: 6, k: 0.9, phase: 1.9, speed: 1.33, chirp: 0.22 },
    ],
  },
];

const WIRE_COUNT = (GUIDES.length - 1) * BLEND_STEPS + 1;

function guideY(guide: Guide, x: number, time: number) {
  const u = x / VIEW_W;
  let wave = 0;
  for (const harmonic of guide.harmonics) {
    const localK = harmonic.k * (1 + harmonic.chirp * u);
    wave += harmonic.amp * Math.sin(u * localK * Math.PI * 2 + harmonic.phase + time * harmonic.speed);
  }
  const envelope = 1 - guide.env + guide.env * (0.5 + 0.5 * Math.sin(u * guide.envK * Math.PI * 2 + guide.envPhase + time * guide.envSpeed));
  const y = guide.mid + wave * envelope;
  return Math.min(VIEW_H - PAD, Math.max(PAD, y));
}

function wirePath(index: number, time: number) {
  const span = GUIDES.length - 1;
  const scaled = (index / (WIRE_COUNT - 1)) * span;
  const guideIndex = Math.min(span - 1, Math.floor(scaled));
  const t = scaled - guideIndex;
  const from = GUIDES[guideIndex];
  const to = GUIDES[guideIndex + 1];
  const points: string[] = [];

  for (let i = 0; i <= STEPS; i += 1) {
    const x = (i / STEPS) * VIEW_W;
    const y = guideY(from, x, time) * (1 - t) + guideY(to, x, time) * t;
    points.push(`${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`);
  }

  return points.join(' ');
}

function wireColor(index: number) {
  const t = index / (WIRE_COUNT - 1);
  const stops = [
    [167, 139, 250],
    [192, 132, 252],
    [232, 121, 249],
    [244, 114, 182],
    [103, 232, 249],
  ];
  const scaled = t * (stops.length - 1);
  const i = Math.min(stops.length - 2, Math.floor(scaled));
  const local = scaled - i;
  const a = stops[i];
  const b = stops[i + 1];
  const rgb = a.map((channel, n) => Math.round(channel + (b[n] - channel) * local));
  const guide = index % BLEND_STEPS === 0;
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${guide ? 0.98 : 0.74})`;
}

const STILL_PATHS = Array.from({ length: WIRE_COUNT }, (_, index) => wirePath(index, 0));
const WIRE_COLORS = Array.from({ length: WIRE_COUNT }, (_, index) => wireColor(index));

/**
 * Full-page wait state for the dashboard, example profile, and stats load.
 * Thin wires blend between guide curves, and hold still when motion is reduced.
 */
export function ListeningLoader() {
  const pathRefs = useRef<Array<SVGPathElement | null>>([]);

  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;

    const paint = (time: number) => {
      for (let index = 0; index < WIRE_COUNT; index += 1) {
        pathRefs.current[index]?.setAttribute('d', wirePath(index, time));
      }
    };

    const tick = (now: number) => {
      paint(now / 1000);
      frame = window.requestAnimationFrame(tick);
    };

    const start = () => {
      window.cancelAnimationFrame(frame);
      if (motion.matches) {
        paint(0);
        return;
      }
      frame = window.requestAnimationFrame(tick);
    };

    start();
    motion.addEventListener('change', start);
    return () => {
      window.cancelAnimationFrame(frame);
      motion.removeEventListener('change', start);
    };
  }, []);

  return (
    <div
      className="listening-loader"
      role="status"
      aria-live="polite"
      aria-busy="true"
      aria-label="Loading your listening profile"
    >
      <div className="listening-loader-field" aria-hidden>
        <svg className="listening-loader-wires" viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} preserveAspectRatio="none">
          {STILL_PATHS.map((d, index) => (
            <path
              key={index}
              ref={node => {
                pathRefs.current[index] = node;
              }}
              d={d}
              fill="none"
              stroke={WIRE_COLORS[index]}
              strokeWidth={index % BLEND_STEPS === 0 ? 1.85 : 1.2}
              strokeLinecap="round"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
          ))}
        </svg>
      </div>

      <div className="listening-loader-veil" aria-hidden />
      <p className="listening-loader-brand">spotifun</p>
      <p className="listening-loader-caption" aria-hidden>
        Loading your listening
      </p>
      <span className="sr-only">Loading your listening profile</span>
    </div>
  );
}
