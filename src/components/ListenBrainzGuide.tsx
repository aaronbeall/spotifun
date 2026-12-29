import type { ReactNode } from 'react';
import Link from 'next/link';

const LINK_CLASS = 'text-violet-300 underline decoration-violet-300/40 underline-offset-2 hover:text-violet-200';

const SPOTIFY_URL = 'https://open.spotify.com/';
const LISTENBRAINZ_SIGNUP_URL = 'https://listenbrainz.org/login/';
const LISTENBRAINZ_SETTINGS_URL = 'https://listenbrainz.org/settings/';
const LISTENBRAINZ_IMPORT_URL = 'https://listenbrainz.org/settings/import/';
const WEB_SCROBBLER_URL = 'https://webscrobbler.com/';

function ExtLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} className={LINK_CLASS} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  );
}

const STEPS: { title: ReactNode; body: ReactNode; key: string }[] = [
  {
    key: 'spotify',
    title: <>Keep listening on <ExtLink href={SPOTIFY_URL}>Spotify</ExtLink></>,
    body: <>Spotifun does not replace <ExtLink href={SPOTIFY_URL}>Spotify</ExtLink>. Play music the way you already do.</>,
  },
  {
    key: 'listenbrainz',
    title: 'Send those plays to ListenBrainz',
    body: (
      <>
        Create a free <ExtLink href={LISTENBRAINZ_SIGNUP_URL}>ListenBrainz account</ExtLink>, then connect Spotify in <ExtLink href={LISTENBRAINZ_SETTINGS_URL}>ListenBrainz settings</ExtLink>. ListenBrainz can also import a <ExtLink href={LISTENBRAINZ_IMPORT_URL}>Spotify history file</ExtLink>, or pick up plays from <ExtLink href={WEB_SCROBBLER_URL}>Web Scrobbler</ExtLink>.
      </>
    ),
  },
  {
    key: 'signin',
    title: 'Sign in here',
    body: 'Use the same ListenBrainz account. Spotifun reads that history and builds the profile. There is no username to type.',
  },
];

export function ListenBrainzGuide({ compact = false }: { compact?: boolean }) {
  return (
    <ol className={compact ? 'space-y-3' : 'space-y-4'}>
      {STEPS.map((step, index) => (
        <li key={step.key} className="flex gap-3 text-left">
          <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-violet-500/20 text-sm font-semibold text-violet-200">
            {index + 1}
          </span>
          <div>
            <p className="font-semibold text-white">{step.title}</p>
            <p className="mt-1 text-sm leading-relaxed text-gray-400">{step.body}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

export function ListenBrainzLinks() {
  return (
    <p className="text-sm text-gray-500">
      New to ListenBrainz?{' '}
      <a href="https://listenbrainz.org/" className="text-violet-300 underline decoration-violet-300/40 underline-offset-2 hover:text-violet-200" target="_blank" rel="noopener noreferrer">
        Create an account
      </a>
      {' '}or{' '}
      <a href="https://listenbrainz.org/settings/" className="text-violet-300 underline decoration-violet-300/40 underline-offset-2 hover:text-violet-200" target="_blank" rel="noopener noreferrer">
        connect Spotify
      </a>
      . You can also{' '}
      <Link href="/example" className="text-violet-300 underline decoration-violet-300/40 underline-offset-2 hover:text-violet-200">
        peek at Sam&apos;s profile
      </Link>
      .
    </p>
  );
}
