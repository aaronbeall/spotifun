'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { trackShare } from '@/lib/analytics';
import { SITE_BRAND_URL, SITE_WORDMARK } from '@/lib/site';
import { X } from 'lucide-react';
import { ShareCardTemplate, ShareContent } from './ShareCardTemplate';
import { ShareCardButton } from './ShareCardButton';

interface ShareModalProps {
  content: ShareContent | null;
  onClose: () => void;
}

export function ShareModal({ content, onClose }: ShareModalProps) {
  const exportRef = useRef<HTMLDivElement>(null);
  const [narrow, setNarrow] = useState(() => typeof window !== 'undefined' && window.innerWidth < 640);
  // The eyebrow names the kind of card ("Top Artists", "Vibe"), never what's on it.
  const card = content?.eyebrow;

  useEffect(() => {
    if (card) trackShare('open', card);
  }, [card]);

  useLayoutEffect(() => {
    const update = () => setNarrow(window.innerWidth < 640);
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  if (!content) return null;

  const filename = `musevibe-${content.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center overflow-hidden bg-black/70 px-3 py-2 backdrop-blur-sm sm:px-6 sm:py-3"
      onClick={onClose}
    >
      {/* Full-size card used only for PNG export, so the shared image stays the designed poster. */}
      <div
        aria-hidden
        className="pointer-events-none fixed top-0"
        style={{ left: -10000 }}
      >
        <div ref={exportRef} className="overflow-hidden rounded-2xl">
          <ShareCardTemplate content={content} />
        </div>
      </div>

      <div
        className="flex max-h-[calc(100dvh-0.5rem)] w-full max-w-full flex-col items-center"
        onClick={e => e.stopPropagation()}
      >
        <div
          className="relative min-h-0 w-full overflow-x-hidden overflow-y-auto"
          style={{ maxWidth: narrow ? '100%' : (content.width ?? 640) }}
        >
          <div className="relative">
            <div className="pointer-events-none sticky top-2 z-30 flex h-0 justify-end pr-2">
              <button
                onClick={onClose}
                aria-label="Close"
                className="pointer-events-auto flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-gray-800 text-white shadow-lg hover:bg-gray-700 sm:h-8 sm:w-8"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="overflow-hidden rounded-2xl shadow-2xl">
              <ShareCardTemplate content={content} preview={narrow} />
            </div>
          </div>
        </div>

        <div className="mt-3 flex shrink-0 justify-center">
          <ShareCardButton
            targetRef={exportRef}
            filename={filename}
            title={`My ${content.eyebrow} — ${SITE_WORDMARK}`}
            text={`Check out my ${content.title} on MuseVibe! Discover yours at ${SITE_BRAND_URL}`}
            className="!bg-white/10 !border-white/20 !px-4 !py-2.5 !text-sm"
            onResult={result => trackShare(result, content.eyebrow)}
          />
        </div>
      </div>
    </div>
  );
}
