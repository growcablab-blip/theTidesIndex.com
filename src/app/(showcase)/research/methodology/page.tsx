import Link from 'next/link';
import type { Metadata } from 'next';

/**
 * How a statement gets onto this site.
 *
 * The research application has carried this page since before the public
 * surface had a research area at all, and for most of that time the public
 * surface had nothing like it: a reader could read thirty-two compound records
 * and find no account of what had to be true before any of it was published.
 *
 * It is written for a clinician deciding whether to trust the index rather
 * than for an auditor, and the mechanisms are named on purpose, because a
 * claim about process that cannot be checked is worth about as much as no
 * claim. Where a sentence here describes something enforced by the database,
 * it says so.
 *
 * Nothing on this page is derived from a record, so nothing on it is allowed
 * to assert a fact about the library's contents. Counts belong on the pages
 * that read them.
 */
export const metadata: Metadata = {
  title: 'Methodology',
  description:
    'How something gets onto this site, what has to be true before it does, and what this index refuses to do.',
};

function Block({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="mt-16 first:mt-0">
      <h2 id={id} className="sx-h2">
        {title}
      </h2>
      <div className="mt-7 max-w-[68ch] space-y-5 leading-relaxed text-[var(--sx-soft)]">
        {children}
      </div>
    </section>
  );
}

export default function MethodologyRoute() {
  return (
    <article className="bg-[var(--sx-bg)] pb-24">
      <section className="relative overflow-hidden pt-28 pb-14 sm:pt-32">
        <div className="sx-grid-bg" aria-hidden="true" />
        <div className="sx-wrap relative">
          <p className="sx-kicker">Methodology</p>
          <h1 className="sx-display mt-5 text-[var(--sx-text)]">
            How something gets <span className="sx-glow-text">onto this site.</span>
          </h1>
          <p className="sx-lede mt-7 max-w-[60ch]">
            What has to be true before a statement is published here, what is kept structurally
            apart from what, and what this index refuses to do. Every mechanism named below can be
            checked against the pages themselves, which is the reason for writing it down.
          </p>
        </div>
      </section>

      <div className="sx-divider" aria-hidden="true" />

      <section className="sx-section">
        <div className="sx-wrap">
          <Block id="path" title="The path a statement takes">
            <p>
              Nothing is written directly onto a page. Every statement here begins as a record
              pointing at a specific location in a specific source, and it travels one route:
            </p>
            <p className="sx-mono rounded-xl border border-[var(--sx-line)] bg-[var(--sx-panel)] px-5 py-4 text-sm text-[var(--sx-text)]">
              source → exact location in that source → evidence link → statement → page
            </p>
            <p>
              So any statement can be run backwards. The citation names the work, the kind of work
              it is, and the page. A statement that cannot be run backwards like that is not
              published, which is why{' '}
              <Link href="/research/sources" className="sx-link">
                the source register
              </Link>{' '}
              is the end of every trail on the site rather than a page of further reading.
            </p>
          </Block>

          <Block id="separations" title="Four things kept apart">
            <p>
              Most of the ways a peptide reference goes wrong come from collapsing distinctions
              that matter. Four are kept apart here as separate fields that cannot be merged, not
              as a convention somebody remembers:
            </p>
            <ul className="space-y-4">
              <li>
                <strong className="text-[var(--sx-text)]">What kind of source it is.</strong> A
                practitioner handbook, a textbook, a trial report and a regulatory label are four
                different things.
              </li>
              <li>
                <strong className="text-[var(--sx-text)]">What kind of evidence it is.</strong> A
                textbook can report a randomised trial; a trial report is not a practitioner&rsquo;s
                opinion. The evidence type belongs to the statement, not to the source. Every
                statement on the site carries its lane — human, preclinical, or reference and
                practitioner work — in the reading itself.
              </li>
              <li>
                <strong className="text-[var(--sx-text)]">How far it has been checked.</strong>{' '}
                Captured, source checked, reviewed by a scientist, by a clinician, by compliance.
                These are stages, not a single flag.
              </li>
              <li>
                <strong className="text-[var(--sx-text)]">Its regulatory standing.</strong> Always
                tied to a jurisdiction and a date, because it is both specific and perishable.
              </li>
            </ul>
            <p>
              These are enforced by the database rather than by the editorial interface. A
              statement that does not meet them cannot be published by any route: not through the
              interface, not by an import, not by someone with direct database access.
            </p>
          </Block>

          <Block id="gates" title="What has to be true before something is published">
            <ul className="space-y-4">
              <li>
                A statement needs at least one evidence link to an exact location in a source whose
                held copy is sound, and a written record of how that evidence was read.
              </li>
              <li>
                A high-impact statement additionally has to say what remains uncertain about it.
                &ldquo;Not established&rdquo; is an acceptable answer. Leaving it blank is not.
              </li>
              <li>
                A protocol record needs provenance, the population or model it applies to, the
                route, and an explicit statement of whether it is approved labelling, a study
                regimen or practitioner practice.
              </li>
              <li>
                A compound record cannot be published unless it states what is{' '}
                <em>not</em> established about that compound.
              </li>
              <li>
                A{' '}
                <Link href="/research/quality" className="sx-link">
                  quality topic
                </Link>{' '}
                cannot be published unless it states what its test does not show, as well as what
                it does.
              </li>
            </ul>
            <p>
              Human review is recorded separately and is not a condition of publication. Whether
              any of the four reviews has been recorded is stated on the record itself, and none
              has been so far. That is a fact about this index at this date, printed on every
              record rather than left to be inferred from the absence of a badge.
            </p>
          </Block>

          <Block id="review" title="Review, and what an approval is worth">
            <p>
              Reviews are recorded against a specific version of a record and in the name of the
              person who gave them. Editing a record advances its version, which strands the
              approvals it already had: a reviewer approved the text they read, not the text that
              replaced it.
            </p>
            <p>
              The roles are separated so that no single account can assemble every approval a
              protocol needs. A scientific reviewer cannot sign the clinical gate, and nobody can
              record a review in someone else&rsquo;s name.
            </p>
          </Block>

          <Block id="withdrawal" title="When something stops being true">
            <p>
              Quality state propagates. If a source is later found to be corrupted or is marked for
              replacement, every published statement resting on it is withdrawn from the site
              automatically and queued for re-review, with the reason recorded on the record. The
              same applies if the evidence behind a statement is removed.
            </p>
            <p>Nothing stays public on the strength of provenance that no longer exists.</p>
          </Block>

          <Block id="refusals" title="What this index will not do">
            <ul className="space-y-4">
              <li>
                <strong className="text-[var(--sx-text)]">Invent content to fill a page.</strong>{' '}
                Much of this reference is deliberately empty. An empty section states why it is
                empty, and what would close it.
              </li>
              <li>
                <strong className="text-[var(--sx-text)]">Merge protocols.</strong> Where several
                sources describe a regimen differently, all of them are shown, attributed. There is
                no averaged or typical regimen here, because no source stated one.
              </li>
              <li>
                <strong className="text-[var(--sx-text)]">
                  Present animal results in human terms.
                </strong>{' '}
                Preclinical evidence is labelled as such wherever it appears.
              </li>
              <li>
                <strong className="text-[var(--sx-text)]">Score evidence.</strong> Collapsing a
                body of evidence into a number out of ten invents precision that is not there.
                Statements describe what exists instead.
              </li>
              <li>
                <strong className="text-[var(--sx-text)]">Show amounts in simple mode.</strong> The
                simple reading is served by a query with no dose column in it, so the values are
                never sent to the browser rather than being hidden by the interface.
              </li>
              <li>
                <strong className="text-[var(--sx-text)]">Generate answers.</strong>{' '}
                <Link href="/research/search" className="sx-link">
                  Search
                </Link>{' '}
                returns records. No summary is produced that cannot be traced back to a
                source-linked statement.
              </li>
              <li>
                <strong className="text-[var(--sx-text)]">Sell anything.</strong> No products, no
                vendor rankings, no affiliate links.
              </li>
            </ul>
          </Block>

          <Block id="automation" title="Where automation is used">
            <p>
              Software helps organise, normalise and flag contradictions, and can draft only from
              records that already resolve to a named source at an exact location. It cannot
              approve anything. Every gate requires an approval attributable to a named person,
              which is a constraint in the database rather than a policy, so an automated actor
              cannot satisfy it.
            </p>
          </Block>

          <Block id="corrections" title="Corrections">
            <p>
              Material errors are corrected in public, with what changed stated plainly, and
              dependent pages are flagged for re-review.{' '}
              <Link href="/research/corrections" className="sx-link">
                The corrections record
              </Link>{' '}
              lists them, and says how to report one.
            </p>
            <p>
              What this index says about itself is set out in{' '}
              <Link href="/research/editorial-policy" className="sx-link">
                the editorial policy
              </Link>
              .
            </p>
          </Block>
        </div>
      </section>
    </article>
  );
}
