import Link from 'next/link';
import type { Metadata } from 'next';
import { getResearchQuestions, listRegisteredTrials } from '@/server/public/queries';
import { isExposedCompound } from '@/server/public/guide-research';
import { Readout } from '@/components/showcase/research/compound-profile';

/**
 * The research pulse: where the research has got to, and what it has not
 * answered.
 *
 * Not news, and not a feed. Two things this index knows that nothing else
 * assembled here shows:
 *
 *   **What is registered.** Every clinical trial in the index with its phase,
 *   its registered population and whether anything has been reported. A
 *   completed trial with no results is the most informative row on the page.
 *
 *   **What is not established.** Every recorded gap that carries a research
 *   question, grouped by the kind of work that would answer it. These are not
 *   a wish list: each one was written against a specific absence in a specific
 *   record, and each says what would close it.
 *
 * Two rules.
 *
 * **No amount appears here, in either reading depth.** The cross-compound
 * trial reading carries no dose-arm text at all, so there is nothing for a
 * depth switch to withhold. A schedule belongs on a compound's record, where a
 * reader has the context to weigh it.
 *
 * **When a record was read is kept apart from when anything happened.** A
 * registry record is a sponsor's submission as of a date this index states.
 * Several of these were read months ago and say so, and one posted its results
 * on the day it was read.
 */
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Research pulse',
  description:
    'Every clinical trial registered for the compounds in The Tides Index, where each has got to, and the open questions this index has recorded against its own records.',
};

/** Statuses that mean the trial is over, whatever has or has not been reported. */
const FINISHED = new Set(['completed', 'terminated', 'withdrawn', 'suspended']);

const OPPORTUNITY_LABEL: Readonly<Record<string, string>> = {
  identity_clarification: 'What the compound actually is',
  human_evidence: 'Whether it works in people',
  human_safety: 'Whether it is safe in people',
  human_pharmacokinetics: 'What the body does to it',
  route_comparison: 'Whether the route matters',
  formulation_comparison: 'Whether the preparation matters',
  dose_response: 'How much, and whether more does more',
  independent_replication: 'Whether anyone else finds the same',
  long_term_outcomes: 'What happens over years',
  mechanism_confirmation: 'Whether the mechanism is what is claimed',
  protocol_validation: 'Whether a reported protocol holds up',
  product_characterisation: 'What is in what people actually buy',
  regulatory_position: 'What its legal position is',
};

function year(date: string | null): string {
  return date === null ? 'not registered' : date.slice(0, 4);
}

export default async function PulseRoute() {
  const [trials, questions] = await Promise.all([
    listRegisteredTrials(),
    getResearchQuestions(),
  ]);

  const finished = trials.filter((t) => FINISHED.has(t.registryStatus));
  const silent = finished.filter((t) => t.resultsPostedDate === null);
  const open = questions.filter((q) => q.resolutionState === 'open');

  const byOpportunity = new Map<string, typeof questions>();
  for (const q of open) {
    const list = byOpportunity.get(q.opportunityType) ?? [];
    list.push(q);
    byOpportunity.set(q.opportunityType, list);
  }
  const groups = [...byOpportunity.entries()].sort((a, b) => b[1].length - a[1].length);

  return (
    <article className="bg-[var(--sx-bg)] pb-24">
      <section className="relative overflow-hidden pt-28 pb-14 sm:pt-32">
        <div className="sx-grid-bg" aria-hidden="true" />
        <div className="sx-wrap relative">
          <p className="sx-kicker">Research pulse</p>
          <h1 className="sx-display mt-5 text-[var(--sx-text)]">
            Where the research has <span className="sx-glow-text">actually got to.</span>
          </h1>
          <p className="sx-lede mt-7 max-w-[60ch]">
            Every trial registered for a compound in this index, and every question this index has
            recorded as unanswered. No amount appears on this page at either reading depth.
          </p>

          <dl className="mt-12 grid grid-cols-2 gap-x-6 gap-y-9 lg:grid-cols-4">
            <Readout value={String(trials.length)} label="Registered trials" />
            <Readout value={String(finished.length)} label="Finished" detail="Whatever was reported" />
            <Readout
              value={String(silent.length)}
              label="Finished, no registry results"
              detail={silent.length === 0 ? 'None' : 'Whatever was published elsewhere'}
            />
            <Readout value={String(open.length)} label="Open questions recorded" />
          </dl>
        </div>
      </section>

      <div className="sx-divider" aria-hidden="true" />

      {/* Registered trials ------------------------------------------- */}
      <section className="sx-section" aria-labelledby="trials-title">
        <div className="sx-wrap">
          <h2 id="trials-title" className="sx-h2">
            {trials.length === 0 ? 'No trial is registered here yet.' : 'What is registered'}
          </h2>

          {trials.length === 0 ? (
            <p className="sx-lede mt-6 max-w-[58ch]">
              Trial records are built from registry snapshots as each compound&rsquo;s record is
              worked on.
            </p>
          ) : (
            <>
              <p className="mt-6 max-w-[62ch] text-sm leading-relaxed text-[var(--sx-faint)]">
                A registry record is the sponsor&rsquo;s own submission, not peer-reviewed and not a
                regulator&rsquo;s decision. Each row says when this index last read it, which is not
                when anything happened.
                {silent.length === 0
                  ? ''
                  : ` ${String(silent.length)} of these finished without posting results to the registry.`}
              </p>

              <ul className="mt-12 divide-y divide-[var(--sx-line)] border-t border-[var(--sx-line)]">
                {trials.map((trial) => {
                  const over = FINISHED.has(trial.registryStatus);
                  const nothing = over && trial.resultsPostedDate === null;
                  return (
                    <li key={trial.trialKey} className="py-6">
                      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1.5">
                        <h3 className="text-lg leading-snug text-[var(--sx-text)]">
                          {trial.acronym === null ? trial.registryId : trial.acronym}
                          <span className="text-[var(--sx-faint)]">
                            {' · '}
                            {isExposedCompound(trial.peptideSlug) ? (
                              <Link
                                href={`/compounds/${trial.peptideSlug}`}
                                className="underline decoration-[var(--sx-line-strong)] underline-offset-4 transition-colors hover:text-[var(--sx-cyan-soft)]"
                              >
                                {trial.peptideName}
                              </Link>
                            ) : (
                              trial.peptideName
                            )}
                          </span>
                        </h3>
                        <span className="sx-mono text-[0.625rem] tracking-[0.12em] text-[var(--sx-faint)] uppercase">
                          {trial.phase} · {trial.registryStatus}
                        </span>
                      </div>

                      <p className="mt-2.5 max-w-[76ch] text-sm leading-relaxed text-[var(--sx-soft)]">
                        {trial.population}
                      </p>

                      <p className="sx-mono mt-3 text-[0.625rem] tracking-[0.1em] text-[var(--sx-faint)] uppercase">
                        {[
                          trial.enrolmentText,
                          trial.siteCount === null
                            ? null
                            : `${String(trial.siteCount)} ${trial.siteCount === 1 ? 'site' : 'sites'}`,
                          `started ${year(trial.startDate)}`,
                        ]
                          .filter((f): f is string => f !== null)
                          .join(' · ')}
                      </p>

                      {/* Sentence case, and on its own line: a registered
                          comparator can be a full clause, and the meta line
                          above would set it in small capitals. */}
                      {trial.comparator === null ? null : (
                        <p className="mt-2 text-sm leading-relaxed text-[var(--sx-soft)]">
                          Compared against {trial.comparator}
                        </p>
                      )}

                      <p className="mt-2.5 text-xs leading-relaxed text-[var(--sx-faint)]">
                        {/*
                          * Strictly what the registry says, plus what this
                          * index holds, counted. "No results posted" is a fact
                          * about the registry and says nothing about whether a
                          * journal published it.
                          */}
                        {nothing
                          ? 'Finished, and no results are posted to the registry.'
                          : trial.resultsPostedDate === null
                            ? 'Running. No results are posted.'
                            : `The sponsor first posted structured results on ${trial.resultsPostedDate}. Not peer-reviewed.`}
                        {trial.heldPublications === 0
                          ? ' No publication of it is held here.'
                          : ` ${String(trial.heldPublications)} ${trial.heldPublications === 1 ? 'publication' : 'publications'} of it held here.`}
                        {` Registry read ${trial.registryCheckedAt}. Sponsor: ${trial.sponsor}.`}
                      </p>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </div>
      </section>

      {/* Open questions ---------------------------------------------- */}
      {groups.length === 0 ? null : (
        <>
          <div className="sx-divider" aria-hidden="true" />
          <section className="sx-section" aria-labelledby="questions-title">
            <div className="sx-wrap">
              <h2 id="questions-title" className="sx-h2">
                What is <span className="sx-glow-text">not established.</span>
              </h2>
              <p className="mt-6 max-w-[62ch] text-sm leading-relaxed text-[var(--sx-faint)]">
                Each of these was written against a specific absence in a specific record, and each
                says what would close it. They describe work that would be useful to do, never
                anything for a reader to try.
              </p>

              <div className="mt-12 space-y-14">
                {groups.map(([type, entries]) => (
                  <section key={type} aria-labelledby={`group-${type}`}>
                    <h3
                      id={`group-${type}`}
                      className="text-xl leading-snug text-[var(--sx-text)]"
                    >
                      {OPPORTUNITY_LABEL[type] ?? type.replace(/_/g, ' ')}
                      <span className="sx-mono ml-3 text-[0.625rem] tracking-[0.12em] text-[var(--sx-faint)] uppercase">
                        {entries.length}
                      </span>
                    </h3>
                    <ul className="mt-5 space-y-5">
                      {entries.map((q) => (
                        <li
                          key={q.gapKey}
                          className="max-w-[72ch] border-l-2 border-[var(--sx-line-strong)] pl-5"
                        >
                          <p className="leading-relaxed text-[var(--sx-text)]">{q.question}</p>
                          <p className="sx-mono mt-2 text-[0.625rem] tracking-[0.1em] text-[var(--sx-faint)] uppercase">
                            {q.subjectKind === 'compound' &&
                            isExposedCompound(q.subjectSlug) ? (
                              <Link
                                href={`/compounds/${q.subjectSlug}`}
                                className="underline decoration-[var(--sx-line-strong)] underline-offset-4 transition-colors hover:text-[var(--sx-cyan-soft)]"
                              >
                                {q.subjectName}
                              </Link>
                            ) : (
                              q.subjectName
                            )}
                          </p>
                          {q.whatWouldResolveIt === null ? null : (
                            <p className="mt-2 text-sm leading-relaxed text-[var(--sx-soft)]">
                              What would close it: {q.whatWouldResolveIt}
                            </p>
                          )}
                        </li>
                      ))}
                    </ul>
                  </section>
                ))}
              </div>

              <p className="mt-14 max-w-[58ch] text-sm leading-relaxed text-[var(--sx-faint)]">
                An open question means the sources this index holds do not establish the answer. It
                is not a source establishing that the answer is no.
              </p>
            </div>
          </section>
        </>
      )}
    </article>
  );
}
