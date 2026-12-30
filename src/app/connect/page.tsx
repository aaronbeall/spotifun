'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ListenBrainzGuide, ListenBrainzLinks } from '@/components/ListenBrainzGuide';

const ERRORS: Record<string, string> = {
  access_denied: 'ListenBrainz sign-in was cancelled. You can try again whenever you want.',
  auth_failed: 'Sign-in did not finish. Try connecting again.',
  not_configured: 'This Spotifun install is missing its ListenBrainz sign-in keys. The site owner needs to add them before anyone can connect.',
  no_listenbrainz: 'That MetaBrainz login worked, but ListenBrainz does not have a profile for it yet. Open ListenBrainz once, then come back.',
};

function ConnectContent() {
  const params = useSearchParams();
  const error = params.get('error');
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/auth/session')
      .then(response => (response.ok ? response.json() : { signedIn: false }))
      .then((session: { signedIn?: boolean }) => {
        if (!cancelled && session.signedIn) window.location.replace('/dashboard');
      })
      .finally(() => {
        if (!cancelled) setChecking(false);
      });
    return () => { cancelled = true; };
  }, []);

  return (
    <div className="min-h-screen bg-gray-950 px-4 py-12 text-white sm:px-6">
      <div className="mx-auto max-w-xl">
        <Link href="/" className="text-sm text-gray-400 hover:text-white">Back to Spotifun</Link>
        <p className="mt-8 text-xs font-semibold uppercase tracking-widest text-violet-300">Connect</p>
        <h1 className="mt-2 font-display text-4xl font-extrabold tracking-tight">Spotify to ListenBrainz to Spotifun</h1>
        <p className="mt-4 text-lg leading-relaxed text-gray-300">
          Spotifun reads a ListenBrainz history. Sign in with ListenBrainz and the profile opens on that account.
          Spotify still has the songs. A small public app no longer gets an easy way to read them.
        </p>

        {error && (
          <p className="mt-6 rounded-2xl border border-amber-400/30 bg-amber-950/40 px-4 py-3 text-sm text-amber-100">
            {ERRORS[error] || 'Something went wrong while connecting. Try again.'}
          </p>
        )}

        <div className="mt-8 rounded-3xl border border-white/10 bg-white/[0.03] p-6">
          <ListenBrainzGuide />
        </div>

        <a
          href="/api/auth/listenbrainz"
          className="mt-8 inline-flex w-full items-center justify-center rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-500 px-6 py-3 font-semibold text-white shadow-lg shadow-fuchsia-500/25 hover:from-violet-400 hover:to-fuchsia-400"
        >
          {checking ? 'Checking your session…' : 'Sign in with ListenBrainz'}
        </a>
        <div className="mt-4">
          <ListenBrainzLinks />
        </div>
      </div>
    </div>
  );
}

export default function ConnectPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-gray-950" />}>
      <ConnectContent />
    </Suspense>
  );
}
