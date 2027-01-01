import type { Metadata } from 'next';
import Link from 'next/link';
import { TipLink } from '@/components/TipJar';

export const metadata: Metadata = {
  title: 'About',
  alternates: { canonical: '/about' },
  description: 'What MuseVibe is, how to connect ListenBrainz, and the privacy and terms that cover that connection.',
};

export default function AboutPage() {
  return (
    <article className="space-y-12">
      <header>
        <p className="text-xs font-semibold uppercase tracking-widest text-violet-300">About</p>
        <h1 className="mt-2 text-4xl font-bold tracking-tight text-white">Discover your inner musical vibe.</h1>
        <p className="mt-4 text-lg leading-relaxed text-gray-300">
          MuseVibe is an independent project built around self-discovery through music. It turns your ListenBrainz history into a personal profile: the artists you play, the genres you explore, your musical vibes, achievements, and a listener persona.
        </p>
        <p className="mt-4 text-lg leading-relaxed text-gray-300">
          Spotify no longer gives a small app a public way to read everyone&apos;s listening, which is a tidy way
          to make a personal dashboard feel like a licensing exercise. Last.fm now asks
          the owner of an API key to pay for read access. ListenBrainz is the free listening log MuseVibe uses
          instead. You can keep playing on Spotify. ListenBrainz records the plays, and MuseVibe reads that record.
        </p>
      </header>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-white">How to connect</h2>
        <p>
          Sign in with ListenBrainz. MuseVibe does not ask you to type a username. Connect your listening history in three steps:
        </p>
        <ol className="list-decimal space-y-2 pl-5">
          <li>Keep listening on Spotify, or wherever you already play music.</li>
          <li>Create a ListenBrainz account and connect Spotify in ListenBrainz settings, or import a Spotify history file.</li>
          <li>Come back and sign in with that ListenBrainz account.</li>
        </ol>
        <p>
          <Link href="/connect" className="text-violet-300 underline decoration-violet-300/40 underline-offset-2 hover:text-violet-200">
            Open the connect page
          </Link>
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-white">What you can look at</h2>
        <p>
          After you connect, the dashboard can describe recent listens, top artists, top tracks, Loved Tracks,
          or a ListenBrainz playlist. Top lists use ListenBrainz ranges: this week, last week, this month,
          last month, this year, last year, and all time. The same cards follow that choice:
          artists, tracks, genres, popularity, a trait spectrum, a vibe, and a persona.
        </p>
        <p>
          Music Story maps the view you have open: the persona, replays, streaks, deep cuts, and how many
          years the songs span. A separate comparison sets that view next to your top artists across this month,
          this year, and all time. There is no global leaderboard.
        </p>
      </section>

      <section id="support" className="scroll-mt-8 space-y-3">
        <h2 className="text-xl font-semibold text-white">Keeping the lights on</h2>
        <p>
          MuseVibe has no ads and nothing is locked. It does have a server bill and a developer who runs on coffee
          and bananas. If it has made you grin, tips go straight into keeping it running and adding new toys.
        </p>
        <TipLink
          placement="about"
          className="inline-flex items-center gap-2 rounded-full bg-amber-300 px-4 py-2 text-sm font-semibold text-gray-950 hover:bg-amber-200"
        />
      </section>

      <section id="contact" className="scroll-mt-8 space-y-3">
        <h2 className="text-xl font-semibold text-white">Contact</h2>
        <p>
          Bugs, questions, and requests to take something down go to the project repository.
        </p>
        <p>
          <a
            href="https://github.com/aaronbeall/spotifun/issues"
            className="text-violet-300 underline decoration-violet-300/40 underline-offset-2 hover:text-violet-200"
          >
            Open an issue on GitHub
          </a>
        </p>
      </section>

      <section id="privacy" className="scroll-mt-8 space-y-3">
        <h2 className="text-xl font-semibold text-white">Privacy</h2>
        <p className="text-sm text-gray-500">Last updated December 28, 2026.</p>
        <p>
          MuseVibe does not keep a user database on a server. Signing in with ListenBrainz tells MuseVibe which
          account you are. MuseVibe then reads that account&apos;s public listening history, stats, Loved Tracks,
          playlists, and now-playing status. You can revoke MuseVibe from your MetaBrainz account at any time.
        </p>
        <p>
          This browser keeps a separate journal for each ListenBrainz account you sign in with: sign-ins, the
          profile requests you make, the persona and vibe each result lands on, and genre names that do not
          match the trait list. The badges on your dashboard read that account&apos;s journal. It is not uploaded.
          Settings on the dashboard can forget it.
        </p>
        <p>
          The ListenBrainz username, and the MetaBrainz access and refresh tokens from sign-in, are stored in
          httpOnly cookies. The username cookie lasts 30 days. MuseVibe does not sell this data and does not use
          it for advertising.
        </p>
        <p>
          The site loads Google Tag Manager (GTM-5ZH965VP) and Google Analytics to measure how the site is used:
          which pages are opened, which buttons are clicked, which views, time ranges and cards are picked, which
          share cards are made, and which persona and vibe a profile lands on, including the personas, vibes, and
          badges you unlock. Song, artist, album, playlist, and genre names are not sent. That usage data goes to
          Google and uses Google Analytics cookies. It is not used for advertising. The listening journal stored
          in this browser is not uploaded.
        </p>
        <p>
          You can turn usage analytics off, or back on, under Settings on the dashboard. Visitors whose clock is
          set to a European time zone are asked first, and analytics stays off until they say yes.
        </p>
        <p>
          Genre tags come from MusicBrainz, through ListenBrainz metadata. Those lookups use artist ids from
          the listens. MusicBrainz is not told who you are.
        </p>
      </section>

      <section id="terms" className="scroll-mt-8 space-y-3">
        <h2 className="text-xl font-semibold text-white">Terms</h2>
        <p>
          MuseVibe is offered as-is, for personal use. There is no warranty. The profiles are an interpretation
          of genre tags and your ListenBrainz history. They are not a diagnosis, a credit score, or a statement from Spotify or ListenBrainz.
        </p>
        <p>
          You are responsible for the ListenBrainz account you connect. Do not use MuseVibe to scrape accounts that
          are not yours, or in a way that breaks ListenBrainz or MusicBrainz terms. Visits are measured as described in
          the privacy section.
        </p>
        <p>
          VACRS, the trait model described on the{' '}
          <Link href="/about/vacrs" className="text-violet-300 underline decoration-violet-300/40 underline-offset-2 hover:text-violet-200">
            VACRS page
          </Link>
          , is part of this project. The write-up is here so you can see how a persona is chosen. It is not a license
          to copy the model into another product.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-white">Names</h2>
        <p>
          MuseVibe is not affiliated with, endorsed by, or sponsored by Spotify AB, ListenBrainz, or the MetaBrainz Foundation.
          Spotify is a trademark of Spotify AB. Listening data comes from ListenBrainz. Genre tags come from MusicBrainz.
          Album covers come from the Cover Art Archive. Artist and genre photos come from Wikidata and Wikimedia Commons,
          and each photo keeps its Commons credit. When a free image is missing, MuseVibe draws a placeholder.
        </p>
      </section>

      <Link
        href="/about/vacrs"
        className="block rounded-2xl border border-white/10 bg-white/[0.03] p-6 transition-colors hover:border-violet-400/40 hover:bg-white/[0.05]"
      >
        <p className="text-xs font-semibold uppercase tracking-widest text-violet-300">The model</p>
        <h2 className="mt-2 text-2xl font-semibold text-white">VACRS, and how it becomes a persona</h2>
        <p className="mt-2 text-gray-400">
          Five trait axes score the music. Six yes-or-no questions, two of them from those traits, name the listener.
        </p>
      </Link>
    </article>
  );
}
