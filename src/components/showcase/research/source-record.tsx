import Link from 'next/link';
import type { PublicSource, SourceFunding } from '@/server/public/queries';
import { describeAccess } from '@/domain/sources/access';

/**
 * A source record, in the public reading language.
 *
 * The page a citation resolves to. It answers four questions and no others:
 * what this work is, what it can legitimately support, what it cannot, and who
 * paid for the research behind it.
 *
 * What it never carries is the work itself. The view it reads,
 * `public_v_sources`, was written to make that structural rather than careful:
 * no filename, no path, no hash, no extracted text. A reader gets the
 * bibliographic record and the locator, and goes to the publisher for the rest.
 */

const FUNDER_LABEL: Readonly<Record<string, string>> = {
  industry: 'Industry',
  government: 'Government or public research funder',
  academic_institution: 'Academic institution',
  foundation_or_charity: 'Foundation or charity',
  mixed: 'Mixed, industry with public or academic',
  none_declared: 'None declared by the study',
  not_reported_in_source: 'Not reported in the source',
  not_checked: 'Not checked',
};

/**
 * What the held copy's quality state means for a reader.
 *
 * `usable` says nothing a reader needs, so it says nothing. The others change
 * how much weight a statement resting on this source can carry, so they are
 * stated plainly rather than left as a status word.
 */
const QC_NOTE: Readonly<Record<string, string>> = {
  replace: 'The copy held here is defective. Nothing is cited from it until it is replaced.',
  incomplete:
    'The copy held here is missing pages. Nothing is cited from a section this index cannot open.',
  pending: 'This work is registered but not held. Nothing is cited from it.',
};

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="sx-mono text-[0.6875rem] tracking-[0.14em] text-[var(--sx-faint)] uppercase">
        {label}
      </dt>
      <dd className="mt-1.5 text-[var(--sx-text)]">{children}</dd>
    </div>
  );
}

export function SourceRecord({
  source,
  funding,
}: {
  source: PublicSource;
  funding: readonly SourceFunding[];
}) {
  const qcNote = QC_NOTE[source.qcStatus];
  /*
   * Two different facts, kept apart. The access state says whether this index
   * holds the work; the QC state says whether the copy it holds is sound. A
   * defective copy of a held work and an abstract of a work nobody fetched are
   * both reasons a statement cannot rest on a page, and they are not the same
   * reason. The register page shows the first; this page shows both.
   */
  const held = describeAccess(source.accessStatus);
  const external =
    source.doi !== null ? `https://doi.org/${source.doi}` : source.canonicalUrl;

  return (
    <article className="bg-[var(--sx-bg)] pb-24">
      <section className="relative overflow-hidden pt-28 pb-14 sm:pt-32">
        <div className="sx-grid-bg" aria-hidden="true" />
        <div className="sx-wrap relative">
          <Link
            href="/research/sources"
            className="sx-mono inline-flex items-center gap-2 text-[0.6875rem] tracking-[0.14em] text-[var(--sx-faint)] uppercase transition-colors hover:text-[var(--sx-cyan-soft)]"
          >
            <span aria-hidden="true">&larr;</span> All sources
          </Link>

          <p className="sx-kicker mt-8">{source.sourceTypeLabel}</p>
          {/* sx-h2 rather than sx-display: a source title is a sentence, and at
              display size a long one fills the screen before the record starts. */}
          <h1 className="sx-h2 mt-5 max-w-[46ch] text-[var(--sx-text)]">{source.title}</h1>

          <p className="mt-5 text-[var(--sx-soft)]">
            {source.authors.length > 0 ? source.authors.join(', ') : 'No author recorded'}
            {source.year === null ? '' : ` · ${String(source.year)}`}
            {source.publicationName === null ? '' : ` · ${source.publicationName}`}
            {source.publisher === null ? '' : ` · ${source.publisher}`}
          </p>

          {external === null ? null : (
            <p className="mt-6">
              <a
                href={external}
                target="_blank"
                rel="noopener noreferrer"
                className="sx-btn sx-btn-quiet"
              >
                Open at the publisher{' '}
                <span className="sx-arrow" aria-hidden="true">
                  &rarr;
                </span>
              </a>
            </p>
          )}
        </div>
      </section>

      <div className="sx-divider" aria-hidden="true" />

      <section className="sx-section" aria-labelledby="record-title">
        <div className="sx-wrap">
          <p className="sx-kicker">The record</p>
          <h2 id="record-title" className="sx-h2 mt-5">
            What this source is
          </h2>

          <dl className="mt-10 grid gap-8 sm:grid-cols-2">
            <Field label="Tides key">
              <span className="sx-mono">{source.sourceKey}</span>
            </Field>
            <Field label="Source type">{source.sourceTypeLabel}</Field>
            <Field label="Cited by">
              {source.citedByCount === 0
                ? 'No published statement yet'
                : `${String(source.citedByCount)} published ${source.citedByCount === 1 ? 'statement' : 'statements'}`}
            </Field>
            <Field label="Citable">
              {source.isCitable
                ? 'Yes. Statements may rest on this work.'
                : 'No. Nothing published rests on this work.'}
            </Field>
            <Field label="What this index holds">
              {held.label}
              <span className="mt-1.5 block text-sm leading-relaxed text-[var(--sx-soft)]">
                {held.detail}
              </span>
            </Field>
            {source.doi === null ? null : (
              <Field label="DOI">
                <span className="sx-mono break-all">{source.doi}</span>
              </Field>
            )}
          </dl>

          {source.primaryRole === null ? null : (
            <div className="mt-12 max-w-[68ch]">
              <p className="sx-mono text-[0.6875rem] tracking-[0.14em] text-[var(--sx-faint)] uppercase">
                What it is used for
              </p>
              <p className="mt-2.5 text-lg leading-relaxed text-[var(--sx-text)]">
                {source.primaryRole}
              </p>
            </div>
          )}

          {source.authorityNotes === null ? null : (
            <div className="mt-8 max-w-[68ch]">
              <p className="sx-mono text-[0.6875rem] tracking-[0.14em] text-[var(--sx-faint)] uppercase">
                What authority it carries
              </p>
              <p className="mt-2.5 leading-relaxed text-[var(--sx-soft)]">
                {source.authorityNotes}
              </p>
            </div>
          )}
        </div>
      </section>

      {source.limitationsNotes === null && qcNote === undefined ? null : (
        <>
          <div className="sx-divider" aria-hidden="true" />
          <section className="sx-section" aria-labelledby="limits-title">
            <div className="sx-wrap">
              <p className="sx-kicker">Limits</p>
              <h2 id="limits-title" className="sx-h2 mt-5">
                What it cannot establish
              </h2>
              {source.limitationsNotes === null ? null : (
                <p className="mt-7 max-w-[68ch] leading-relaxed text-[var(--sx-soft)]">
                  {source.limitationsNotes}
                </p>
              )}
              {qcNote === undefined ? null : (
                <p className="mt-6 max-w-[68ch] border-l-2 border-[var(--sx-line-strong)] pl-4 leading-relaxed text-[var(--sx-soft)]">
                  {qcNote}
                </p>
              )}
            </div>
          </section>
        </>
      )}

      {funding.length === 0 ? null : (
        <>
          <div className="sx-divider" aria-hidden="true" />
          <section className="sx-section" aria-labelledby="funding-title">
            <div className="sx-wrap">
              <p className="sx-kicker">Funding</p>
              <h2 id="funding-title" className="sx-h2 mt-5">
                Who paid for the research
              </h2>
              <p className="mt-5 max-w-[62ch] text-[var(--sx-soft)]">
                Context, never a score. Industry funding does not invalidate a trial and public
                funding does not settle one. What is recorded is the disclosure the study itself
                made.
              </p>
              <ul className="mt-9 space-y-7">
                {funding.map((f) => (
                  <li key={f.fundingKey} className="max-w-[68ch]">
                    <p className="sx-mono text-[0.6875rem] tracking-[0.14em] text-[var(--sx-faint)] uppercase">
                      {FUNDER_LABEL[f.funderKind] ?? f.funderKind}
                    </p>
                    {f.sponsorName === null ? null : (
                      <p className="mt-1.5 text-[var(--sx-text)]">{f.sponsorName}</p>
                    )}
                    {f.institution === null ? null : (
                      <p className="mt-1 text-[var(--sx-soft)]">{f.institution}</p>
                    )}
                    {f.disclosureText === null ? null : (
                      <p className="mt-2.5 text-sm leading-relaxed text-[var(--sx-soft)]">
                        {f.disclosureText}
                      </p>
                    )}
                    {f.manufacturerInvolved === true ? (
                      <p className="mt-2 text-sm text-[var(--sx-soft)]">
                        A manufacturer of the compound was involved in the study.
                      </p>
                    ) : null}
                  </li>
                ))}
              </ul>
            </div>
          </section>
        </>
      )}

      <div className="sx-divider" aria-hidden="true" />
      <section className="sx-section">
        <div className="sx-wrap">
          <p className="max-w-[62ch] text-sm leading-relaxed text-[var(--sx-faint)]">
            The Tides Index holds research material as a private input and publishes the record of
            it, never the work. Follow the publisher link above for the source itself.
          </p>
        </div>
      </section>
    </article>
  );
}
