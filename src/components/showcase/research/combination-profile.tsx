import Link from 'next/link';
import type { ReadingMode } from '@/domain/presentation/reading-mode';
import type { CombinationReport, StackPage } from '@/server/public/stacks';
import { ReadingDepth, Readout, Sources } from './compound-profile';

/**
 * A combination's record, in the showcase's own register.
 *
 * The most dangerous page in the index, rendered on its most public surface.
 * Two compounds shown together read as a recommendation to use both unless the
 * page works against that reading, so the order here is deliberate: the count
 * of what is actually held about the pairing comes first, before any report,
 * and the compounds' own records come after it.
 *
 * Three things stay apart, as they do on the reference application's version:
 * what is known about each compound alone, what identifiable sources report
 * about using them together, and what has been studied about the combination
 * itself. The third is nearly always the smallest and is never inferred from
 * the first two. No combined regimen appears anywhere, and no amount is
 * composed across sources: each report stands under its own source's name.
 *
 * Styling is `sx-*` and `--sx-*` only, the classes the rest of the showcase
 * uses. No second design system.
 */

function plural(n: number, one: string, many: string): string {
  return n === 1 ? `1 ${one}` : `${String(n)} ${many}`;
}

// ---------------------------------------------------------------------------
// One source's report
// ---------------------------------------------------------------------------

function ReportCard({ report, simple }: { report: CombinationReport; simple: boolean }) {
  return (
    <li className="rounded-2xl border border-[var(--sx-line)] bg-[var(--sx-panel)] p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1.5">
        <h3 className="text-base leading-snug text-[var(--sx-text)]">
          {report.memberName}
          <span className="text-[var(--sx-faint)]"> record</span>
        </h3>
        <span className="sx-mono text-[0.625rem] tracking-[0.12em] text-[var(--sx-faint)] uppercase">
          {report.sourceName}
          {' · '}
          {report.evidenceTypeLabel}
        </span>
      </div>

      <p className="mt-3 text-sm leading-relaxed text-[var(--sx-soft)]">
        {report.objectiveContext}
      </p>

      {report.partnerNames.length === 0 ? null : (
        <p className="mt-4 text-sm leading-relaxed text-[var(--sx-text)]">
          Reported alongside {report.partnerNames.join(', ')}.
        </p>
      )}

      {/*
       * The source's own wording, at practitioner depth only. The reading
       * nulls it in simple mode at the data boundary, so this is a render of
       * what arrived rather than a component deciding what to withhold.
       */}
      {report.combinationsText === null ? (
        simple ? (
          <p className="mt-4 text-sm leading-relaxed text-[var(--sx-faint)]">
            The source&rsquo;s own wording about what it reports this alongside is held at
            practitioner depth.
          </p>
        ) : null
      ) : (
        <blockquote className="mt-4 border-l-2 border-[var(--sx-line-strong)] pl-4 text-sm leading-relaxed text-[var(--sx-soft)]">
          {report.combinationsText}
        </blockquote>
      )}

      {/*
       * Where a name cannot be pinned to one compound, the reader is told
       * instead of a guess being made for them. The register itself records
       * some of these names as aliases of each other because sources use them
       * interchangeably for molecules that are not the same thing.
       */}
      {report.ambiguousNames.length === 0 ? null : (
        <div className="mt-5 rounded-xl border border-[rgb(234_179_8/0.28)] bg-[rgb(234_179_8/0.05)] px-5 py-4">
          <p className="sx-mono text-[0.625rem] tracking-[0.12em] text-[rgb(250_204_21)] uppercase">
            Which compound this names is unresolved
          </p>
          <ul className="mt-2.5 space-y-1.5 text-sm leading-relaxed text-[var(--sx-soft)]">
            {report.ambiguousNames.map((a) => (
              <li key={a.term}>
                &ldquo;{a.term}&rdquo; could denote {a.candidates.join(' or ')} in this source. The
                index does not choose one.
              </li>
            ))}
          </ul>
        </div>
      )}

      <Sources citations={report.citations} />
    </li>
  );
}

// ---------------------------------------------------------------------------
// The page
// ---------------------------------------------------------------------------

export function CombinationProfile({
  stack,
  mode,
  summary,
  backTo,
}: {
  stack: StackPage;
  mode: ReadingMode;
  summary: string;
  backTo: { href: string; label: string } | null;
}) {
  const simple = mode === 'simple';
  const path = `/combinations/${stack.slug}`;

  const reportingSources = new Set(stack.combination.flatMap((c) => c.citations.map((x) => x.sourceKey)));
  const studied = stack.combinationHuman.length;

  return (
    <article className="bg-[var(--sx-bg)] pb-24">
      {/* Hero ----------------------------------------------------------- */}
      <section className="relative overflow-hidden pt-28 pb-16 sm:pt-32">
        <div className="sx-grid-bg" aria-hidden="true" />
        <div className="sx-wrap relative">
          {backTo === null ? null : (
            <Link
              href={backTo.href}
              className="sx-mono inline-flex items-center gap-2 text-[0.6875rem] tracking-[0.14em] text-[var(--sx-faint)] uppercase transition-colors hover:text-[var(--sx-cyan-soft)]"
            >
              <span aria-hidden="true">&larr;</span> {backTo.label}
            </Link>
          )}
          <p className="sx-kicker mt-8">Combination</p>
          <h1 className="sx-display mt-5 text-[var(--sx-text)]">{stack.title}</h1>
          <p className="sx-lede mt-7 max-w-[60ch]">{stack.subtitle}</p>
          <p className="mt-5 max-w-[62ch] text-base leading-relaxed text-[var(--sx-soft)]">
            {summary}
          </p>

          <div className="mt-10">
            <ReadingDepth mode={mode} path={path} />
          </div>

          <dl className="mt-12 grid grid-cols-2 gap-x-6 gap-y-9 lg:grid-cols-4">
            <Readout value={String(stack.members.length)} label="Compounds on this page" />
            <Readout
              value={String(stack.combination.length)}
              label="Reports of them together"
              detail={
                stack.combination.length === 0
                  ? 'None held'
                  : `From ${plural(reportingSources.size, 'source', 'sources')}`
              }
            />
            {/*
             * The number the page exists to show. Nearly always zero, and
             * stated as a readout rather than buried, because a reader who
             * takes nothing else from this page should take this.
             */}
            <Readout
              value={String(studied)}
              label="Studied in people together"
              detail={studied === 0 ? 'No human study of the combination' : undefined}
            />
            <Readout
              value={stack.withheldMemberCount === 0 ? 'All' : `${String(stack.members.length)} of ${String(stack.members.length + stack.withheldMemberCount)}`}
              label="Group published"
              detail={
                stack.withheldMemberCount === 0
                  ? 'Every compound in the group'
                  : `${plural(stack.withheldMemberCount, 'compound is', 'compounds are')} not yet published`
              }
            />
          </dl>
        </div>
      </section>

      {/* What is held about the pairing ---------------------------------- */}
      <section className="sx-section" aria-labelledby="held-title">
        <div className="sx-wrap">
          <p className="sx-kicker">The combination itself</p>
          <h2 id="held-title" className="sx-h2 mt-5">
            {studied === 0 ? (
              <>
                Nothing here is a study of these{' '}
                <span className="sx-glow-text">together.</span>
              </>
            ) : (
              <>
                What has been recorded <span className="sx-glow-text">in people.</span>
              </>
            )}
          </h2>
          <p className="sx-lede mt-6 max-w-[60ch]">
            {studied === 0
              ? 'Every report below is a source describing what it reports using alongside what. None of them is a record of the combination being given to people and measured. Evidence about each compound on its own is not evidence about them together, and this index does not add the two.'
              : `${plural(studied, 'report', 'reports')} below ${studied === 1 ? 'is' : 'are'} a record of people rather than a source's advice. The rest are sources describing what they report alongside what. Evidence about each compound alone is not evidence about them together.`}
          </p>
          {stack.withheldMemberCount === 0 ? null : (
            <p className="mt-6 max-w-[60ch] text-sm leading-relaxed text-[var(--sx-faint)]">
              The register&rsquo;s group for this page holds{' '}
              {plural(stack.withheldMemberCount, 'further compound', 'further compounds')} whose
              record is not published yet. Nothing from{' '}
              {stack.withheldMemberCount === 1 ? 'it' : 'them'} is read on this page, so the counts
              above describe the compounds shown and not the whole group.
            </p>
          )}
        </div>
      </section>

      {/* Who reports what ------------------------------------------------ */}
      {stack.combination.length === 0 ? (
        <section className="sx-section" aria-labelledby="reports-title">
          <div className="sx-wrap">
            <p className="sx-kicker">Reports</p>
            <h2 id="reports-title" className="sx-h2 mt-5">
              No held source reports these together.
            </h2>
            <p className="sx-lede mt-6 max-w-[58ch]">
              An empty result means nothing is recorded here for this combination, not that nothing
              has ever been reported anywhere. The compounds&rsquo; own records are below.
            </p>
          </div>
        </section>
      ) : (
        <section className="sx-section" aria-labelledby="reports-title">
          <div className="sx-wrap">
            <p className="sx-kicker">Reports</p>
            <h2 id="reports-title" className="sx-h2 mt-5">
              Who reports <span className="sx-glow-text">what.</span>
            </h2>
            <p className="sx-lede mt-6 max-w-[58ch]">
              Each card is one record naming another compound on this page. The report stands under
              its own source&rsquo;s name and is not merged with any other.
            </p>
            <ul className="mt-12 grid gap-5 lg:grid-cols-2">
              {stack.combination.map((report) => (
                <ReportCard key={report.protocolId} report={report} simple={simple} />
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* The compounds themselves ---------------------------------------- */}
      <section className="sx-section" aria-labelledby="members-title">
        <div className="sx-wrap">
          <p className="sx-kicker">On their own</p>
          <h2 id="members-title" className="sx-h2 mt-5">
            Each compound&rsquo;s <span className="sx-glow-text">own record.</span>
          </h2>
          <p className="sx-lede mt-6 max-w-[58ch]">
            The evidence, the sources and the reported protocols for each one separately. That is
            where the research is; this page only shows what is held about them together.
          </p>
          <ul className="mt-12 grid gap-5 md:grid-cols-2">
            {stack.members.map((member) => (
              <li
                key={member.slug}
                className="rounded-2xl border border-[var(--sx-line)] bg-[var(--sx-panel)] p-6"
              >
                <h3 className="text-lg leading-snug text-[var(--sx-text)]">{member.name}</h3>
                {member.shortDescription === null ? null : (
                  <p className="mt-2.5 text-sm leading-relaxed text-[var(--sx-soft)]">
                    {member.shortDescription}
                  </p>
                )}
                <dl className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm">
                  <div>
                    <dt className="sx-mono text-[0.625rem] tracking-[0.12em] text-[var(--sx-faint)] uppercase">
                      Findings
                    </dt>
                    <dd className="text-[var(--sx-text)]">{member.page.claims.length}</dd>
                  </div>
                  <div>
                    <dt className="sx-mono text-[0.625rem] tracking-[0.12em] text-[var(--sx-faint)] uppercase">
                      Reported protocols
                    </dt>
                    <dd className="text-[var(--sx-text)]">{member.page.protocolCountAll}</dd>
                  </div>
                </dl>
                <Link
                  href={`/compounds/${member.slug}`}
                  className="sx-mono mt-6 inline-flex items-center gap-2 text-[0.6875rem] tracking-[0.14em] text-[var(--sx-cyan-soft)] uppercase transition-colors hover:text-[var(--sx-text)]"
                >
                  Open the record <span aria-hidden="true">&rarr;</span>
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-12 max-w-[58ch] text-sm leading-relaxed text-[var(--sx-faint)]">
            No combined amount is stated on this page and none will be. Where two sources report
            different schedules, both are shown on the compounds&rsquo; own records under their own
            names rather than averaged into one.
          </p>
        </div>
      </section>
    </article>
  );
}
