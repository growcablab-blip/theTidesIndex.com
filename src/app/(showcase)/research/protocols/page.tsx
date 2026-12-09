import Link from 'next/link';
import type { Metadata } from 'next';
import { getPublicDb } from '@/server/db/client';
import { withPublicSession } from '@/server/db/session';
import { getReadingMode } from '@/server/public/reading-mode';
import { readProtocolLibrary, type LibraryProtocol } from '@/server/public/protocol-library';
import { EXPOSED_COMPOUNDS, isExposedCompound } from '@/server/public/guide-research';
import { ReadingDepth, Readout, Sources } from '@/components/showcase/research/compound-profile';

/**
 * Every reported protocol this surface can show, in one place.
 *
 * A compound record answers "what has been reported for this compound". This
 * answers the questions that cross the register: what does one named source
 * report, what has been reported by one route, which regimens rest on a trial
 * rather than a handbook. It is a reading of the same records, not a second
 * set of them.
 *
 * Four rules, three inherited from the reader and one added here.
 *
 * **Simple reading selects no dosing column.** Not selects and declines to
 * render: in simple mode the reader runs only the facet query, which names its
 * columns and names no amount. A reader at that depth learns which compounds
 * have regimens recorded, from which sources, by which routes and on what kind
 * of evidence, and no figure.
 *
 * **Nothing is ranked and nothing is merged.** One row per record, each under
 * the single source that reported it, ordered by compound and source key. No
 * average, no consensus, no "typical" anything.
 *
 * **And the exposure list goes into the query.** A compound the editorial gate
 * has not released is not read here, so it is absent from the records, from
 * every facet and from every total. The figures this page prints are figures
 * about what it can show, which is the only honest kind.
 */
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Reported protocols',
  description:
    'Every source-reported protocol in The Tides Index, by compound, source, route and kind of evidence. Nothing averaged, nothing ranked.',
};

interface Params {
  peptide?: string;
  source?: string;
  route?: string;
  evidence?: string;
}

function hrefWith(params: Params, change: Partial<Params>): string {
  const next = { ...params, ...change };
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(next)) {
    if (value !== undefined && value !== '') query.set(key, value);
  }
  const text = query.toString();
  return text === '' ? '/research/protocols' : `/research/protocols?${text}`;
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

/** One record, under the one source that reported it. */
function ProtocolCard({ protocol }: { protocol: LibraryProtocol }) {
  const amount = protocol.amountReported;
  return (
    <li className="rounded-2xl border border-[var(--sx-line)] bg-[var(--sx-panel)] p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1.5">
        <h3 className="text-base leading-snug text-[var(--sx-text)]">
          {isExposedCompound(protocol.peptideSlug) ? (
            <Link
              href={`/compounds/${protocol.peptideSlug}`}
              className="underline decoration-[var(--sx-line-strong)] underline-offset-4 transition-colors hover:text-[var(--sx-cyan-soft)]"
            >
              {protocol.peptideName}
            </Link>
          ) : (
            protocol.peptideName
          )}
        </h3>
        <span className="sx-mono text-[0.625rem] tracking-[0.12em] text-[var(--sx-faint)] uppercase">
          {protocol.evidenceTypeLabel}
        </span>
      </div>

      <p className="mt-3 text-sm leading-relaxed text-[var(--sx-soft)]">
        {protocol.objectiveContext}
      </p>

      {amount === null ? null : (
        <p className="mt-4 text-[var(--sx-text)]">
          {amount}
          {protocol.frequencyText === null ? '' : `, ${protocol.frequencyText}`}
          {protocol.routeName === null ? '' : `, ${protocol.routeName}`}
        </p>
      )}

      {protocol.durationText === null ? null : (
        <p className="mt-1.5 text-sm text-[var(--sx-soft)]">{protocol.durationText}</p>
      )}

      <Sources citations={protocol.sources} label="Who reports it" />
    </li>
  );
}

export default async function ProtocolExplorerRoute({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  const params = await searchParams;
  const mode = await getReadingMode();
  const simple = mode === 'simple';

  const library = await withPublicSession(getPublicDb(), (tx) =>
    readProtocolLibrary(
      tx,
      mode,
      {
        peptide: params.peptide,
        source: params.source,
        route: params.route,
        evidence: params.evidence,
      },
      { only: EXPOSED_COMPOUNDS },
    ),
  );

  const filtered =
    params.peptide !== undefined ||
    params.source !== undefined ||
    params.route !== undefined ||
    params.evidence !== undefined;

  return (
    <article className="bg-[var(--sx-bg)] pb-24">
      <section className="relative overflow-hidden pt-28 pb-14 sm:pt-32">
        <div className="sx-grid-bg" aria-hidden="true" />
        <div className="sx-wrap relative">
          <p className="sx-kicker">Reported protocols</p>
          <h1 className="sx-display mt-5 text-[var(--sx-text)]">
            What sources <span className="sx-glow-text">actually report.</span>
          </h1>
          <p className="sx-lede mt-7 max-w-[60ch]">
            Every protocol in the published index, each under the single source that reported it.
            Nothing is averaged into a Tides dose, nothing is ranked, and where two sources disagree
            both appear.
          </p>

          <div className="mt-10">
            <ReadingDepth mode={mode} path="/research/protocols" />
          </div>

          <dl className="mt-12 grid grid-cols-2 gap-x-6 gap-y-9 lg:grid-cols-4">
            <Readout value={String(library.totalCount)} label="Reported protocols" />
            <Readout value={String(library.compounds.length)} label="Compounds with one recorded" />
            <Readout
              value={String(library.facets.sources.length)}
              label="Sources reporting them"
            />
            <Readout
              value={String(library.reviewedCount)}
              label="Approved by a named reviewer"
              detail={
                library.reviewedCount === 0
                  ? 'Source-linked, not yet reviewed'
                  : `of ${String(library.totalCount)}`
              }
            />
          </dl>
        </div>
      </section>

      <div className="sx-divider" aria-hidden="true" />

      {library.totalCount === 0 ? (
        <section className="sx-section" aria-labelledby="none-title">
          <div className="sx-wrap">
            <h2 id="none-title" className="sx-h2">
              No reported protocol is published yet.
            </h2>
            <p className="sx-lede mt-6 max-w-[58ch]">
              The index holds them. Records are published one reviewed compound at a time, and this
              page shows only what is published, so its figures describe what it can show rather
              than what is held.
            </p>
            <Link href="/research/search" className="sx-btn sx-btn-quiet mt-8">
              Search the index{' '}
              <span className="sx-arrow" aria-hidden="true">
                &rarr;
              </span>
            </Link>
          </div>
        </section>
      ) : (
        <>
          {/* Narrowing ------------------------------------------------- */}
          <section className="sx-section pb-0" aria-labelledby="narrow-title">
            <div className="sx-wrap">
              <h2 id="narrow-title" className="sx-h2">
                Narrow it
              </h2>
              <p className="mt-6 max-w-[58ch] text-sm leading-relaxed text-[var(--sx-faint)]">
                Each count is the number of records that match, read from the records themselves.
              </p>

              {(
                [
                  ['peptide', 'Compound', library.facets.peptides],
                  ['source', 'Source', library.facets.sources],
                  ['route', 'Route', library.facets.routes],
                  ['evidence', 'Kind of evidence', library.facets.evidence],
                ] as const
              ).map(([key, label, options]) =>
                options.length === 0 ? null : (
                  <div key={key} className="mt-7">
                    <p className="sx-mono text-[0.6875rem] tracking-[0.14em] text-[var(--sx-faint)] uppercase">
                      {label}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2.5">
                      <Chip href={hrefWith(params, { [key]: '' })} active={params[key] === undefined}>
                        Any
                      </Chip>
                      {options.map((option) => (
                        <Chip
                          key={option.value}
                          href={hrefWith(params, {
                            [key]: params[key] === option.value ? '' : option.value,
                          })}
                          active={params[key] === option.value}
                        >
                          {option.label} ({option.count})
                        </Chip>
                      ))}
                    </div>
                  </div>
                ),
              )}

              <p className="mt-8 text-sm text-[var(--sx-faint)]" role="status">
                {filtered
                  ? `${String(library.filteredCount)} of ${String(library.totalCount)} records match.`
                  : `Showing all ${String(library.totalCount)} records.`}
              </p>
            </div>
          </section>

          {/* The records ----------------------------------------------- */}
          <section className="sx-section" aria-labelledby="records-title">
            <div className="sx-wrap">
              {simple ? (
                <>
                  <h2 id="records-title" className="sx-h2">
                    What is recorded, <span className="sx-glow-text">by compound.</span>
                  </h2>
                  <p className="sx-lede mt-6 max-w-[58ch]">
                    At this depth the amounts are not served. What a reader gets is which compounds
                    have protocols recorded, how many sources report them, and by which routes.
                    Switch to practitioner depth for the schedules themselves.
                  </p>
                  <ul className="mt-12 grid gap-5 md:grid-cols-2">
                    {library.compounds.map((compound) => (
                      <li
                        key={compound.slug}
                        className="rounded-2xl border border-[var(--sx-line)] bg-[var(--sx-panel)] p-6"
                      >
                        <h3 className="text-lg leading-snug text-[var(--sx-text)]">
                          {isExposedCompound(compound.slug) ? (
                            <Link
                              href={`/compounds/${compound.slug}`}
                              className="underline decoration-[var(--sx-line-strong)] underline-offset-4 transition-colors hover:text-[var(--sx-cyan-soft)]"
                            >
                              {compound.name}
                            </Link>
                          ) : (
                            compound.name
                          )}
                        </h3>
                        <p className="mt-2.5 text-sm leading-relaxed text-[var(--sx-soft)]">
                          {compound.protocolCount}{' '}
                          {compound.protocolCount === 1 ? 'protocol' : 'protocols'} recorded, from{' '}
                          {compound.sourceCount}{' '}
                          {compound.sourceCount === 1 ? 'source' : 'sources'}.
                        </p>
                        {compound.routes.length === 0 ? null : (
                          <p className="mt-2 text-sm text-[var(--sx-faint)]">
                            {compound.routes.join(', ')}
                          </p>
                        )}
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                <>
                  <h2 id="records-title" className="sx-h2">
                    {library.filteredCount === 0
                      ? 'Nothing matches that combination.'
                      : 'Each record, under its own source.'}
                  </h2>
                  {library.filteredCount === 0 ? (
                    <p className="sx-lede mt-6 max-w-[58ch]">
                      An empty result means no record in this index matches, not that nothing has
                      been reported anywhere.
                    </p>
                  ) : (
                    <ul className="mt-12 grid gap-5 lg:grid-cols-2">
                      {library.protocols.map((protocol) => (
                        <ProtocolCard key={protocol.id} protocol={protocol} />
                      ))}
                    </ul>
                  )}
                </>
              )}

              <p className="mt-12 max-w-[58ch] text-sm leading-relaxed text-[var(--sx-faint)]">
                A reported protocol is what an identifiable source reports, recorded as it reports
                it. It is not a recommendation, not a consensus, and not this index&rsquo;s view.
                Where sources disagree, the disagreement is on the compound&rsquo;s own record.
              </p>
            </div>
          </section>
        </>
      )}
    </article>
  );
}
