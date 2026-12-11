import Link from 'next/link';
import type { Metadata } from 'next';
import { listQualityRegister, type QualityRegisterEntry } from '@/server/public/queries';
import {
  QUALITY_MOVEMENTS,
  isReadable,
  stateLabel,
  type QualityDimension,
} from '@/domain/quality/dimensions';
import { Readout } from '@/components/showcase/research/compound-profile';

/**
 * What quality means, on the public surface.
 *
 * This area existed for a day in the research application and nowhere a member
 * of the public could reach. Twenty-one topics, sixteen of them carrying
 * source-linked statements, and the face of the site had no route to any of
 * them — so a reader could see what a compound is reported to do and nothing at
 * all about whether the vial contains it.
 *
 * Two rules decide what this page says.
 *
 *  - **The map is structure, the register is truth.** `QUALITY_MOVEMENTS` says
 *    which topic answers which dimension and in what order a reader meets
 *    them. Whether a topic is written is read from the register at render time,
 *    so the map cannot promise more than exists.
 *  - **An empty topic is a finding, not a blank.** Five topics hold no
 *    statement, each because no source for it is held, and each records what is
 *    missing and what would close it. That is worth more to a reader than a
 *    page of general reassurance, so the count is printed and the dimension
 *    says so rather than being quietly dropped from the list.
 */
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Quality and testing',
  description:
    'What each analytical test establishes about a peptide preparation, and what it does not. Twelve dimensions, from a sequence on paper to a vial in a fridge.',
};

function DimensionRow({
  dimension,
  entry,
}: {
  dimension: QualityDimension;
  entry: QualityRegisterEntry | undefined;
}) {
  const readable = isReadable(entry);
  const state = entry === undefined ? null : stateLabel(entry);

  const facts =
    entry === undefined
      ? []
      : [
          entry.claimCount > 0
            ? `${String(entry.claimCount)} cited ${entry.claimCount === 1 ? 'statement' : 'statements'}`
            : 'No statement held',
          entry.gapCount > 0
            ? `${String(entry.gapCount)} open ${entry.gapCount === 1 ? 'question' : 'questions'}`
            : null,
        ].filter((f): f is string => f !== null);

  const inner = (
    <>
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1.5">
        <h3 className="text-lg text-[var(--sx-text)]">{dimension.name}</h3>
        {state === null ? null : (
          <span
            className={`sx-mono text-[0.625rem] tracking-[0.12em] uppercase ${
              state.tone === 'ready' ? 'text-[var(--sx-cyan-soft)]' : 'text-[var(--sx-faint)]'
            }`}
          >
            {state.label}
          </span>
        )}
      </div>
      <p className="mt-2.5 max-w-[68ch] text-sm leading-relaxed text-[var(--sx-soft)]">
        {dimension.question}
      </p>
      {facts.length === 0 ? null : (
        <p className="sx-mono mt-3 text-[0.625rem] tracking-[0.1em] text-[var(--sx-faint)] uppercase">
          {facts.join(' · ')}
        </p>
      )}
      {/*
       * Stated on the row, not behind a link. A topic in this state cannot be
       * published, so it has no page of its own to open — the first version of
       * this row said the topic "records what is missing", which was true of
       * the record and a dead end for the reader, who would have met a 404.
       * The sentences come through the register instead, which serves every
       * topic whether published or not.
       */}
      {readable ? null : (
        <div className="mt-3 max-w-[68ch] border-l-2 border-[var(--sx-line-strong)] pl-4">
          {entry === undefined ? (
            <p className="text-xs leading-relaxed text-[var(--sx-faint)]">
              This dimension has no topic in the register yet.
            </p>
          ) : entry.notYetRecorded === null ? (
            <p className="text-xs leading-relaxed text-[var(--sx-faint)]">
              No source for this is held, so the index holds no statement about it.
            </p>
          ) : (
            <>
              <p className="text-xs leading-relaxed text-[var(--sx-soft)]">
                {entry.notYetRecorded.statement}
              </p>
              <p className="mt-2 text-xs leading-relaxed text-[var(--sx-faint)]">
                What would close it: {entry.notYetRecorded.whatWouldResolveIt}
              </p>
            </>
          )}
        </div>
      )}
      {dimension.withinTopic && readable ? (
        <p className="mt-2.5 text-xs leading-relaxed text-[var(--sx-faint)]">
          Covered inside another topic rather than on a page of its own.
        </p>
      ) : null}
    </>
  );

  return (
    <li className="py-7">
      {readable ? (
        <Link
          href={`/research/quality/${dimension.topicSlug}`}
          className="group block transition-colors"
        >
          <div className="group-hover:[&_h3]:text-[var(--sx-cyan-soft)]">{inner}</div>
        </Link>
      ) : (
        inner
      )}
    </li>
  );
}

/**
 * A register topic the reading map does not reach.
 *
 * The map is twelve dimensions over ten topics; the register holds
 * twenty-one. The other eleven were not on this page at all, which made the
 * count in the hero describe a register the reader could not see — and hid
 * every one of the five topics that record holding nothing, since none of
 * those is a mapped dimension.
 */
function RegisterRow({ entry }: { entry: QualityRegisterEntry }) {
  const readable = isReadable(entry);
  const state = stateLabel(entry);

  const facts = [
    entry.claimCount > 0
      ? `${String(entry.claimCount)} cited ${entry.claimCount === 1 ? 'statement' : 'statements'}`
      : 'No statement held',
    entry.gapCount > 0
      ? `${String(entry.gapCount)} open ${entry.gapCount === 1 ? 'question' : 'questions'}`
      : null,
  ].filter((f): f is string => f !== null);

  const inner = (
    <>
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1.5">
        <h3 className="text-lg text-[var(--sx-text)]">{entry.name}</h3>
        <span
          className={`sx-mono text-[0.625rem] tracking-[0.12em] uppercase ${
            state.tone === 'ready' ? 'text-[var(--sx-cyan-soft)]' : 'text-[var(--sx-faint)]'
          }`}
        >
          {state.label}
        </span>
      </div>
      <p className="sx-mono mt-2.5 text-[0.625rem] tracking-[0.1em] text-[var(--sx-faint)] uppercase">
        {facts.join(' · ')}
      </p>
      {readable || entry.notYetRecorded === null ? null : (
        <div className="mt-3 max-w-[68ch] border-l-2 border-[var(--sx-line-strong)] pl-4">
          <p className="text-xs leading-relaxed text-[var(--sx-soft)]">
            {entry.notYetRecorded.statement}
          </p>
          <p className="mt-2 text-xs leading-relaxed text-[var(--sx-faint)]">
            What would close it: {entry.notYetRecorded.whatWouldResolveIt}
          </p>
        </div>
      )}
      {readable || entry.notYetRecorded !== null ? null : (
        <p className="mt-3 max-w-[68ch] text-xs leading-relaxed text-[var(--sx-faint)]">
          No source for this is held, so the index holds no statement about it.
        </p>
      )}
    </>
  );

  return (
    <li className="py-7">
      {readable ? (
        <Link href={`/research/quality/${entry.slug}`} className="group block transition-colors">
          <div className="group-hover:[&_h3]:text-[var(--sx-cyan-soft)]">{inner}</div>
        </Link>
      ) : (
        inner
      )}
    </li>
  );
}

export default async function QualityIndexRoute() {
  const register = await listQualityRegister();
  const bySlug = new Map(register.map((entry) => [entry.slug, entry]));

  const mapped = new Set(
    QUALITY_MOVEMENTS.flatMap((movement) => movement.dimensions.map((d) => d.topicSlug)),
  );
  const rest = register.filter((entry) => !mapped.has(entry.slug));

  const claims = register.reduce((n, entry) => n + entry.claimCount, 0);
  const gaps = register.reduce((n, entry) => n + entry.gapCount, 0);
  const written = register.filter((entry) => entry.claimCount > 0).length;
  const empty = register.length - written;

  return (
    <article className="bg-[var(--sx-bg)] pb-24">
      <section className="relative overflow-hidden pt-28 pb-14 sm:pt-32">
        <div className="sx-grid-bg" aria-hidden="true" />
        <div className="sx-wrap relative">
          <p className="sx-kicker">Quality and testing</p>
          <h1 className="sx-display mt-5 text-[var(--sx-text)]">
            What a test <span className="sx-glow-text">actually establishes.</span>
          </h1>
          <p className="sx-lede mt-7 max-w-[62ch]">
            A certificate of analysis is a set of claims about one batch, made by whoever paid for
            the testing. These topics are what each of those tests can establish about a peptide
            preparation, and what it cannot, under the same rules as every other record here: a
            statement is cited to a page, and what the sources do not settle is written down.
          </p>

          {register.length === 0 ? null : (
            <dl className="mt-12 grid grid-cols-2 gap-x-6 gap-y-9 lg:grid-cols-4">
              <Readout value={String(register.length)} label="Topics in the register" />
              <Readout
                value={String(written)}
                label="Carrying cited statements"
                detail={
                  empty === 0
                    ? 'All of them'
                    : `${String(empty)} hold none, and each says what would close it`
                }
              />
              <Readout value={String(claims)} label="Cited statements" />
              <Readout value={String(gaps)} label="Open questions recorded" />
            </dl>
          )}
        </div>
      </section>

      <div className="sx-divider" aria-hidden="true" />

      <section className="sx-section" aria-labelledby="map-title">
        <div className="sx-wrap">
          <h2 id="map-title" className="sx-h2">
            {register.length === 0 ? 'Nothing is published here yet.' : 'Sequence to vial'}
          </h2>

          {register.length === 0 ? (
            <p className="sx-lede mt-6 max-w-[58ch]">
              The index holds the register. A topic appears here once it carries a statement or has
              been published, like every other record.
            </p>
          ) : (
            <>
              <p className="mt-6 max-w-[62ch] text-sm leading-relaxed text-[var(--sx-faint)]">
                Twelve dimensions, in the order a preparation meets them. Each line is the question
                the dimension asks, never an answer: what a topic establishes is on the topic page,
                from its statements.
              </p>

              <div className="mt-14 space-y-16">
                {QUALITY_MOVEMENTS.map((movement) => (
                  <section key={movement.key} aria-labelledby={`movement-${movement.key}`}>
                    <h3
                      id={`movement-${movement.key}`}
                      className="sx-mono text-[0.6875rem] tracking-[0.14em] text-[var(--sx-cyan-soft)] uppercase"
                    >
                      {movement.title}
                    </h3>
                    <p className="mt-3 max-w-[58ch] leading-relaxed text-[var(--sx-soft)]">
                      {movement.line}
                    </p>
                    <ul className="mt-6 divide-y divide-[var(--sx-line)] border-t border-[var(--sx-line)]">
                      {movement.dimensions.map((dimension) => (
                        <DimensionRow
                          key={dimension.key}
                          dimension={dimension}
                          entry={bySlug.get(dimension.topicSlug)}
                        />
                      ))}
                    </ul>
                  </section>
                ))}
              </div>
            </>
          )}
        </div>
      </section>

      {rest.length === 0 ? null : (
        <>
          <div className="sx-divider" aria-hidden="true" />
          <section className="sx-section" aria-labelledby="rest-title">
            <div className="sx-wrap">
              <h2 id="rest-title" className="sx-h2">
                The rest of <span className="sx-glow-text">the register.</span>
              </h2>
              <p className="mt-6 max-w-[62ch] text-sm leading-relaxed text-[var(--sx-faint)]">
                The twelve dimensions above are a route through the register, not the whole of it.
                These are the remaining topics, in the register&rsquo;s own order, including the
                ones this index holds nothing on — each of which says what is missing and what
                would close it, because a reader deciding what to trust is better served by that
                than by a page they never knew existed.
              </p>
              <ul className="mt-12 divide-y divide-[var(--sx-line)] border-t border-[var(--sx-line)]">
                {rest.map((entry) => (
                  <RegisterRow key={entry.slug} entry={entry} />
                ))}
              </ul>
            </div>
          </section>
        </>
      )}
    </article>
  );
}
