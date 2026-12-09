'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import type { PublicSource } from '@/server/public/queries';
import { ACCESS_ORDER, describeAccess, tallyAccess } from '@/domain/sources/access';

/**
 * The source register, as something a reader can actually work through.
 *
 * The register was a correct list and an unusable page: 220 works grouped by
 * type, no way to find one, and nothing on a row to say whether this index had
 * read it. Both failures pointed the same way — a reader scanning it would
 * take it for a library.
 *
 * So two things are added and nothing is removed. Every row says what this
 * index holds of the work, from the register's own field. And the list can be
 * narrowed: by text, by kind of source, and by what is held. The filtering is
 * client-side over a list the server already sent whole, which keeps the page
 * one request and keeps the counts above the list honest — they are counted
 * from the rows, never written down.
 *
 * What is deliberately absent: any way to reach a source file. There is none
 * to reach. `public_v_sources` carries no filename, path, hash or extracted
 * text, so there is nothing here for a filter to accidentally expose.
 */

/** Reading order: what carries most weight about people, first. */
const TYPE_ORDER: readonly string[] = [
  'regulatory_label',
  'clinical_trial_registry',
  'primary_journal_article',
  'systematic_review_meta_analysis',
  'regulatory_guidance',
  'compendial_standard',
  'academic_textbook',
  'academic_methods_reference',
  'practitioner_handbook',
  'expert_interview',
  'conference_presentation',
  'manufacturer_quality_document',
  'community_experiential',
  'other',
];

function typeRank(key: string): number {
  const index = TYPE_ORDER.indexOf(key);
  return index === -1 ? TYPE_ORDER.length : index;
}

function Readout({
  value,
  label,
  detail,
}: {
  value: string;
  label: string;
  detail?: string | undefined;
}) {
  return (
    <div className="flex flex-col border-t border-[rgb(165_243_252/0.16)] pt-5">
      <dt className="order-2 mt-2.5 text-sm font-medium text-[var(--sx-soft)]">{label}</dt>
      <dd className="order-1">
        <span className="sx-stat-value block text-[var(--sx-text)]">{value}</span>
      </dd>
      {detail === undefined ? null : (
        <dd className="order-3 mt-1 text-xs text-[var(--sx-faint)]">{detail}</dd>
      )}
    </div>
  );
}

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`sx-mono rounded-full border px-4 py-1.5 text-[0.6875rem] tracking-[0.1em] uppercase transition-colors ${
        active
          ? 'border-[var(--sx-cyan-soft)] text-[var(--sx-text)]'
          : 'border-[var(--sx-line-strong)] text-[var(--sx-faint)] hover:text-[var(--sx-soft)]'
      }`}
    >
      {children}
    </button>
  );
}

function matches(source: PublicSource, query: string): boolean {
  if (query === '') return true;
  const needle = query.trim().toLowerCase();
  if (needle === '') return true;
  const haystack = [
    source.title,
    source.sourceKey,
    source.publicationName ?? '',
    source.publisher ?? '',
    ...source.authors,
  ]
    .join(' ')
    .toLowerCase();
  return haystack.includes(needle);
}

export function SourceRegister({ sources }: { sources: readonly PublicSource[] }) {
  const [query, setQuery] = useState('');
  const [access, setAccess] = useState<string | null>(null);
  const [type, setType] = useState<string | null>(null);

  const tally = useMemo(() => tallyAccess(sources.map((s) => s.accessStatus)), [sources]);

  const typeLabels = useMemo(() => {
    const labels = new Map<string, string>();
    for (const source of sources) labels.set(source.sourceTypeKey, source.sourceTypeLabel);
    return [...labels].sort(([a], [b]) => typeRank(a) - typeRank(b));
  }, [sources]);

  const accessCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const source of sources) {
      counts.set(source.accessStatus, (counts.get(source.accessStatus) ?? 0) + 1);
    }
    return counts;
  }, [sources]);

  const shown = useMemo(
    () =>
      sources.filter(
        (s) =>
          matches(s, query) &&
          (access === null || s.accessStatus === access) &&
          (type === null || s.sourceTypeKey === type),
      ),
    [sources, query, access, type],
  );

  const groups = useMemo(() => {
    const byType = new Map<string, PublicSource[]>();
    for (const source of shown) {
      byType.set(source.sourceTypeKey, [...(byType.get(source.sourceTypeKey) ?? []), source]);
    }
    return [...byType.entries()].sort(([a], [b]) => typeRank(a) - typeRank(b));
  }, [shown]);

  const cited = sources.filter((s) => s.citedByCount > 0).length;
  const filtered = query !== '' || access !== null || type !== null;

  return (
    <article className="bg-[var(--sx-bg)] pb-24">
      <section className="relative overflow-hidden pt-28 pb-14 sm:pt-32">
        <div className="sx-grid-bg" aria-hidden="true" />
        <div className="sx-wrap relative">
          <p className="sx-kicker">The register</p>
          <h1 className="sx-display mt-5 text-[var(--sx-text)]">Sources</h1>
          <p className="sx-lede mt-7 max-w-[58ch]">
            Every work this index has registered, and what each one can be asked to support. Follow
            any statement on the site and it ends here.
          </p>
          <p className="mt-5 max-w-[62ch] text-base leading-relaxed text-[var(--sx-soft)]">
            This is a register, not a library. No source file is served from it. Each row says what
            this index holds of the work, because a statement resting on an abstract and a statement
            resting on a book somebody read are not the same statement.
          </p>

          <dl className="mt-12 grid grid-cols-2 gap-x-6 gap-y-9 lg:grid-cols-4">
            <Readout value={String(sources.length)} label="Registered sources" />
            <Readout
              value={String(tally.held)}
              label="Held and read"
              detail={`${String(tally.notHeld)} are registered without a copy`}
            />
            <Readout
              value={String(tally.oursToClose)}
              label="Obtainable, not yet held"
              detail="Nothing here is obtained by bypassing a paywall"
            />
            <Readout value={String(cited)} label="Carrying a published statement" />
          </dl>
        </div>
      </section>

      <div className="sx-divider" aria-hidden="true" />

      {/* Narrowing ------------------------------------------------------- */}
      <section className="sx-section pb-0" aria-labelledby="find-title">
        <div className="sx-wrap">
          <h2 id="find-title" className="sr-only">
            Find a source
          </h2>
          <label className="block">
            <span className="sx-mono text-[0.6875rem] tracking-[0.14em] text-[var(--sx-faint)] uppercase">
              Find a source
            </span>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Title, author, journal or register key"
              className="mt-3 w-full max-w-[34rem] rounded-xl border border-[var(--sx-line-strong)] bg-transparent px-4 py-2.5 text-[var(--sx-text)] placeholder:text-[var(--sx-faint)] focus:border-[var(--sx-cyan-soft)] focus:outline-none"
            />
          </label>

          <div className="mt-8">
            <p className="sx-mono text-[0.6875rem] tracking-[0.14em] text-[var(--sx-faint)] uppercase">
              What is held
            </p>
            <div className="mt-3 flex flex-wrap gap-2.5">
              <Chip active={access === null} onClick={() => setAccess(null)}>
                Any
              </Chip>
              {ACCESS_ORDER.filter((state) => (accessCounts.get(state) ?? 0) > 0).map((state) => (
                <Chip
                  key={state}
                  active={access === state}
                  onClick={() => setAccess(access === state ? null : state)}
                >
                  {describeAccess(state).label} ({accessCounts.get(state) ?? 0})
                </Chip>
              ))}
            </div>
          </div>

          <div className="mt-6">
            <p className="sx-mono text-[0.6875rem] tracking-[0.14em] text-[var(--sx-faint)] uppercase">
              Kind of source
            </p>
            <div className="mt-3 flex flex-wrap gap-2.5">
              <Chip active={type === null} onClick={() => setType(null)}>
                Any
              </Chip>
              {typeLabels.map(([key, label]) => (
                <Chip key={key} active={type === key} onClick={() => setType(type === key ? null : key)}>
                  {label}
                </Chip>
              ))}
            </div>
          </div>

          <p className="mt-8 text-sm text-[var(--sx-faint)]" role="status">
            {shown.length === sources.length
              ? `Showing all ${String(sources.length)} sources.`
              : `Showing ${String(shown.length)} of ${String(sources.length)} sources.`}
          </p>
        </div>
      </section>

      {/* The register ---------------------------------------------------- */}
      {groups.length === 0 ? (
        <section className="sx-section" aria-labelledby="none-title">
          <div className="sx-wrap">
            <h2 id="none-title" className="sx-h2">
              No registered source matches that.
            </h2>
            <p className="sx-lede mt-6 max-w-[56ch]">
              {filtered
                ? 'The register holds what it holds; narrowing it further will not add to it. Clear the filters to see everything.'
                : 'The register is empty, which should not happen and is worth reporting.'}
            </p>
          </div>
        </section>
      ) : (
        groups.map(([typeKey, group]) => (
          <section key={typeKey} className="sx-section" aria-labelledby={`type-${typeKey}`}>
            <div className="sx-wrap">
              <h2
                id={`type-${typeKey}`}
                className="sx-mono text-[0.6875rem] tracking-[0.14em] text-[var(--sx-faint)] uppercase"
              >
                {group[0]?.sourceTypeLabel ?? typeKey} ({group.length})
              </h2>
              <ul className="mt-6 divide-y divide-[var(--sx-line)] border-t border-[var(--sx-line)]">
                {group.map((source) => {
                  const held = describeAccess(source.accessStatus);
                  return (
                    <li key={source.sourceKey}>
                      <Link
                        href={`/research/sources/${source.sourceKey}`}
                        className="group block py-5 transition-colors hover:bg-[var(--sx-panel)]"
                      >
                        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                          <p className="text-[var(--sx-text)] transition-colors group-hover:text-[var(--sx-cyan-soft)]">
                            {source.title}
                          </p>
                          <span
                            className={`sx-mono text-[0.625rem] tracking-[0.12em] uppercase ${
                              held.isHeld ? 'text-[var(--sx-cyan-soft)]' : 'text-[var(--sx-faint)]'
                            }`}
                          >
                            {held.label}
                          </span>
                        </div>
                        <p className="mt-1.5 text-sm text-[var(--sx-faint)]">
                          <span className="sx-mono">{source.sourceKey}</span>
                          {source.authors[0] === undefined ? '' : ` · ${source.authors[0]}`}
                          {source.year === null ? '' : ` · ${String(source.year)}`}
                          {source.citedByCount === 0
                            ? ''
                            : ` · ${String(source.citedByCount)} published ${source.citedByCount === 1 ? 'statement' : 'statements'}`}
                          {source.isCitable ? '' : ' · not citable'}
                        </p>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          </section>
        ))
      )}
    </article>
  );
}
