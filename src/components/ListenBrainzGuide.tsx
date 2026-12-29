import Link from 'next/link';

const STEPS = [
  {
    title: 'Keep listening on Spotify',
    body: 'Spotifun does not replace Spotify. Play music the way you already do.',
  },
  {
    title: 'Send those plays to ListenBrainz',
    body: 'Create a free ListenBrainz account, then connect Spotify in ListenBrainz settings. ListenBrainz can also import a Spotify history file, or pick up plays from Web Scrobbler.',
  },
  {
    title: 'Sign in here',
    body: 'Use the same ListenBrainz account. Spotifun reads that history and builds the profile. There is no username to type.',
  },
];

export function ListenBrainzGuide({ compact = false }: { compact?: boolean }) {
  return (
    <ol className={compact ? 'space-y-3' : 'space-y-4'}>
      {STEPS.map((step, index) => (
        <li key={step.title} className="flex gap-3 text-left">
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
