import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getLearningTopic, listLearningTopics } from '@/server/public/queries';
import { getReadingMode } from '@/server/public/reading-mode';
import {
  ClaimBlock,
  FOUNDATION_LANE_LABEL,
  Readout,
  ReadingDepth,
  Sources,
} from '@/components/showcase/research/compound-profile';

/**
 * One foundation topic, read.
 *
 * Three editorial states, kept visibly apart, which is the whole reason this
 * area is not an explainer:
 *
 *   **Cited statements** are what sources say, each at a page.
 *   **Syntheses** are this index's own reading, named as such, and each one
 *   lists the statements it rests on and says what it does not conclude.
 *   **Open questions** are what the sources do not establish.
 *
 * A reader who cannot tell those apart has no way to judge any of it, so the
 * synthesis section states its own status in the heading rather than in a note
 * underneath, and its reasoning and its limits are not foldable away.
 */
export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const topic = await getLearningTopic(slug);
  if (topic === null) return { title: 'Not in the index' };
  return {
    title: topic.title,
    ...(topic.summary === null ? {} : { description: topic.summary }),
  };
}

export default async function LearnTopicRoute({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [topic, mode, all] = await Promise.all([
    getLearningTopic(slug),
    getReadingMode(),
    listLearningTopics(),
  ]);
  if (topic === null) notFound();

  const simple = mode === 'simple';
  const others = all.filter((t) => t.slug !== slug).slice(0, 4);
  const cited = topic.claims.reduce((n, c) => n + c.evidence.length, 0);

  return (
    <article className="bg-[var(--sx-bg)] pb-24">
      <section className="relative overflow-hidden pt-28 pb-14 sm:pt-32">
        <div className="sx-grid-bg" aria-hidden="true" />
        <div className="sx-wrap relative">
          <p className="sx-kicker">
            <Link href="/research/learn" className="transition-colors hover:text-[var(--sx-soft)]">
              Foundations
            </Link>
            {topic.publicationChapter === null ? null : ` · ${topic.publicationChapter}`}
          </p>
          <h1 className="sx-display mt-5 max-w-[24ch] text-[var(--sx-text)]">{topic.title}</h1>
          {topic.summary === null ? null : (
            <p className="sx-lede mt-7 max-w-[60ch]">{topic.summary}</p>
          )}

          <div className="mt-10">
            <ReadingDepth mode={mode} path={`/research/learn/${slug}`} />
          </div>

          <dl className="mt-12 grid grid-cols-2 gap-x-6 gap-y-9 lg:grid-cols-4">
            <Readout value={String(topic.claims.length)} label="Cited statements" />
            <Readout value={String(cited)} label="Citations behind them" />
            <Readout
              value={String(topic.syntheses.length)}
              label="Syntheses"
              detail={
                topic.syntheses.length === 0
                  ? 'None published on this topic'
                  : 'This index’s own reading'
              }
            />
            <Readout value={String(topic.gaps.length)} label="Open questions" />
          </dl>
        </div>
      </section>

      <div className="sx-divider" aria-hidden="true" />

      {/* What the sources say ---------------------------------------- */}
      {topic.claims.length === 0 ? null : (
        <section className="sx-section" aria-labelledby="statements-title">
          <div className="sx-wrap">
            <h2 id="statements-title" className="sx-h2">
              What the sources <span className="sx-glow-text">say.</span>
            </h2>
            <p className="mt-6 max-w-[58ch] text-sm leading-relaxed text-[var(--sx-faint)]">
              Each of these is a statement a source makes, at a page a reader can check. None of it
              is this index&rsquo;s own reading; that is the next section, and it says so.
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
      )}

      {/* This index's own reading ------------------------------------ */}
      {topic.syntheses.length === 0 ? null : (
        <>
          <div className="sx-divider" aria-hidden="true" />
          <section className="sx-section" aria-labelledby="synthesis-title">
            <div className="sx-wrap">
              <h2 id="synthesis-title" className="sx-h2">
                What The Tides Index <span className="sx-glow-text">concludes from them.</span>
              </h2>
              <p className="mt-6 max-w-[58ch] text-sm leading-relaxed text-[var(--sx-faint)]">
                These are not source statements. Each is this index&rsquo;s reading of the
                statements above, listing which ones it rests on and what it does not conclude.
              </p>
              <ul className="mt-12 space-y-10">
                {topic.syntheses.map((synthesis) => (
                  <li
                    key={synthesis.id}
                    className="rounded-2xl border border-[var(--sx-line)] bg-[var(--sx-panel)] p-7"
                  >
                    <p className="text-lg leading-relaxed text-[var(--sx-text)]">
                      {simple ? synthesis.plainLanguageText : synthesis.statement}
                    </p>
                    <div className="mt-6 border-t border-[var(--sx-line)] pt-5">
                      <p className="sx-mono text-[0.625rem] tracking-[0.12em] text-[var(--sx-faint)] uppercase">
                        How it follows
                      </p>
                      <p className="mt-2.5 text-sm leading-relaxed text-[var(--sx-soft)]">
                        {synthesis.reasoning}
                      </p>
                    </div>
                    <div className="mt-5">
                      <p className="sx-mono text-[0.625rem] tracking-[0.12em] text-[var(--sx-faint)] uppercase">
                        What it does not conclude
                      </p>
                      <p className="mt-2.5 text-sm leading-relaxed text-[var(--sx-soft)]">
                        {synthesis.doesNotConclude}
                      </p>
                    </div>
                    {synthesis.claimKeys.length === 0 ? null : (
                      <p className="sx-mono mt-5 text-[0.625rem] tracking-[0.12em] text-[var(--sx-faint)] uppercase">
                        Rests on {synthesis.claimKeys.length} statements above
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          </section>
        </>
      )}

      {/* What is not established ------------------------------------- */}
      {topic.gaps.length === 0 ? null : (
        <>
          <div className="sx-divider" aria-hidden="true" />
          <section className="sx-section" aria-labelledby="gaps-title">
            <div className="sx-wrap">
              <h2 id="gaps-title" className="sx-h2">
                What is <span className="sx-glow-text">not settled.</span>
              </h2>
              <p className="mt-6 max-w-[58ch] text-sm leading-relaxed text-[var(--sx-faint)]">
                Recorded because it is part of the topic. An open question here means the sources
                this index holds do not establish it, which is not the same as a source
                establishing that it is false.
              </p>
              <ul className="mt-12 space-y-8">
                {topic.gaps.map((gap) => (
                  <li key={gap.id} className="max-w-[68ch] border-l-2 border-[var(--sx-line-strong)] pl-5">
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

      {others.length === 0 ? null : (
        <>
          <div className="sx-divider" aria-hidden="true" />
          <section className="sx-section" aria-labelledby="next-title">
            <div className="sx-wrap">
              <h2 id="next-title" className="sx-h2">
                Next
              </h2>
              <ul className="mt-8 grid gap-4 md:grid-cols-2">
                {others.map((t) => (
                  <li key={t.slug}>
                    <Link
                      href={`/research/learn/${t.slug}`}
                      className="group block rounded-2xl border border-[var(--sx-line)] px-6 py-5 transition-colors hover:border-[var(--sx-cyan-soft)]"
                    >
                      <p className="text-[var(--sx-text)] transition-colors group-hover:text-[var(--sx-cyan-soft)]">
                        {t.title}
                      </p>
                      <p className="sx-mono mt-1.5 text-[0.625rem] tracking-[0.12em] text-[var(--sx-faint)] uppercase">
                        {t.claimCount} cited statements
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
