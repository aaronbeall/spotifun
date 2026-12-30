import Link from 'next/link';
import { ListenBrainzGuide, ListenBrainzLinks } from '@/components/ListenBrainzGuide';

export function ListenBrainzEmptyState({ username }: { username: string }) {
  return (
    <div className="min-h-screen bg-gray-950 px-4 py-12 text-white sm:px-6">
      <div className="mx-auto max-w-xl">
        <p className="text-xs font-semibold uppercase tracking-widest text-violet-300">Connected as {username}</p>
        <h1 className="mt-2 font-display text-4xl font-extrabold tracking-tight">No listens yet</h1>
        <p className="mt-4 text-lg leading-relaxed text-gray-300">
          MuseVibe can see the ListenBrainz account, and that account has not recorded any plays. Once Spotify listening lands in ListenBrainz, this page becomes the profile.
        </p>
        <div className="mt-8 rounded-3xl border border-white/10 bg-white/[0.03] p-6">
          <ListenBrainzGuide />
        </div>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <a
            href="https://listenbrainz.org/settings/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-500 px-6 py-3 font-semibold text-white"
          >
            Connect Spotify in ListenBrainz
          </a>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex items-center justify-center rounded-full border border-white/15 px-6 py-3 font-semibold text-gray-100 hover:bg-white/10"
          >
            Check again
          </button>
        </div>
        <div className="mt-4">
          <ListenBrainzLinks />
        </div>
        <Link href="/api/auth/logout" className="mt-6 inline-block text-sm text-gray-500 hover:text-gray-300">
          Sign out
        </Link>
      </div>
    </div>
  );
}
