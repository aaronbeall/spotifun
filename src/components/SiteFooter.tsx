import Link from 'next/link';
import { TipLink } from './TipJar';

const SITE = 'https://metamodernmonkey.com';

const LINKS = [
  { href: '/about', label: 'About' },
  { href: '/about/vacrs', label: 'VACRS' },
  { href: '/about#privacy', label: 'Privacy' },
  { href: '/about#terms', label: 'Terms' },
  { href: '/about#contact', label: 'Contact' },
];

export function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-white/10 bg-gray-950">
      <div className="mx-auto flex max-w-7xl flex-col items-center gap-3 px-4 py-8 text-center text-sm text-gray-500 sm:px-6">
        <p className="text-gray-300">
          Made with ❤️ and 🍌 by{' '}
          <a href={SITE} target="_blank" rel="noopener noreferrer" className="text-gray-200 underline decoration-white/20 underline-offset-2 hover:text-white">
            Meta Modern Monkey
          </a>
        </p>
        <TipLink
          placement="footer"
          className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/25 bg-amber-300/10 px-3 py-1 text-xs font-medium text-amber-200 hover:border-amber-300/50 hover:bg-amber-300/15"
        >
          ☕ Enjoying it? Tip the monkey
        </TipLink>
        <p>
          © {year}{' '}
          <a href={SITE} target="_blank" rel="noopener noreferrer" className="hover:text-gray-300">
            Meta Modern Monkey
          </a>
          . All rights reserved.
        </p>
        <p className="max-w-2xl text-xs leading-relaxed">
          MuseVibe is an independent project. Listening history comes from ListenBrainz, and genre tags come from MusicBrainz.
          Album covers come from the Cover Art Archive. Artist and genre photos come from Wikidata and Wikimedia Commons.
          Spotify is a trademark of Spotify AB. MuseVibe is not affiliated with Spotify, ListenBrainz, or MetaBrainz.
        </p>
        <nav className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs">
          {LINKS.map(link => (
            <Link
              key={link.href}
              href={link.href}
              className="text-gray-400 hover:text-gray-200"
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
