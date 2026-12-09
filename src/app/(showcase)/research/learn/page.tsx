import Link from 'next/link';
import type { Metadata } from 'next';
import { listLearningTopics } from '@/server/public/queries';
import { Readout } from '@/components/showcase/research/compound-profile';

/**
 * Where a reader starts.
 *
 * The index assumes a reader who knows what a peptide is, what a receptor
 * does, and why almost all of these compounds are injected. Most arrivals do
 * not, and a compound record read without that is a wall of qualified
 * statements. This is the ten topics that answer it, and it is the same
 * evidence model as every other page: each statement is cited, the syntheses
 * name the statements they rest on, and what the sources do not establish is
 * recorded rather than smoothed over.
 *
 * It is not a glossary and not an explainer written over the records. There is
 * no content here that is not a record.
 */
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Foundations',
  description:
    'What a peptide is, how peptide signalling works, what receptors do, and why route of administration decides so much. Every statement cited.',
};

export default async function LearnIndexRoute() {
  const topics = await listLearningTopics();

  const claims = topics.reduce((n, t) => n + t.claimCount, 0);
  const syntheses = topics.reduce((n, t) => n + t.synthesisCount, 0);
  const gaps = topics.reduce((n, t) => n + t.gapCount, 0);

  return (
    <article className="bg-[var(--sx-bg)] pb-24">
      <section className="relative overflow-hidden pt-28 pb-14 sm:pt-32">
        <div className="sx-grid-bg" aria-hidden="true" />
        <div className="sx-wrap relative">
          <p className="sx-kicker">Foundations</p>
          <h1 className="sx-display mt-5 text-[var(--sx-text)]">
            Start with how <span className="sx-glow-text">any of this works.</span>
          </h1>
          <p className="sx-lede mt-7 max-w-[60ch]">
            A compound record is hard to read without knowing what a peptide is, what a receptor
            does, or why a molecule that works in a dish may do nothing swallowed. These topics
            answer that, under the same rules as the rest of the index: every statement is cited to
            a page, and what the sources do not establish is written down.
          </p>

          {topics.length === 0 ? null : (
            <dl className="mt-12 grid grid-cols-2 gap-x-6 gap-y-9 lg:grid-cols-4">
              <Readout value={String(topics.length)} label="Topics" />
              <Readout value={String(claims)} label="Cited statements" />
              <Readout
                value={String(syntheses)}
                label="Syntheses"
                detail={
                  syntheses === 0
                    ? 'None published yet'
                    : 'Each naming the statements it rests on'
                }
              />
              <Readout value={String(gaps)} label="Open questions recorded" />
            </dl>
          )}
        </div>
      </section>

      <div className="sx-divider" aria-hidden="true" />

      <section className="sx-section" aria-labelledby="topics-title">
        <div className="sx-wrap">
          <h2 id="topics-title" className="sx-h2">
            {topics.length === 0 ? 'Nothing is published here yet.' : 'The topics'}
          </h2>

          {topics.length === 0 ? (
            <p className="sx-lede mt-6 max-w-[58ch]">
              The index holds them. They are published once reviewed, like every other record.
            </p>
          ) : (
            <ul className="mt-12 grid gap-5 md:grid-cols-2">
              {topics.map((topic) => (
                <li key={topic.slug}>
                  <Link
                    href={`/research/learn/${topic.slug}`}
                    className="group flex h-full flex-col rounded-2xl border border-[var(--sx-line)] bg-[var(--sx-panel)] p-7 transition-colors hover:border-[var(--sx-cyan-soft)]"
                  >
                    {topic.publicationChapter === null ? null : (
                      <p className="sx-mono text-[0.625rem] tracking-[0.12em] text-[var(--sx-faint)] uppercase">
                        {topic.publicationChapter}
                      </p>
                    )}
                    <h3 className="mt-2.5 text-xl leading-snug text-[var(--sx-text)] transition-colors group-hover:text-[var(--sx-cyan-soft)]">
                      {topic.title}
                    </h3>
                    {topic.summary === null ? null : (
                      <p className="mt-3 flex-1 text-sm leading-relaxed text-[var(--sx-soft)]">
                        {topic.summary}
                      </p>
                    )}
                    <p className="sx-mono mt-5 text-[0.625rem] tracking-[0.12em] text-[var(--sx-faint)] uppercase">
                      {topic.claimCount} cited
                      {topic.synthesisCount === 0
                        ? ''
                        : ` · ${String(topic.synthesisCount)} ${topic.synthesisCount === 1 ? 'synthesis' : 'syntheses'}`}
                      {topic.gapCount === 0 ? '' : ` · ${String(topic.gapCount)} open`}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          )}

          <p className="mt-12 max-w-[58ch] text-sm leading-relaxed text-[var(--sx-faint)]">
            These topics are about the science, not about any one compound. Nothing here recommends
            anything, and no amount is stated on any of these pages.
          </p>
        </div>
      </section>
    </article>
  );
}
