import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getQualityTopicPage, listQualityRegister } from '@/server/public/queries';
import { getReadingMode } from '@/server/public/reading-mode';
import {
  ClaimBlock,
  FOUNDATION_LANE_LABEL,
  Readout,
  ReadingDepth,
  Sources,
} from '@/components/showcase/research/compound-profile';

/**
 * One quality topic, read.
 *
 * The two headings that matter here are **what it establishes** and **what it
 * does not**, and they are given equal weight on the page because that is the
 * whole claim of the area: a test that proves identity proves nothing about
 * sterility, and a reader holding a certificate of analysis has no way to know
 * that from the certificate.
 *
 * A topic with no statements still renders. Five of the twenty-one hold none,
 * each because no source for it is held, and each records what is missing and
 * what would close it. Rendering that is not a courtesy to the reader; it is
 * the difference between an index that knows what it does not hold and a site
 * with gaps in it.
 */
export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const topic = await getQualityTopicPage(slug);
  if (topic === null) return { title: 'Not in the index' };
  return {
    title: topic.name,
    ...(topic.shortDescription === null ? {} : { description: topic.shortDescription }),
  };
}

export default async function QualityTopicRoute({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [topic, mode, register] = await Promise.all([
    getQualityTopicPage(slug),
    getReadingMode(),
    listQualityRegister(),
  ]);
  if (topic === null) notFound();

  const simple = mode === 'simple';
  const cited = topic.claims.reduce((n, claim) => n + claim.evidence.length, 0);
  const summary = simple ? topic.simpleSummary : topic.practitionerSummary;

  /*
   * The register's own ordering, so "next" follows the sequence-to-vial story
   * rather than the alphabet, and only topics a reader can actually open.
   */
  const others = register
    .filter((entry) => entry.slug !== slug && entry.claimCount > 0)
    .slice(0, 4);

  return (
    <article className="bg-[var(--sx-bg)] pb-24">
      <section className="relative overflow-hidden pt-28 pb-14 sm:pt-32">
        <div className="sx-grid-bg" aria-hidden="true" />
        <div className="sx-wrap relative">
          <p className="sx-kicker">
            <Link
              href="/research/quality"
              className="transition-colors hover:text-[var(--sx-soft)]"
            >
              Quality and testing
            </Link>
          </p>
          <h1 className="sx-display mt-5 max-w-[24ch] text-[var(--sx-text)]">{topic.name}</h1>
          {summary === null ? (
            topic.shortDescription === null ? null : (
              <p className="sx-lede mt-7 max-w-[60ch]">{topic.shortDescription}</p>
            )
          ) : (
            <p className="sx-lede mt-7 max-w-[60ch]">{summary}</p>
          )}

          <div className="mt-10">
            <ReadingDepth mode={mode} path={`/research/quality/${slug}`} />
          </div>

          <dl className="mt-12 grid grid-cols-2 gap-x-6 gap-y-9 lg:grid-cols-4">
            <Readout value={String(topic.claims.length)} label="Cited statements" />
            <Readout value={String(cited)} label="Citations behind them" />
            <Readout value={String(topic.gaps.length)} label="Open questions" />
            <Readout
              value={String(topic.relationships.length)}
              label="Links to other topics"
              detail={
                topic.relationships.length === 0
                  ? 'None recorded'
                  : 'Each saying what the relationship is'
              }
            />
          </dl>
        </div>
      </section>

      {/* What it establishes, and what it does not ------------------- */}
      {topic.whatItProves === null && topic.whatItDoesNotProve === null ? null : (
        <>
          <div className="sx-divider" aria-hidden="true" />
          <section className="sx-section" aria-labelledby="bounds-title">
            <div className="sx-wrap">
              <h2 id="bounds-title" className="sx-h2">
                What this <span className="sx-glow-text">does and does not settle.</span>
              </h2>
              <div className="mt-12 grid gap-6 lg:grid-cols-2">
                {topic.whatItProves === null ? null : (
                  <div className="rounded-2xl border border-[var(--sx-line)] bg-[var(--sx-panel)] p-7">
                    <p className="sx-mono text-[0.625rem] tracking-[0.12em] text-[var(--sx-cyan-soft)] uppercase">
                      What it establishes
                    </p>
                    <p className="mt-4 leading-relaxed text-[var(--sx-text)]">
                      {topic.whatItProves}
                    </p>
                  </div>
                )}
                {topic.whatItDoesNotProve === null ? null : (
                  <div className="rounded-2xl border border-[var(--sx-line)] bg-[var(--sx-panel)] p-7">
                    <p className="sx-mono text-[0.625rem] tracking-[0.12em] text-[var(--sx-faint)] uppercase">
                      What it does not
                    </p>
                    <p className="mt-4 leading-relaxed text-[var(--sx-text)]">
                      {topic.whatItDoesNotProve}
                    </p>
                  </div>
                )}
              </div>
              {topic.commonMisinterpretations === null ? null : (
                <div className="mt-6 max-w-[72ch] border-l-2 border-[var(--sx-line-strong)] pl-5">
                  <p className="sx-mono text-[0.625rem] tracking-[0.12em] text-[var(--sx-faint)] uppercase">
                    How it is commonly misread
                  </p>
                  <p className="mt-2.5 text-sm leading-relaxed text-[var(--sx-soft)]">
                    {topic.commonMisinterpretations}
                  </p>
                </div>
              )}
            </div>
          </section>
        </>
      )}

      {/* Nothing held, and why -------------------------------------- */}
      {topic.notYetRecorded === null ? null : (
        <>
          <div className="sx-divider" aria-hidden="true" />
          <section className="sx-section" aria-labelledby="absent-title">
            <div className="sx-wrap">
              <h2 id="absent-title" className="sx-h2">
                This index holds <span className="sx-glow-text">nothing on this yet.</span>
              </h2>
              <p className="mt-6 max-w-[62ch] text-sm leading-relaxed text-[var(--sx-faint)]">
                Recorded rather than left blank. A topic in this state is one nobody can read here,
                and saying which document would close it is more use than general wording about
                testing.
              </p>
              <div className="mt-10 max-w-[72ch] rounded-2xl border border-[var(--sx-line)] bg-[var(--sx-panel)] p-7">
                <p className="leading-relaxed text-[var(--sx-text)]">
                  {topic.notYetRecorded.statement}
                </p>
                <div className="mt-6 border-t border-[var(--sx-line)] pt-5">
                  <p className="sx-mono text-[0.625rem] tracking-[0.12em] text-[var(--sx-faint)] uppercase">
                    What would close it
                  </p>
                  <p className="mt-2.5 text-sm leading-relaxed text-[var(--sx-soft)]">
                    {topic.notYetRecorded.whatWouldResolveIt}
                  </p>
                </div>
              </div>
            </div>
          </section>
        </>
      )}

      {/* What the sources say --------------------------------------- */}
      {topic.claims.length === 0 ? null : (
        <>
          <div className="sx-divider" aria-hidden="true" />
          <section className="sx-section" aria-labelledby="statements-title">
            <div className="sx-wrap">
              <h2 id="statements-title" className="sx-h2">
                What the sources <span className="sx-glow-text">say.</span>
              </h2>
              <p className="mt-6 max-w-[58ch] text-sm leading-relaxed text-[var(--sx-faint)]">
                Each is a statement a source makes, at a page a reader can check. The analytical
                literature here is reference work and guidance rather than trials, and the lane on
                each statement says which.
              </p>
              <ul className="mt-12 space-y-12">
                {topic.claims.map((claim) => (
                  <li key={claim.id}>
                    <ClaimBlock claim={claim} simple={simple} laneLabels={FOUNDATION_LANE_LABEL} />
                    <Sources citations={claim.evidence.map((e) => e.citation)} />
                  </li>
                ))}
              </ul>
            </div>
          </section>
        </>
      )}

      {/* What is not settled ---------------------------------------- */}
      {topic.gaps.length === 0 ? null : (
        <>
          <div className="sx-divider" aria-hidden="true" />
          <section className="sx-section" aria-labelledby="gaps-title">
            <div className="sx-wrap">
              <h2 id="gaps-title" className="sx-h2">
                What is <span className="sx-glow-text">not settled.</span>
              </h2>
              <p className="mt-6 max-w-[58ch] text-sm leading-relaxed text-[var(--sx-faint)]">
                An open question here means the sources this index holds do not establish it, which
                is not the same as a source establishing that it is false.
              </p>
              <ul className="mt-12 space-y-8">
                {topic.gaps.map((gap) => (
                  <li
                    key={gap.id}
                    className="max-w-[68ch] border-l-2 border-[var(--sx-line-strong)] pl-5"
                  >
                    <p className="leading-relaxed text-[var(--sx-text)]">{gap.statement}</p>
                    <p className="mt-2.5 text-sm leading-relaxed text-[var(--sx-soft)]">
                      {gap.whyNotSupported}
                    </p>
                    {gap.whatWouldResolveIt === null ? null : (
                      <p className="mt-2.5 text-sm leading-relaxed text-[var(--sx-faint)]">
                        What would settle it: {gap.whatWouldResolveIt}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          </section>
        </>
      )}

      {/* How it relates to other topics ----------------------------- */}
      {topic.relationships.length === 0 ? null : (
        <>
          <div className="sx-divider" aria-hidden="true" />
          <section className="sx-section" aria-labelledby="related-title">
            <div className="sx-wrap">
              <h2 id="related-title" className="sx-h2">
                How it <span className="sx-glow-text">relates.</span>
              </h2>
              <p className="mt-6 max-w-[58ch] text-sm leading-relaxed text-[var(--sx-faint)]">
                Not a list of everything else in the register. Each edge says what kind of
                relationship it is and what it rests on.
              </p>
              <ul className="mt-12 space-y-6">
                {topic.relationships.map((relationship) => (
                  <li
                    key={relationship.id}
                    className="max-w-[72ch] rounded-2xl border border-[var(--sx-line)] px-6 py-5"
                  >
                    <p className="sx-mono text-[0.625rem] tracking-[0.12em] text-[var(--sx-faint)] uppercase">
                      {relationship.relationshipType.replace(/_/g, ' ')}
                    </p>
                    <p className="mt-2.5 text-[var(--sx-text)]">
                      {relationship.toIsPublished ? (
                        <Link
                          href={`/research/quality/${relationship.toSlug}`}
                          className="transition-colors hover:text-[var(--sx-cyan-soft)]"
                        >
                          {relationship.toName}
                        </Link>
                      ) : (
                        relationship.toName
                      )}
                    </p>
                    <p className="mt-2.5 text-sm leading-relaxed text-[var(--sx-soft)]">
                      {relationship.rationale}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        </>
      )}

      {others.length === 0 ? null : (
        <>
          <div className="sx-divider" aria-hidden="true" />
          <section className="sx-section" aria-labelledby="next-title">
            <div className="sx-wrap">
              <h2 id="next-title" className="sx-h2">
                Next
              </h2>
              <ul className="mt-8 grid gap-4 md:grid-cols-2">
                {others.map((entry) => (
                  <li key={entry.slug}>
                    <Link
                      href={`/research/quality/${entry.slug}`}
                      className="group block rounded-2xl border border-[var(--sx-line)] px-6 py-5 transition-colors hover:border-[var(--sx-cyan-soft)]"
                    >
                      <p className="text-[var(--sx-text)] transition-colors group-hover:text-[var(--sx-cyan-soft)]">
                        {entry.name}
                      </p>
                      <p className="sx-mono mt-1.5 text-[0.625rem] tracking-[0.12em] text-[var(--sx-faint)] uppercase">
                        {entry.claimCount} cited statements
                      </p>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        </>
      )}
    </article>
  );
}
