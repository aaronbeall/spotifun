'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Award, ChevronDown, Sparkles, User } from 'lucide-react';
import type { UserProfile } from '@/types';
import { SITE_WORDMARK } from '@/lib/site';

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

type PointerField = {
  x: number;
  y: number;
  strength: number;
};

const VIEW_W = 1000;
const VIEW_H = 440;
const STEPS = 110;
const BLEND_STEPS = 12;
const PAD = 28;
const REPEL_RADIUS = 680;
const REPEL_PUSH = 15;
const SPRING_STIFFNESS = 0.28;
const SPRING_DAMPING = 0.62;
const POINT_COUNT = STEPS + 1;
const SPRING_STRIDE = 4;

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

function repelPoint(x: number, y: number, pointer: PointerField) {
  const dx = x - pointer.x;
  const dy = y - pointer.y;
  const dist = Math.hypot(dx, dy);
  if (dist >= REPEL_RADIUS) return { x, y };
  const t = dist / REPEL_RADIUS;
  // Cosine ease: full strength at the pointer, then a long fade to zero at the rim.
  const falloff = 0.5 + 0.5 * Math.cos(Math.PI * t);
  const push = falloff * REPEL_PUSH * pointer.strength;
  if (dist < 0.001) return { x, y: y + push };
  return {
    x: x + (dx / dist) * push,
    y: y + (dy / dist) * push,
  };
}

function restPoint(index: number, step: number, time: number) {
  const span = GUIDES.length - 1;
  const scaled = (index / (WIRE_COUNT - 1)) * span;
  const guideIndex = Math.min(span - 1, Math.floor(scaled));
  const t = scaled - guideIndex;
  const x = (step / STEPS) * VIEW_W;
  const y = guideY(GUIDES[guideIndex], x, time) * (1 - t) + guideY(GUIDES[guideIndex + 1], x, time) * t;
  return { x, y };
}

function wirePath(index: number, time: number, pointer?: PointerField | null) {
  const points: string[] = [];

  for (let i = 0; i <= STEPS; i += 1) {
    let { x, y } = restPoint(index, i, time);
    if (pointer && pointer.strength > 0.01) {
      const next = repelPoint(x, y, pointer);
      x = next.x;
      y = next.y;
    }
    points.push(`${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`);
  }

  return points.join(' ');
}

function sprungWirePath(index: number, time: number, pointer: PointerField, springs: Float32Array) {
  const points: string[] = [];

  for (let i = 0; i <= STEPS; i += 1) {
    const rest = restPoint(index, i, time);
    let targetX = 0;
    let targetY = 0;
    if (pointer.strength > 0.01) {
      const pushed = repelPoint(rest.x, rest.y, pointer);
      targetX = pushed.x - rest.x;
      targetY = pushed.y - rest.y;
    }

    const base = (index * POINT_COUNT + i) * SPRING_STRIDE;
    let ox = springs[base];
    let oy = springs[base + 1];
    let vx = springs[base + 2];
    let vy = springs[base + 3];
    vx += (targetX - ox) * SPRING_STIFFNESS;
    vy += (targetY - oy) * SPRING_STIFFNESS;
    vx *= SPRING_DAMPING;
    vy *= SPRING_DAMPING;
    ox += vx;
    oy += vy;
    springs[base] = ox;
    springs[base + 1] = oy;
    springs[base + 2] = vx;
    springs[base + 3] = vy;

    const x = rest.x + ox;
    const y = rest.y + oy;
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

type StringVoice = {
  stop: (when: number) => void;
};

/** Quiet bowed-string pad: detuned triangles through a low-pass, with slow vibrato. */
function startStringPad(audio: AudioContext): StringVoice {
  const now = audio.currentTime;
  const master = audio.createGain();
  master.gain.setValueAtTime(0.0001, now);
  master.gain.exponentialRampToValueAtTime(0.038, now + 1.15);
  master.connect(audio.destination);

  const filter = audio.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(1180, now);
  filter.Q.setValueAtTime(0.65, now);
  filter.connect(master);

  const voices = [
    { freq: 146.83, gain: 0.22, detune: -6 },
    { freq: 220.0, gain: 0.18, detune: 5 },
    { freq: 293.66, gain: 0.12, detune: -4 },
    { freq: 349.23, gain: 0.09, detune: 7 },
    { freq: 440.0, gain: 0.06, detune: -3 },
  ];

  const oscillators: OscillatorNode[] = [];
  voices.forEach((voice, index) => {
    const osc = audio.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(voice.freq, now);
    osc.detune.setValueAtTime(voice.detune, now);

    const gain = audio.createGain();
    gain.gain.setValueAtTime(voice.gain, now);

    const lfo = audio.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(3.6 + index * 0.35, now);
    const lfoGain = audio.createGain();
    lfoGain.gain.setValueAtTime(4.2, now);
    lfo.connect(lfoGain);
    lfoGain.connect(osc.detune);

    osc.connect(gain);
    gain.connect(filter);
    osc.start(now);
    lfo.start(now);
    oscillators.push(osc, lfo);
  });

  return {
    stop(when: number) {
      master.gain.cancelScheduledValues(when);
      master.gain.setValueAtTime(Math.max(master.gain.value, 0.0001), when);
      master.gain.exponentialRampToValueAtTime(0.0001, when + 0.22);
      for (const osc of oscillators) {
        try {
          osc.stop(when + 0.26);
        } catch {
          // Already stopped.
        }
      }
    },
  };
}

/**
 * Wait state for the dashboard, example profile, and stats load.
 * Uses the same header and content column as the loaded page.
 * Thin wires blend between guide curves, and hold still when motion is reduced.
 */
export function ListeningLoader({ demo = false }: { demo?: boolean }) {
  const pathRefs = useRef<Array<SVGPathElement | null>>([]);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);

  useEffect(() => {
    let cancelled = false;
    const endpoint = demo ? '/api/demo/user' : '/api/user';
    fetch(endpoint)
      .then(response => (response.ok ? response.json() : null))
      .then((data: UserProfile | null) => {
        if (!cancelled && data?.display_name) setUser(data);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [demo]);

  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const svg = svgRef.current;
    let frame = 0;
    let audio: AudioContext | null = null;
    let pad: StringVoice | null = null;
    let soundWanted = false;
    let disposed = false;

    const pointer = {
      targetX: VIEW_W / 2,
      targetY: VIEW_H / 2,
      x: VIEW_W / 2,
      y: VIEW_H / 2,
      targetStrength: 0,
      strength: 0,
    };
    const springs = new Float32Array(WIRE_COUNT * POINT_COUNT * SPRING_STRIDE);

    const paint = (time: number, field?: PointerField | null) => {
      for (let index = 0; index < WIRE_COUNT; index += 1) {
        pathRefs.current[index]?.setAttribute('d', wirePath(index, time, field));
      }
    };

    const paintSprung = (time: number) => {
      for (let index = 0; index < WIRE_COUNT; index += 1) {
        pathRefs.current[index]?.setAttribute('d', sprungWirePath(index, time, pointer, springs));
      }
    };

    const mapPointer = (clientX: number, clientY: number) => {
      if (!svg) return;
      const rect = svg.getBoundingClientRect();
      pointer.targetX = ((clientX - rect.left) / (rect.width || 1)) * VIEW_W;
      pointer.targetY = ((clientY - rect.top) / (rect.height || 1)) * VIEW_H;
      pointer.targetStrength = 1;
    };

    const onPointerMove = (event: PointerEvent) => {
      if (motion.matches) return;
      mapPointer(event.clientX, event.clientY);
    };

    const onPointerLeave = () => {
      pointer.targetStrength = 0;
      pointer.strength = 0;
    };

    const stopSound = () => {
      soundWanted = false;
      if (pad && audio) {
        pad.stop(audio.currentTime);
        pad = null;
      }
      if (audio) {
        const closing = audio;
        audio = null;
        window.setTimeout(() => {
          void closing.close().catch(() => undefined);
        }, 280);
      }
    };

    const tryStartSound = async () => {
      if (disposed || motion.matches || typeof AudioContext === 'undefined') return;
      soundWanted = true;
      try {
        audio ??= new AudioContext();
        if (audio.state === 'suspended') {
          await audio.resume();
        }
        if (disposed || !soundWanted || motion.matches) return;
        if (audio.state === 'running' && !pad) {
          pad = startStringPad(audio);
        }
      } catch {
        // Autoplay can be blocked until a gesture. Stay quiet and retry later.
      }
    };

    const onGesture = () => {
      void tryStartSound();
    };

    const tick = (now: number) => {
      pointer.x += (pointer.targetX - pointer.x) * 0.16;
      pointer.y += (pointer.targetY - pointer.y) * 0.16;
      pointer.strength = pointer.targetStrength;
      paintSprung(now / 1000);
      frame = window.requestAnimationFrame(tick);
    };

    const start = () => {
      window.cancelAnimationFrame(frame);
      if (motion.matches) {
        pointer.targetStrength = 0;
        pointer.strength = 0;
        springs.fill(0);
        paint(0);
        stopSound();
        return;
      }
      frame = window.requestAnimationFrame(tick);
      void tryStartSound();
    };

    svg?.addEventListener('pointermove', onPointerMove);
    svg?.addEventListener('pointerleave', onPointerLeave);
    svg?.addEventListener('pointerdown', onGesture);
    window.addEventListener('pointerdown', onGesture);
    window.addEventListener('keydown', onGesture);
    window.addEventListener('touchstart', onGesture, { passive: true });

    start();
    motion.addEventListener('change', start);
    return () => {
      disposed = true;
      window.cancelAnimationFrame(frame);
      motion.removeEventListener('change', start);
      svg?.removeEventListener('pointermove', onPointerMove);
      svg?.removeEventListener('pointerleave', onPointerLeave);
      svg?.removeEventListener('pointerdown', onGesture);
      window.removeEventListener('pointerdown', onGesture);
      window.removeEventListener('keydown', onGesture);
      window.removeEventListener('touchstart', onGesture);
      stopSound();
    };
  }, []);

  return (
    <div
      className="listening-loader min-h-screen bg-gray-900 text-white"
      role="status"
      aria-live="polite"
      aria-busy="true"
      aria-label="Loading your listening profile"
    >
      <div className="bg-gray-800 shadow-lg border-b border-gray-700 sticky top-0 z-40">
        <div className="container mx-auto px-3 py-2.5 sm:px-4 sm:py-4">
          <div className="flex items-center gap-2 sm:gap-4">
            <Link href="/" aria-label="MuseVibe home" className="flex items-center gap-3 shrink-0">
              <div className="relative w-9 h-9 sm:w-10 sm:h-10">
                <Image
                  src="/musevibe-logo.png"
                  alt=""
                  fill
                  className="object-contain"
                  sizes="40px"
                />
              </div>
              <span className="hidden sm:inline text-2xl font-black tracking-tight text-violet-300">
                {SITE_WORDMARK}
              </span>
            </Link>
            <div className="flex-1" />
            <div
              className="flex h-9 max-w-[46vw] shrink-0 items-center gap-1.5 rounded-full border border-gray-700/60 bg-gray-900/60 pl-2.5 pr-2 text-sm font-medium text-gray-100"
              aria-hidden
            >
              <Award className="h-4 w-4 shrink-0 text-pink-400" />
              <span className="truncate">Profile</span>
              <ChevronDown className="h-3.5 w-3.5 shrink-0 text-gray-400" />
            </div>
            <div
              className="flex items-center bg-gray-900/60 border border-gray-700/50 rounded-full p-1 sm:p-1.5 shrink-0"
              aria-hidden
            >
              <div className="flex items-center gap-2 rounded-full sm:pr-2 py-0.5">
                {user?.images?.[0]?.url ? (
                  <div className="relative w-8 h-8 rounded-full overflow-hidden border-2 border-green-500 shrink-0">
                    <Image
                      src={user.images[0].url}
                      alt=""
                      fill
                      className="object-cover"
                      sizes="32px"
                    />
                  </div>
                ) : (
                  <div className="w-8 h-8 rounded-full bg-green-900/30 border-2 border-green-500 flex items-center justify-center shrink-0">
                    <User className="w-4 h-4 text-green-400" />
                  </div>
                )}
                {(user?.display_name || demo) && (
                  <>
                    <span className="text-sm text-gray-200 hidden sm:inline">
                      {(user?.display_name ?? 'Sam Pling').split(' ')[0]}
                    </span>
                    <ChevronDown className="w-3.5 h-3.5 text-gray-400 hidden sm:inline" />
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {demo && (
        <div className="bg-gradient-to-r from-violet-600 via-fuchsia-600 to-green-500 text-white">
          <div className="container mx-auto px-4 py-2.5 flex flex-col sm:flex-row items-center justify-center gap-x-4 gap-y-1.5 text-sm text-center">
            <span className="flex items-center gap-2 font-medium">
              <Sparkles className="w-4 h-4 shrink-0" />
              You&apos;re peeking at Sam Pling&apos;s profile. Sam is pretend, but the music is real.
            </span>
            <a
              href="/connect"
              className="shrink-0 rounded-full bg-white/95 text-gray-900 font-semibold px-3 py-1 hover:bg-white transition-colors"
            >
              See your own stats
            </a>
          </div>
        </div>
      )}

      <div className="container mx-auto px-3 py-5 sm:px-4 sm:py-8">
        <div className="listening-loader-panel bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl shadow-2xl border border-gray-700/50 overflow-hidden">
          <div className="listening-loader-field" aria-hidden>
            <svg
              ref={svgRef}
              className="listening-loader-wires"
              viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
              preserveAspectRatio="none"
            >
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
          <p className="listening-loader-caption" aria-hidden>
            Loading your listening
          </p>
        </div>
      </div>

      <span className="sr-only">Loading your listening profile</span>
    </div>
  );
}
