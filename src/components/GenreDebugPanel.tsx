'use client';

import { useMemo, useState } from 'react';
import { ChevronUp, ChevronDown } from 'lucide-react';
import { ArtistGenreDebugInfo, GenreMatchKind, GenreTagDebugInfo } from '@/types';

interface GenreDebugPanelProps {
  debugData?: ArtistGenreDebugInfo[];
  overallCoverage?: number;
  isLoading: boolean;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

const KIND_META: Record<GenreMatchKind, { label: string; className: string; description: string }> = {
  exact: {
    label: 'exact',
    className: 'bg-green-900/40 border-green-600 text-green-200',
    description: 'Tag is a taxonomy node name'
  },
  alias: {
    label: 'alias',
    className: 'bg-teal-900/40 border-teal-600 text-teal-200',
    description: 'Tag is a listed alias of a node (e.g. "punk rock" → punk)'
  },
  partial: {
    label: 'partial',
    className: 'bg-lime-900/40 border-lime-600 text-lime-200',
    description: 'A node alias appears as whole words inside the tag (longest wins)'
  },
  keyword: {
    label: 'keyword',
    className: 'bg-amber-900/40 border-amber-600 text-amber-200',
    description: 'Only the last word of the tag matched a node'
  },
  descriptor: {
    label: 'mood',
    className: 'bg-pink-900/40 border-pink-600 text-pink-200',
    description: 'Not a genre, but a mood/descriptor in the descriptor vocabulary'
  },
  unknown: {
    label: 'unmatched',
    className: 'bg-red-900/40 border-red-600 text-red-200',
    description: 'Nothing matched'
  }
};

const KIND_ORDER: GenreMatchKind[] = ['exact', 'alias', 'partial', 'keyword', 'descriptor', 'unknown'];

function tagTooltip(t: GenreTagDebugInfo): string {
  const lines = [
    `"${t.tag}" (MusicBrainz)`,
    `Match: ${KIND_META[t.kind].label} — ${KIND_META[t.kind].description}`
  ];
  if (t.filteredAsJunk) lines.push('Dropped by the junk-tag filter before classification');
  if (t.node) lines.push(`Node: ${t.node}`);
  if (t.scoresFrom && t.scoresFrom !== t.node) lines.push(`Scores inherited from: ${t.scoresFrom}`);
  lines.push(t.usedInScoring ? 'Used in VACRS scoring' : 'NOT used in VACRS scoring');
  return lines.join('\n');
}

function TagChip({ tag }: { tag: GenreTagDebugInfo }) {
  const meta = KIND_META[tag.kind];
  const showNode = tag.node && tag.node !== tag.tag.toLowerCase();
  return (
    <span
      title={tagTooltip(tag)}
      className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-xs cursor-help ${meta.className} ${
        tag.usedInScoring ? '' : 'border-dashed opacity-70'
      } ${tag.filteredAsJunk ? 'opacity-50' : ''}`}
    >
      <span className={tag.filteredAsJunk ? 'line-through' : ''}>{tag.tag}</span>
      {showNode && <span className="opacity-70">→ {tag.node}</span>}
      {tag.scoresFrom && tag.scoresFrom !== tag.node && (
        <span className="opacity-50">({tag.scoresFrom})</span>
      )}
    </span>
  );
}

function TagSummary({ title, titleClassName, chipClassName, entries }: {
  title: string;
  titleClassName: string;
  chipClassName: string;
  entries: Array<[string, number]>;
}) {
  return (
    <div className="p-3 bg-gray-800/50 rounded-lg border border-gray-700">
      <h4 className={`font-semibold text-sm mb-2 ${titleClassName}`}>{title} ({entries.length})</h4>
      <div className="flex flex-wrap gap-1 max-h-40 overflow-auto">
        {entries.length === 0 && <span className="text-gray-500 text-xs">None</span>}
        {entries.map(([tag, count]) => (
          <span key={tag} className={`px-1.5 py-0.5 rounded border text-xs ${chipClassName}`}>
            {tag}{count > 1 && <span className="opacity-60"> ×{count}</span>}
          </span>
        ))}
      </div>
    </div>
  );
}

/**
 * Dev-only debug panel for genre classification.
 * Shows how every MusicBrainz tag resolved, per artist, as a bottom drawer.
 */
export function GenreDebugPanel({ debugData, overallCoverage, isLoading, isOpen, onOpenChange }: GenreDebugPanelProps) {
  const [onlyProblems, setOnlyProblems] = useState(false);

  const summary = useMemo(() => {
    const kindCounts = Object.fromEntries(KIND_ORDER.map(k => [k, 0])) as Record<GenreMatchKind, number>;
    const unmatched = new Map<string, number>();
    const moods = new Map<string, number>();
    const junk = new Map<string, number>();
    const bump = (m: Map<string, number>, tag: string) => m.set(tag, (m.get(tag) ?? 0) + 1);
    for (const artist of debugData ?? []) {
      for (const t of artist.tags) {
        kindCounts[t.kind]++;
        if (t.kind === 'descriptor') bump(moods, t.tag);
        if (t.filteredAsJunk) bump(junk, t.tag);
        else if (t.kind === 'unknown') bump(unmatched, t.tag);
      }
    }
    const byCount = (m: Map<string, number>) => Array.from(m.entries()).sort((a, b) => b[1] - a[1]);
    return { kindCounts, unmatched: byCount(unmatched), moods: byCount(moods), junk: byCount(junk) };
  }, [debugData]);

  const data = debugData ?? [];
  const rows = onlyProblems
    ? data.filter(a => a.tags.length === 0 || a.tags.some(t => t.kind === 'unknown'))
    : data;

  return (
    <>
      {!isOpen && (
        <button
          onClick={() => onOpenChange(true)}
          className="fixed bottom-4 right-4 z-50 bg-yellow-500 hover:bg-yellow-400 text-black font-bold px-4 py-2 rounded-lg shadow-xl flex items-center gap-2 transition-all"
          aria-label="Open debug panel"
        >
          <span className="text-sm">Genre Debug</span>
          <ChevronUp className="w-4 h-4" />
        </button>
      )}

      {isOpen && (
        <div className="fixed bottom-0 left-0 right-0 z-50 bg-gray-900/98 border-t-4 border-yellow-500 shadow-2xl max-h-[75vh] flex flex-col">
          <div className="flex items-center justify-between px-6 py-3 border-b border-gray-700 bg-gray-800/50 gap-4">
            <div>
              <h3 className="text-yellow-400 font-bold text-lg">
                Genre Classification Debug
                {isLoading && <span className="ml-2 text-xs font-normal text-gray-400 animate-pulse">refreshing…</span>}
              </h3>
              <p className="text-gray-400 text-xs">
                Overall coverage: {overallCoverage !== undefined ? `${Math.round(overallCoverage * 100)}%` : 'N/A'}
                {' • '}
                {KIND_ORDER.map(k => `${KIND_META[k].label} ${summary.kindCounts[k]}`).join(' · ')}
              </p>
            </div>
            <div className="flex items-center gap-4">
              <label className="flex items-center gap-2 text-xs text-gray-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={onlyProblems}
                  onChange={e => setOnlyProblems(e.target.checked)}
                  className="accent-yellow-500"
                />
                Only artists with unmatched tags
              </label>
              <button
                onClick={() => onOpenChange(false)}
                className="text-gray-400 hover:text-white transition-colors p-2 hover:bg-gray-700 rounded"
                aria-label="Close debug panel"
              >
                <ChevronDown className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-auto p-6 space-y-6">
            {data.length === 0 ? (
              <p className="text-gray-400 text-sm">
                {isLoading
                  ? 'Loading genre debug data…'
                  : 'No debug data in the stats response. It is only returned by the dev server (NODE_ENV=development).'}
              </p>
            ) : (<>
            <div className="grid md:grid-cols-3 gap-4">
              <TagSummary
                title="Unmatched tags — candidates for the taxonomy or mood vocabulary"
                titleClassName="text-red-300"
                chipClassName={KIND_META.unknown.className}
                entries={summary.unmatched}
              />
              <TagSummary
                title="Mood tags recognized — shown here, not used in scoring"
                titleClassName="text-pink-300"
                chipClassName={KIND_META.descriptor.className}
                entries={summary.moods}
              />
              <TagSummary
                title="Dropped by junk-tag filter"
                titleClassName="text-gray-300"
                chipClassName="bg-gray-800 border-gray-600 text-gray-400 line-through"
                entries={summary.junk}
              />
            </div>

            <table className="w-full text-sm text-left border-collapse">
              <thead className="bg-gray-800 sticky top-0 z-10">
                <tr>
                  <th className="px-4 py-2 text-yellow-400 font-semibold border-b border-gray-700">Artist</th>
                  <th className="px-4 py-2 text-yellow-400 font-semibold border-b border-gray-700">Tags → matched node</th>
                  <th className="px-4 py-2 text-yellow-400 font-semibold border-b border-gray-700">VACRS</th>
                  <th className="px-4 py-2 text-yellow-400 font-semibold border-b border-gray-700">Coverage</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(artist => (
                  <tr key={artist.artistName} className="border-b border-gray-800/50 hover:bg-gray-800/30 align-top">
                    <td className="px-4 py-2 text-white font-medium whitespace-nowrap">{artist.artistName}</td>
                    <td className="px-4 py-2">
                      <div className="flex flex-wrap gap-1">
                        {artist.tags.map((t, i) => <TagChip key={`${t.tag}-${i}`} tag={t} />)}
                      </div>
                    </td>
                    <td className="px-4 py-2 text-gray-400 font-mono text-xs whitespace-nowrap">
                      {artist.vacrsScores ? (
                        <span>
                          V{artist.vacrsScores.valence.toFixed(2)} A{artist.vacrsScores.arousal.toFixed(2)}{' '}
                          C{artist.vacrsScores.complexity.toFixed(2)} R{artist.vacrsScores.rawness.toFixed(2)}{' '}
                          S{artist.vacrsScores.socialPresence.toFixed(2)}
                        </span>
                      ) : (
                        <span className="text-red-400">No scores</span>
                      )}
                    </td>
                    <td className="px-4 py-2 whitespace-nowrap">
                      <span className={`font-semibold ${
                        artist.coverage >= 0.8 ? 'text-green-400' : artist.coverage >= 0.5 ? 'text-yellow-400' : 'text-red-400'
                      }`}>
                        {Math.round(artist.coverage * 100)}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="p-4 bg-gray-800/50 rounded-lg border border-gray-700 text-xs text-gray-300 space-y-2">
              <h4 className="text-yellow-400 font-semibold text-sm">Legend</h4>
              <div className="flex flex-wrap gap-2">
                {KIND_ORDER.map(k => (
                  <span key={k} className={`px-1.5 py-0.5 rounded border ${KIND_META[k].className}`} title={KIND_META[k].description}>
                    {KIND_META[k].label}: {KIND_META[k].description}
                  </span>
                ))}
              </div>
              <p>
                Tags come from MusicBrainz. <b>→ node</b> shows the taxonomy node it resolved to;
                a node in parentheses means scores were inherited from that parent.
                Every raw tag the pipeline received is shown, whether or not it affects scoring.
                Dashed chips are not used in VACRS scoring. Struck-through chips were dropped by the
                junk filter (nationality, decade, &quot;seen live&quot;, generic contexts like &quot;chill&quot;).
                Hover any chip for details.
              </p>
            </div>
            </>)}
          </div>
        </div>
      )}
    </>
  );
}
