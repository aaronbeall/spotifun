'use client';

import { ReactNode, useLayoutEffect, useRef, useState } from 'react';
import { SITE_DOMAIN, SITE_WORDMARK } from '@/lib/site';
import { RarityBadge } from './RarityBadge';

export interface ShareContent {
  eyebrow: string;
  title: string;
  value?: string;
  description: string;
  /** 0–1 rarity for a vibe or persona card. Omitted on lists and charts. */
  rarity?: number;
  color: { light: string; dark: string };
  /** The key visualization for this card (emblem image, chart, generative art, etc.), reused from the live component rather than re-created. */
  visual?: ReactNode;
  /** When false, the visual replaces the large title block. */
  showTitle?: boolean;
  /** Card width in pixels. Defaults to 640. */
  width?: number;
  /** Faint pattern washed across the whole card, behind the artwork. */
  texture?: { image: string; size?: string };
  /** Ribbon or other mark under the description, such as the unlock banner. */
  banner?: ReactNode;
}

interface ShareCardTemplateProps {
  content: ShareContent;
  /** Phone preview: fluid width and readable type. Export keeps the designed poster. */
  preview?: boolean;
}

/** Shrink a fixed-width visual so it stays inside a phone-width preview. */
function FitVisual({ children }: { children: ReactNode }) {
  const outerRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState({ scale: 1, height: 0 });

  useLayoutEffect(() => {
    const outer = outerRef.current;
    const inner = innerRef.current;
    if (!outer || !inner) return;

    const measure = () => {
      const avail = outer.clientWidth;
      const naturalW = Math.max(inner.scrollWidth, inner.offsetWidth);
      const naturalH = inner.scrollHeight;
      const scale = avail > 0 && naturalW > avail ? avail / naturalW : 1;
      setFit({ scale, height: naturalH * scale });
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(outer);
    observer.observe(inner);
    return () => observer.disconnect();
  }, [children]);

  return (
    <div ref={outerRef} className="w-full overflow-hidden" style={{ height: fit.height || undefined }}>
      <div
        ref={innerRef}
        style={{
          width: 'max-content',
          minWidth: '100%',
          transform: fit.scale === 1 ? undefined : `scale(${fit.scale})`,
          transformOrigin: 'top left',
        }}
      >
        {children}
      </div>
    </div>
  );
}

// Purpose-built graphic for exporting/sharing — not part of the live interactive UI.
// Deliberately simple and self-contained so html-to-image can snapshot it cleanly.
export function ShareCardTemplate({ content, preview = false }: ShareCardTemplateProps) {
  const { eyebrow, title, value, description, rarity, color, visual, showTitle = true, width = 640, texture, banner } = content;

  return (
    <div
      className={`relative flex flex-col overflow-hidden ${showTitle && !preview ? 'min-h-[800px]' : ''}`}
      style={{
        width: preview ? '100%' : width,
        background: `linear-gradient(160deg, ${color.dark} 0%, #0b0f1a 65%)`,
      }}
    >
      {texture && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 z-0"
          style={{ backgroundImage: texture.image, backgroundSize: texture.size, opacity: 0.16 }}
        />
      )}

      {/* Ambient glow */}
      <div
        className="absolute -top-28 -right-28 w-[420px] h-[420px] rounded-full blur-2xl pointer-events-none"
        style={{ background: `radial-gradient(circle, ${color.light}55, transparent 70%)` }}
      />

      {/* Brand header */}
      <div className={`relative z-10 flex items-center justify-between ${preview ? 'px-5 pt-5' : `px-10 ${showTitle ? 'pt-8' : 'pt-5'}`}`}>
        <div className="flex items-center gap-2.5">
          <img src="/musevibe-logo.png" alt="" className="w-8 h-8 object-contain" />
          <span className={`${preview ? 'text-lg' : 'text-xl'} font-black tracking-tight text-violet-300`}>
            {SITE_WORDMARK}
          </span>
        </div>
        <span className={`font-medium text-white/30 ${preview ? 'pr-10 text-[11px]' : 'text-xs'}`}>
          {new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
        </span>
      </div>

      {/* Content */}
      <div className={`relative z-10 flex flex-1 flex-col ${
        showTitle
          ? `items-center justify-center text-center ${preview ? 'px-5 py-5' : 'px-12 py-8'}`
          : preview ? 'px-4 py-3' : 'px-8 py-4'
      }`}>
        <span
          className={`font-bold uppercase tracking-[0.15em] ${preview ? 'text-xs' : 'text-sm'} ${showTitle ? '' : 'self-center'}`}
          style={{ color: `${color.light}cc` }}
        >
          {eyebrow}
        </span>

        {visual && (
          <div className={showTitle ? `${preview ? 'my-4' : 'my-6'} flex w-full items-center justify-center` : 'my-2 w-full'}>
            {preview && showTitle ? <FitVisual>{visual}</FitVisual> : visual}
          </div>
        )}

        {showTitle && (
          <>
            <h1
              className={`font-black leading-tight tracking-tight ${preview ? 'text-3xl' : 'text-5xl'} ${visual ? 'mt-0' : preview ? 'mt-4' : 'mt-6'} mb-2`}
              style={{ color: color.light }}
            >
              {title}
            </h1>

            {value && (
              <div className={`font-bold mb-3 text-white/90 ${preview ? 'text-base' : 'text-xl mb-4'}`}>
                {value}
              </div>
            )}

            <p className={`leading-relaxed text-white/70 ${preview ? 'max-w-full text-sm' : 'max-w-[460px] text-base'}`}>
              {description}
            </p>
            {typeof rarity === 'number' && (
              <div className="mt-4">
                <RarityBadge score={rarity} />
              </div>
            )}
            {banner}
          </>
        )}
      </div>

      {/* Footer */}
      <div className={`relative z-10 mt-auto border-t border-white/10 text-center ${preview ? 'px-5 py-5' : `px-10 ${showTitle ? 'py-8' : 'py-5'}`}`}>
        <span className={`text-white/40 ${preview ? 'text-xs' : 'text-sm'}`}>
          Discover your own music story at{' '}
          <span className="font-bold text-violet-200">{SITE_DOMAIN}</span>
        </span>
      </div>
    </div>
  );
}
