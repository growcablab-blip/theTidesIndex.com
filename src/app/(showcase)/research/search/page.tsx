import Link from 'next/link';
import type { Metadata } from 'next';
import { getPublicDb } from '@/server/db/client';
import { withPublicSession } from '@/server/db/session';
import {
  configureFuzzyMatching,
  search,
  type SearchEntityType,
  type SearchResult,
} from '@/server/search/search-service';
import { EXPOSED_COMPOUNDS } from '@/server/public/guide-research';
import {
  describeKind,
  destinationFor,
  PUBLIC_ENTITY_TYPES,
} from '@/domain/showcase/search-destinations';

/**
 * Search, on the public surface.
 *
 * Deterministic and structured. Every result is a record that exists, reached
 * by full-text and trigram matching over published content only. There is no
 * generated answer in front of it and there will not be one: a summary that
 * cannot be traced to a record is the thing this index is built against.
 *
 * Two decisions shape the page.
 *
 * It searches only the kinds of record this surface can serve — compounds,
 * the statements and reported protocols read on a compound's record, and the
 * source register. Quality topics and the learning area are indexed and are
 * not on this surface yet, so asking for them would produce results that open
 * nothing, which is how a reader finds out there are two Tides experiences.
 *
 * And a result whose compound is not published yet still appears, unlinked,
 * saying that the record is held and not published. The alternative is to drop
 * it, which tells a reader searching for a compound this index holds that it
 * holds nothing — a worse answer, and a false one.
 *
 * It lives under /research/search because the reference application still
 * serves its own /search in the older chrome. When that is retired this is the
 * path that stays.
 */
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Search',
  description:
    'Search the compounds, statements, reported protocols and registered sources of The Tides Index. Results are records, not generated answers.',
};

const KIND_FILTERS: readonly { readonly key: SearchEntityType; readonly label: string }[] = [
  { key: 'peptide', label: 'Compounds' },
  { key: 'claim', label: 'Statements' },
  { key: 'protocol', label: 'Reported protocols' },
  { key: 'source', label: 'Sources' },
];

interface SearchParams {
  q?: string;
  kind?: string;
  human?: string;
}

function hrefWith(params: SearchParams, change: Partial<SearchParams>): string {
  const next = { ...params, ...change };
  const query = new URLSearchParams();
  if (next.q !== undefined && next.q !== '') query.set('q', next.q);
  if (next.kind !== undefined && next.kind !== '') query.set('kind', next.kind);
  if (next.human === '1') query.set('human', '1');
  const text = query.toString();
  return text === '' ? '/research/search' : `/research/search?${text}`;
}

function Chip({
  href,
  active,
  children,
}: {
  href: string;
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? 'true' : undefined}
      className={`sx-mono rounded-full border px-4 py-1.5 text-[0.6875rem] tracking-[0.1em] uppercase transition-colors ${
        active
          ? 'border-[var(--sx-cyan-soft)] text-[var(--sx-text)]'
          : 'border-[var(--sx-line-strong)] text-[var(--sx-faint)] hover:text-[var(--sx-soft)]'
      }`}
    >
      {children}
    </Link>
  );
}

function ResultRow({
  result,
  exposed,
}: {
  result: SearchResult;
  exposed: ReadonlySet<string>;
}) {
  const destination = destinationFor(result, exposed);

  const body = (
    <>
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <p
          className={`text-[var(--sx-text)] ${destination.href === null ? '' : 'transition-colors group-hover:text-[var(--sx-cyan-soft)]'}`}
        >
          {result.title}
        </p>
        <span className="sx-mono text-[0.625rem] tracking-[0.12em] text-[var(--sx-faint)] uppercase">
          {describeKind(result.entityType)}
          {result.isHumanEvidence ? ' · human evidence' : ''}
        </span>
      </div>
      {result.subtitle === null ? null : (
        <p className="mt-1.5 max-w-[72ch] text-sm leading-relaxed text-[var(--sx-soft)]">
          {result.subtitle}
        </p>
      )}
      {/* Why this matched, where it was not the name. A reader who searched an
          abbreviation should see the abbreviation, not wonder at the result. */}
      {result.matchedAlias && result.aliasText !== null ? (
        <p className="mt-1.5 text-xs text-[var(--sx-faint)]">
          Matched on another name this record is known by.
        </p>
      ) : null}
      {destination.withheld === null ? null : (
        <p className="mt-2.5 text-xs leading-relaxed text-[var(--sx-faint)]">
          {destination.withheld}
        </p>
      )}
    </>
  );

  return (
    <li>
      {destination.href === null ? (
        <div className="py-5 opacity-80">{body}</div>
      ) : (
        <Link
          href={destination.href}
          className="group block py-5 transition-colors hover:bg-[var(--sx-panel)]"
        >
          {body}
        </Link>
      )}
    </li>
  );
}

export default async function SearchRoute({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const term = (params.q ?? '').trim();
  const kind = KIND_FILTERS.find((k) => k.key === params.kind)?.key;
  const humanOnly = params.human === '1';

  const results =
    term === ''
      ? []
      : await withPublicSession(getPublicDb(), async (tx) => {
          // Trigram matching needs its threshold set on the session, so a
          // near miss is a near miss rather than nothing.
          await configureFuzzyMatching(tx);
          return search(tx, term, {
            entityTypes: kind === undefined ? PUBLIC_ENTITY_TYPES : [kind],
            ...(humanOnly ? { humanEvidenceOnly: true } : {}),
            limit: 60,
          });
        });

  const openable = results.filter(
    (r) => destinationFor(r, EXPOSED_COMPOUNDS).href !== null,
  ).length;

  return (
    <article className="bg-[var(--sx-bg)] pb-24">
      <section className="relative overflow-hidden pt-28 pb-14 sm:pt-32">
        <div className="sx-grid-bg" aria-hidden="true" />
        <div className="sx-wrap relative">
          <p className="sx-kicker">Search</p>
          <h1 className="sx-display mt-5 text-[var(--sx-text)]">
            Every result is a <span className="sx-glow-text">record.</span>
          </h1>
          <p className="sx-lede mt-7 max-w-[58ch]">
            Compounds, the statements and reported protocols read on their records, and the source
            register. Nothing here is generated: a result exists because a record exists, and it
            opens onto that record.
          </p>

          {/* A plain GET form: a search that needs JavaScript to run is a
              search that does not work from a shared link. */}
          <form action="/research/search" method="get" className="mt-10">
            <label className="block">
              <span className="sx-mono text-[0.6875rem] tracking-[0.14em] text-[var(--sx-faint)] uppercase">
                Search the index
              </span>
              <span className="mt-3 flex max-w-[40rem] flex-wrap gap-3">
                <input
                  type="search"
                  name="q"
                  defaultValue={term}
                  placeholder="A compound, a name it is also known by, a source"
                  className="min-w-0 flex-1 rounded-xl border border-[var(--sx-line-strong)] bg-transparent px-4 py-2.5 text-[var(--sx-text)] placeholder:text-[var(--sx-faint)] focus:border-[var(--sx-cyan-soft)] focus:outline-none"
                />
                <button type="submit" className="sx-btn sx-btn-quiet">
                  Search
                </button>
              </span>
            </label>
            {kind === undefined ? null : <input type="hidden" name="kind" value={kind} />}
            {humanOnly ? <input type="hidden" name="human" value="1" /> : null}
          </form>
        </div>
      </section>

      <div className="sx-divider" aria-hidden="true" />

      <section className="sx-section" aria-labelledby="results-title">
        <div className="sx-wrap">
          {term === '' ? (
            <>
              <h2 id="results-title" className="sx-h2">
                What this searches
              </h2>
              <p className="sx-lede mt-6 max-w-[58ch]">
                Compound records and the names each is also known by, every published statement and
                reported protocol, and every registered source. A compound is matched by any of its
                recorded names, so an abbreviation or a research code finds the record a reader
                means.
              </p>
              <p className="mt-6 max-w-[58ch] text-sm leading-relaxed text-[var(--sx-faint)]">
                Records are published one reviewed compound at a time. A result whose record is not
                published yet still appears here, and says so, rather than leaving a reader to
                conclude the index holds nothing on it.
              </p>
            </>
          ) : (
            <>
              <h2 id="results-title" className="sx-h2">
                {results.length === 0
                  ? 'No record matches that.'
                  : `${String(results.length)} ${results.length === 1 ? 'record' : 'records'}`}
              </h2>
              {results.length === 0 ? (
                <p className="sx-lede mt-6 max-w-[58ch]">
                  Spelling is matched loosely, so a near miss would have been found. An empty result
                  means this index holds no record of it, not that nothing has been reported
                  anywhere.
                </p>
              ) : (
                <p className="mt-6 max-w-[58ch] text-sm leading-relaxed text-[var(--sx-faint)]">
                  {openable === results.length
                    ? 'Every result opens onto its record.'
                    : `${String(openable)} of these open onto a record. The rest are held in the index and not published yet.`}
                </p>
              )}

              <div className="mt-8 flex flex-wrap gap-2.5">
                <Chip href={hrefWith(params, { kind: '' })} active={kind === undefined}>
                  Everything
                </Chip>
                {KIND_FILTERS.map((f) => (
                  <Chip
                    key={f.key}
                    href={hrefWith(params, { kind: kind === f.key ? '' : f.key })}
                    active={kind === f.key}
                  >
                    {f.label}
                  </Chip>
                ))}
                <Chip href={hrefWith(params, { human: humanOnly ? '' : '1' })} active={humanOnly}>
                  Human evidence only
                </Chip>
              </div>

              {results.length === 0 ? null : (
                <ul className="mt-10 divide-y divide-[var(--sx-line)] border-t border-[var(--sx-line)]">
                  {results.map((result) => (
                    <ResultRow
                      key={`${result.entityType}-${result.entityId}`}
                      result={result}
                      exposed={EXPOSED_COMPOUNDS}
                    />
                  ))}
                </ul>
              )}
            </>
          )}
        </div>
      </section>
    </article>
  );
}
