import Link from 'next/link';
import type { Metadata } from 'next';

/**
 * What this index will and will not say.
 *
 * The companion to the methodology page: that one is about the mechanism, this
 * one is about the position. Both were readable only in the research
 * application, which meant the public surface asserted a great deal about
 * evidence and nothing about the standards it was asserting it under.
 *
 * The distinctions listed here are the same ones the records enforce. That is
 * the point of the page and also its risk: a policy page that drifts from the
 * records becomes the most confidently wrong thing on the site. Where a rule
 * is enforced in the data rather than in the interface, it says so, because
 * that is the version a reader can verify.
 */
export const metadata: Metadata = {
  title: 'Editorial policy',
  description:
    'What The Tides Index will and will not say: how disagreement is handled, which distinctions are always kept, and the language it avoids.',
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

export default function EditorialPolicyRoute() {
  return (
    <article className="bg-[var(--sx-bg)] pb-24">
      <section className="relative overflow-hidden pt-28 pb-14 sm:pt-32">
        <div className="sx-grid-bg" aria-hidden="true" />
        <div className="sx-wrap relative">
          <p className="sx-kicker">Editorial policy</p>
          <h1 className="sx-display mt-5 text-[var(--sx-text)]">
            What this index <span className="sx-glow-text">will and will not say.</span>
          </h1>
          <p className="sx-lede mt-7 max-w-[60ch]">
            The standards behind every page here: how disagreement between sources is handled, which
            distinctions are never collapsed, and the words this index does not use. How a statement
            gets published at all is{' '}
            <Link href="/research/methodology" className="sx-link">
              the methodology
            </Link>
            .
          </p>
        </div>
      </section>

      <div className="sx-divider" aria-hidden="true" />

      <section className="sx-section">
        <div className="sx-wrap">
          <Block id="position" title="The position">
            <p>
              The Tides Index exists to explain peptide science clearly without turning uncertainty
              into certainty, or one practitioner&rsquo;s practice into established medicine.
            </p>
            <p>
              Where the evidence is thin, saying so is the useful contribution. A reader who learns
              that human evidence is absent for a compound has learned the most important thing on
              the page, and most of the records here are labelled limited evidence for exactly that
              reason.
            </p>
          </Block>

          <Block id="disagreement" title="When sources disagree">
            <p>
              Disagreements are displayed, not resolved. Where two sources describe something
              differently, both are shown with their attribution and the kind of evidence behind
              each, together with what might account for the difference: route, formulation,
              population, amount, study design, terminology, or the dates they were written.
            </p>
            <p>
              Averaging them would produce a position no source holds, which is worse than either
              source, because it cannot be checked against anything. It is also why{' '}
              <Link href="/research/protocols" className="sx-link">
                the protocol explorer
              </Link>{' '}
              shows every reported regimen side by side and names who reported each, rather than
              presenting one figure.
            </p>
          </Block>

          <Block id="distinctions" title="Distinctions that are always kept">
            <ul className="space-y-4">
              <li>
                <strong className="text-[var(--sx-text)]">Approved use</strong> names the
                jurisdiction, the authority, and the date it was checked.
              </li>
              <li>
                <strong className="text-[var(--sx-text)]">Investigational human evidence</strong>{' '}
                describes the actual population, design, route and schedule rather than gesturing at
                &ldquo;studies&rdquo;.
              </li>
              <li>
                <strong className="text-[var(--sx-text)]">Preclinical evidence</strong> says animal
                or laboratory wherever it appears, and its regimens are never rendered as human
                instructions.
              </li>
              <li>
                <strong className="text-[var(--sx-text)]">Practitioner reference</strong> is
                attributed by name &mdash; &ldquo;LaValle describes&hellip;&rdquo; &mdash; and never
                written as clinical consensus.
              </li>
              <li>
                <strong className="text-[var(--sx-text)]">Expert commentary</strong> identifies the
                speaker, the source and the date, and says whether it has been independently
                checked.
              </li>
              <li>
                <strong className="text-[var(--sx-text)]">Experiential reports</strong> are not used
                to support efficacy or safety claims at all. They may be recorded as an open
                question.
              </li>
            </ul>
          </Block>

          <Block id="language" title="Language">
            <p>
              Words like <em>proven</em>, <em>safe</em>, <em>effective</em>, <em>cures</em>,{' '}
              <em>reverses</em> and <em>prevents</em> require unusually strong, directly relevant
              evidence, and are avoided where that evidence does not exist. Promotional phrasing is
              not used anywhere.
            </p>
            <p>
              The preferred constructions are the plain ones: human evidence is limited, this route
              has been reported in, in this animal model, regulatory status checked on, evidence
              remains uncertain.
            </p>
          </Block>

          <Block id="simple" title="The simple reading">
            <p>
              Pages in simple mode explain rather than prescribe. They state evidence strength and
              uncertainty, describe why sourcing and handling matter, and encourage a conversation
              with a qualified clinician.
            </p>
            <p>
              They carry no dose, frequency or duration. That is enforced at the data layer rather
              than by the interface: the simple reading is served by a query that has no such
              columns in it, so the amounts are never sent to the browser at all.
            </p>
          </Block>

          <Block id="quotation" title="Quotation and copyright">
            <p>
              Sources are paraphrased with exact citations. Short quotations are used only where the
              wording itself matters. Source materials are private research inputs and are not
              redistributed;{' '}
              <Link href="/research/sources" className="sx-link">
                the source register
              </Link>{' '}
              names every work, says what this index holds of it, and carries no part of it.
            </p>
          </Block>

          <Block id="independence" title="Independence">
            <p>
              This index sells nothing. There are no products, no vendor rankings, no affiliate
              links and no sponsored placements, and nothing on the site recommends a treatment or a
              supplier.
            </p>
            <p>
              Where it is wrong, it says so in public:{' '}
              <Link href="/research/corrections" className="sx-link">
                the corrections record
              </Link>{' '}
              lists what changed and why, and how to report an error.
            </p>
          </Block>
        </div>
      </section>
    </article>
  );
}
