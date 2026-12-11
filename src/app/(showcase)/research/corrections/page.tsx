import Link from 'next/link';
import type { Metadata } from 'next';
import { currentCorrectionsContact } from '@/domain/publishing/corrections-contact';
import { listCorrections } from '@/server/public/queries';
import { formatDate } from '@/domain/presentation/dates';
import { Readout } from '@/components/showcase/research/compound-profile';

/**
 * The public corrections record.
 *
 * A reference that never publishes a correction is either perfect or not
 * looking, and a reader has no way to tell which. The log is the evidence: it
 * says what was changed and why, and over time it tells a reader what kind of
 * errors this index actually makes.
 *
 * The log is empty today, and the empty state says why in plain terms rather
 * than implying a clean record. Nothing here claims a correction that has not
 * happened, and nothing counts a typographical fix as one: those are recorded
 * internally and are not what this page is for.
 */
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Corrections',
  description:
    'Material changes to published content on The Tides Index, what changed and why, and how to report an error.',
};

const SEVERITY_LABEL: Readonly<Record<string, string>> = {
  typographical: 'Typographical',
  clarification: 'Clarification',
  substantive: 'Substantive',
  material_medical: 'Material — medical content',
};

export default async function CorrectionsRoute() {
  const corrections = await listCorrections();
  // Configuration, not a constant: see src/domain/publishing/corrections-contact.ts.
  const contact = currentCorrectionsContact();

  const material = corrections.filter(
    (c) => c.severity === 'material_medical' || c.severity === 'substantive',
  ).length;

  return (
    <article className="bg-[var(--sx-bg)] pb-24">
      <section className="relative overflow-hidden pt-28 pb-14 sm:pt-32">
        <div className="sx-grid-bg" aria-hidden="true" />
        <div className="sx-wrap relative">
          <p className="sx-kicker">Corrections</p>
          <h1 className="sx-display mt-5 text-[var(--sx-text)]">
            Where this index <span className="sx-glow-text">has been wrong.</span>
          </h1>
          <p className="sx-lede mt-7 max-w-[60ch]">
            Material changes to published content, with what changed and why. A reference that
            never publishes a correction is either perfect or not looking, and a reader cannot tell
            those apart from the outside, so the record is kept here in public.
          </p>

          <dl className="mt-12 grid grid-cols-2 gap-x-6 gap-y-9 lg:grid-cols-4">
            <Readout
              value={String(corrections.length)}
              label="Published corrections"
              detail={corrections.length === 0 ? 'None so far' : undefined}
            />
            {/*
             * Only once there is something to break down. Two readouts both
             * reading zero say less than one does, and the empty state below
             * already says what the zero means.
             */}
            {corrections.length === 0 ? null : (
              <Readout
                value={String(material)}
                label="Changing what a statement means"
                detail="Substantive or medical"
              />
            )}
          </dl>
        </div>
      </section>

      <div className="sx-divider" aria-hidden="true" />

      <section className="sx-section" aria-labelledby="report-title">
        <div className="sx-wrap">
          <h2 id="report-title" className="sx-h2">
            Reporting an <span className="sx-glow-text">error.</span>
          </h2>
          <div className="mt-7 max-w-[68ch] space-y-5 leading-relaxed text-[var(--sx-soft)]">
            <p>
              If a statement here is wrong, mis-sourced, or attributed to a work that does not say
              it, this index wants to know, and particularly if a citation does not resolve to what
              it claims.
            </p>
            <p>
              Include the page, the statement, and what you believe the correct position is. If you
              can point at a source and a page, that shortens the work considerably.
            </p>
            {contact === null ? (
              <div className="rounded-2xl border border-[var(--sx-line)] bg-[var(--sx-panel)] p-7">
                <p className="sx-mono text-[0.625rem] tracking-[0.12em] text-[var(--sx-faint)] uppercase">
                  A correction contact has not been published yet
                </p>
                <p className="mt-4 leading-relaxed text-[var(--sx-text)]">
                  Until a contact route is live, corrections cannot be submitted through the site.
                  This is a gap, and it is stated here rather than papered over with an address
                  nobody reads: a reader who writes to one of those believes they have been heard.
                </p>
              </div>
            ) : (
              <>
                <p>
                  <a href={contact.mailto} className="sx-link">
                    Report a correction
                  </a>
                  , or write to{' '}
                  <a href={`mailto:${contact.email}`} className="sx-link">
                    {contact.email}
                  </a>
                  .
                </p>
                <p className="text-sm text-[var(--sx-faint)]">
                  The link opens an email prefilled with the four things that make a correction
                  actionable: the page, the statement, what you believe is correct, and a source if
                  you have one.
                </p>
              </>
            )}
          </div>
        </div>
      </section>

      <div className="sx-divider" aria-hidden="true" />

      <section className="sx-section" aria-labelledby="process-title">
        <div className="sx-wrap">
          <h2 id="process-title" className="sx-h2">
            What happens to <span className="sx-glow-text">a correction.</span>
          </h2>
          <div className="mt-7 max-w-[68ch] space-y-5 leading-relaxed text-[var(--sx-soft)]">
            <p>
              A material error is corrected promptly, the previous version is retained in the
              record history, and every page that depended on the corrected statement is flagged
              for re-review. Where the error was in a source rather than in the reading of it, the
              source is re-assessed and everything else resting on it is re-checked too.
            </p>
            <p>
              Corrections that change what a statement means are published below. Typographical
              fixes are recorded internally and are not listed here, because a log padded with
              those is a log nobody can read for the errors that mattered.
            </p>
            <p>
              The mechanism behind all of this, including what withdraws a statement
              automatically, is set out in{' '}
              <Link href="/research/methodology" className="sx-link">
                the methodology
              </Link>
              .
            </p>
          </div>
        </div>
      </section>

      <div className="sx-divider" aria-hidden="true" />

      <section className="sx-section" aria-labelledby="log-title">
        <div className="sx-wrap">
          <h2 id="log-title" className="sx-h2">
            {corrections.length === 0 ? 'The record is empty.' : 'Published corrections'}
          </h2>

          {corrections.length === 0 ? (
            <p className="sx-lede mt-6 max-w-[62ch]">
              No correction has been published. This index has published recently and carries no
              human scientific review on any record yet, so the absence here is a statement about
              how long the site has existed rather than about how careful it is. When a correction
              is made it appears on this page, with what changed and why.
            </p>
          ) : (
            <ul className="mt-12 space-y-5">
              {corrections.map((correction) => (
                <li
                  key={correction.id}
                  className="rounded-2xl border border-[var(--sx-line)] bg-[var(--sx-panel)] px-6 py-5"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                    <p className="sx-mono text-[0.625rem] tracking-[0.12em] text-[var(--sx-cyan-soft)] uppercase">
                      {SEVERITY_LABEL[correction.severity] ?? correction.severity}
                    </p>
                    <p className="sx-mono text-[0.625rem] tracking-[0.1em] text-[var(--sx-faint)] uppercase">
                      {formatDate(correction.correctedAt)}
                    </p>
                  </div>
                  <p className="mt-3 leading-relaxed text-[var(--sx-text)]">
                    {correction.whatChanged}
                  </p>
                  <p className="mt-3 border-t border-[var(--sx-line)] pt-3 text-sm leading-relaxed text-[var(--sx-soft)]">
                    {correction.reason}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </article>
  );
}
