import Link from 'next/link';
import type { Metadata } from 'next';
import { EXPOSED_COMPOUNDS, heldReason, readPublishedCompounds } from '@/server/public/guide-research';
import { Readout } from '@/components/showcase/research/compound-profile';
import { stacksForCompoundWithin } from '@/server/public/stacks';

/**
 * The compound index.
 *
 * Until this page existed a reader could arrive at a compound record only by
 * following a guide, a search result or a link somebody sent them. There was
 * no way to see what the index holds, which is the first thing anybody wants
 * to know and the first promise the home page makes.
 *
 * Three rules.
 *
 * **Ordered by name.** Not by evidence, not by how much is held, not by
 * anything that would read as a ranking. There is no best compound here.
 *
 * **Every published record is listed, with its real counts**, whether or not
 * this surface serves a profile for it yet. The counts are true either way,
 * and a list that silently omitted the rest would tell a reader who came
 * looking for a compound this index holds that nothing is held.
 *
 * **The counts say what they count.** "Statements resting on evidence from
 * people" is not "statements", and the difference is the whole subject: a
 * compound with forty handbook statements and no human evidence must not read
 * like a compound with forty trials behind it.
 */
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Compounds',
  description:
    'Every compound record in The Tides Index, with what is held for each: statements resting on human evidence, sources behind them, and source-reported protocols.',
};

export default async function CompoundIndexRoute() {
  const compounds = await readPublishedCompounds();

  const open = compounds.filter((c) => c.exposed);
  const withHuman = compounds.filter((c) => c.humanClaims > 0).length;
  const protocols = compounds.reduce((n, c) => n + c.protocols, 0);

  return (
    <article className="bg-[var(--sx-bg)] pb-24">
      <section className="relative overflow-hidden pt-28 pb-14 sm:pt-32">
        <div className="sx-grid-bg" aria-hidden="true" />
        <div className="sx-wrap relative">
          <p className="sx-kicker">Compounds</p>
          <h1 className="sx-display mt-5 text-[var(--sx-text)]">
            What the index <span className="sx-glow-text">actually holds.</span>
          </h1>
          <p className="sx-lede mt-7 max-w-[60ch]">
            Every compound with a record, in alphabetical order. Nothing here is ranked and nothing
            is recommended. The counts beside each one say what they count, because a compound with
            forty handbook statements is not a compound with forty trials.
          </p>

          <dl className="mt-12 grid grid-cols-2 gap-x-6 gap-y-9 lg:grid-cols-4">
            <Readout value={String(compounds.length)} label="Compound records" />
            <Readout
              value={String(withHuman)}
              label="With evidence from people"
              detail="At least one statement"
            />
            <Readout value={String(protocols)} label="Source-reported protocols" />
            <Readout
              value={String(open.length)}
              label="Profiles you can open"
              detail={
                open.length === compounds.length
                  ? 'All of them'
                  : `of ${String(compounds.length)}. ${
                      compounds.length - open.length === 1
                        ? 'One record is held'
                        : `${String(compounds.length - open.length)} records are held`
                    }, and this page says what holds it`
              }
            />
          </dl>
        </div>
      </section>

      <div className="sx-divider" aria-hidden="true" />

      <section className="sx-section" aria-labelledby="index-title">
        <div className="sx-wrap">
          <h2 id="index-title" className="sx-h2">
            {compounds.length === 0 ? 'No record is published yet.' : 'The records'}
          </h2>

          {compounds.length === 0 ? (
            <p className="sx-lede mt-6 max-w-[58ch]">
              The index holds them. They are published once reviewed.
            </p>
          ) : (
            <ul className="mt-12 divide-y divide-[var(--sx-line)] border-t border-[var(--sx-line)]">
              {compounds.map((compound) => {
                const combinations = stacksForCompoundWithin(compound.slug, EXPOSED_COMPOUNDS);
                const facts = [
                  compound.humanClaims > 0
                    ? `${String(compound.humanClaims)} ${compound.humanClaims === 1 ? 'statement' : 'statements'} resting on evidence from people`
                    : 'No statement rests on evidence from people',
                  `${String(compound.sources)} ${compound.sources === 1 ? 'source' : 'sources'}`,
                  compound.protocols > 0
                    ? `${String(compound.protocols)} reported ${compound.protocols === 1 ? 'protocol' : 'protocols'}`
                    : null,
                  combinations.length > 0
                    ? `${String(combinations.length)} ${combinations.length === 1 ? 'combination' : 'combinations'}`
                    : null,
                ].filter((f): f is string => f !== null);

                const body = (
                  <>
                    <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1.5">
                      <h3
                        className={`text-xl leading-snug text-[var(--sx-text)] ${compound.exposed ? 'transition-colors group-hover:text-[var(--sx-cyan-soft)]' : ''}`}
                      >
                        {compound.name}
                      </h3>
                      {compound.categoryLabel === null ? null : (
                        <span className="sx-mono text-[0.625rem] tracking-[0.12em] text-[var(--sx-faint)] uppercase">
                          {compound.categoryLabel}
                        </span>
                      )}
                    </div>
                    {compound.shortDescription === null ? null : (
                      <p className="mt-2.5 max-w-[72ch] text-sm leading-relaxed text-[var(--sx-soft)]">
                        {compound.shortDescription}
                      </p>
                    )}
                    <p className="sx-mono mt-3.5 text-[0.625rem] tracking-[0.1em] text-[var(--sx-faint)] uppercase">
                      {facts.join(' · ')}
                    </p>
                    {compound.exposed ? null : (
                      <p className="mt-2.5 max-w-[72ch] text-xs leading-relaxed text-[var(--sx-faint)]">
                        {heldReason(compound.slug) ??
                          'Held in the index. The record is published once it has been reviewed.'}
                      </p>
                    )}
                  </>
                );

                return (
                  <li key={compound.slug}>
                    {compound.exposed ? (
                      <Link
                        href={`/compounds/${compound.slug}`}
                        className="group block py-6 transition-colors hover:bg-[var(--sx-panel)]"
                      >
                        {body}
                      </Link>
                    ) : (
                      <div className="py-6 opacity-80">{body}</div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}

          <p className="mt-12 max-w-[58ch] text-sm leading-relaxed text-[var(--sx-faint)]">
            A record exists because sources exist for it. None of these is a recommendation, and no
            amount appears on this page.
          </p>
        </div>
      </section>
    </article>
  );
}
