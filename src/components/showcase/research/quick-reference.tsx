import {
  buildCompoundOverview,
  type AgreementItem,
  type CompoundOverview,
  type DifferenceItem,
  type KeyGapItem,
  type OverviewList,
  type SingleItem,
  type VariationItem,
} from '@/domain/protocols/compound-overview';
import { evidenceContextLabel } from '@/domain/presentation/protocol-fields';
import type { PractitionerProtocol } from '@/server/public/shapes';

/**
 * The practitioner quick reference, on the web.
 *
 * It already existed in print: each compound in the Protocol Quick Reference
 * opens with a one-page overview built by
 * `@/domain/protocols/compound-overview`, which selects and counts but never
 * computes a value, never draws a range and never singles out a regimen. The
 * web page had the regimens and the full comparison and nothing in front of
 * them, so a clinician arriving with a question had to read nine cards to
 * learn that two of them disagree about the route.
 *
 * This is that overview, rendered. The same builder, the same caps, the same
 * fitting rule: what a cap leaves out is still named, so a field is never
 * silently missing — its detail is in the comparison immediately below.
 *
 * Practitioner depth only. Most of what it summarises is a dose.
 */

function Head({ children, count }: { children: React.ReactNode; count?: number }) {
  return (
    <h3 className="sx-mono text-[0.625rem] tracking-[0.13em] text-[var(--sx-faint)] uppercase">
      {children}
      {count === undefined ? '' : ` · ${String(count)}`}
    </h3>
  );
}

/** What a cap left out, named rather than dropped. */
function Omitted<T>({ list }: { list: OverviewList<T> }) {
  if (list.omitted.length === 0) return null;
  return (
    <li className="text-sm leading-relaxed text-[var(--sx-faint)]">
      and {list.omitted.length} more: {list.omitted.join(' · ')}
    </li>
  );
}

function Block({
  title,
  count,
  children,
}: {
  title: string;
  count: number;
  children: React.ReactNode;
}) {
  if (count === 0) return null;
  return (
    <div>
      <Head count={count}>{title}</Head>
      <ul className="mt-4 space-y-2.5 border-t border-[var(--sx-line)] pt-4">{children}</ul>
    </div>
  );
}

function Agreement({ item }: { item: AgreementItem }) {
  return (
    <li className="text-sm leading-relaxed text-[var(--sx-soft)]">
      <span className="text-[var(--sx-text)]">{item.comparison.field.label}</span>
      {': '}
      {item.wording}
      {item.withinSource === null ? null : (
        <span className="text-[var(--sx-faint)]">
          {' '}
          — all from {item.withinSource}, so not an agreement between sources
        </span>
      )}
    </li>
  );
}

function Difference({ item }: { item: DifferenceItem }) {
  return (
    <li className="text-sm leading-relaxed text-[var(--sx-soft)]">
      <span className="text-[#fcd34d]">{item.comparison.field.label}</span>
      {': '}
      {item.wordingCount} wordings across {new Set(item.sourceKeys).size} sources
      {item.variesWithin.length === 0 ? null : (
        <span className="text-[var(--sx-faint)]">
          {' '}
          · also varies within {item.variesWithin.join(', ')}
        </span>
      )}
    </li>
  );
}

function Variation({ item }: { item: VariationItem }) {
  return (
    <li className="text-sm leading-relaxed text-[var(--sx-soft)]">
      <span className="text-[var(--sx-text)]">{item.comparison.field.label}</span>
      {': '}
      {item.wordingCount} wordings, all from {item.sourceKey}
    </li>
  );
}

function Single({ item }: { item: SingleItem }) {
  return (
    <li className="text-sm leading-relaxed text-[var(--sx-soft)]">
      <span className="text-[var(--sx-text)]">{item.comparison.field.label}</span>
      {': '}
      {item.sourceKey ?? 'one regimen'} only
    </li>
  );
}

function KeyGap({ item }: { item: KeyGapItem }) {
  return (
    <li className="text-sm leading-relaxed text-[var(--sx-soft)]">
      <span className="text-[var(--sx-text)]">{item.comparison.field.label}</span>
      {': '}
      not stated by {item.notReportedCount} of {item.total}
    </li>
  );
}

function Overview({ overview }: { overview: CompoundOverview }) {
  return (
    <>
      <div className="grid gap-8 lg:grid-cols-2">
        <div>
          <Head count={overview.sources.total}>Sources</Head>
          <ul className="mt-4 space-y-2.5 border-t border-[var(--sx-line)] pt-4">
            {overview.sources.shown.map((source) => (
              <li
                key={source.sourceKey}
                className="text-sm leading-relaxed text-[var(--sx-soft)]"
              >
                <span className="text-[var(--sx-text)]">{source.title ?? source.sourceKey}</span>
                <span className="text-[var(--sx-faint)]">
                  {' '}
                  — {source.kinds.join(', ')} · {source.columns.length}{' '}
                  {source.columns.length === 1 ? 'regimen' : 'regimens'}
                </span>
              </li>
            ))}
            <Omitted list={overview.sources} />
          </ul>
        </div>
        <div>
          <Head count={overview.routes.length}>Routes</Head>
          <ul className="mt-4 space-y-2.5 border-t border-[var(--sx-line)] pt-4">
            {overview.routes.map((route) => (
              <li key={route.route} className="text-sm leading-relaxed text-[var(--sx-soft)]">
                <span className="text-[var(--sx-text)]">{route.route}</span>
                <span className="text-[var(--sx-faint)]">
                  {' '}
                  — {route.columns.length}{' '}
                  {route.columns.length === 1 ? 'regimen' : 'regimens'}
                </span>
              </li>
            ))}
            {overview.routeNotReportedColumns.length === 0 ? null : (
              <li className="text-sm leading-relaxed text-[var(--sx-faint)]">
                {overview.routeNotReportedColumns.length}{' '}
                {overview.routeNotReportedColumns.length === 1 ? 'regimen states' : 'regimens state'}{' '}
                no route
              </li>
            )}
          </ul>
        </div>
      </div>

      {overview.compared ? (
        <div className="mt-10 grid gap-8 lg:grid-cols-2">
          <Block title="Differ between sources" count={overview.difference.total}>
            {overview.difference.shown.map((item) => (
              <Difference key={item.comparison.field.key} item={item} />
            ))}
            <Omitted list={overview.difference} />
          </Block>
          <Block title="Agreed" count={overview.agreement.total}>
            {overview.agreement.shown.map((item) => (
              <Agreement key={item.comparison.field.key} item={item} />
            ))}
            <Omitted list={overview.agreement} />
          </Block>
          <Block title="Varies within one source" count={overview.variation.total}>
            {overview.variation.shown.map((item) => (
              <Variation key={item.comparison.field.key} item={item} />
            ))}
            <Omitted list={overview.variation} />
          </Block>
          <Block title="Reported by one source only" count={overview.single.total}>
            {overview.single.shown.map((item) => (
              <Single key={item.comparison.field.key} item={item} />
            ))}
            <Omitted list={overview.single} />
          </Block>
          <Block title="Key fields some leave unstated" count={overview.keyGaps.total}>
            {overview.keyGaps.shown.map((item) => (
              <KeyGap key={item.comparison.field.key} item={item} />
            ))}
            <Omitted list={overview.keyGaps} />
          </Block>
          {overview.notReportedByAny.length === 0 ? null : (
            <div>
              <Head count={overview.notReportedByAny.length}>Reported by nobody</Head>
              <p className="mt-4 border-t border-[var(--sx-line)] pt-4 text-sm leading-relaxed text-[var(--sx-soft)]">
                {overview.notReportedByAny.join(' · ')}
              </p>
            </div>
          )}
        </div>
      ) : null}
    </>
  );
}

export function QuickReference({
  protocols,
  simple,
}: {
  protocols: readonly PractitionerProtocol[];
  simple: boolean;
}) {
  // Practitioner depth only: most of what the overview summarises is a dose.
  if (simple || protocols.length === 0) return null;

  const overview = buildCompoundOverview(protocols, (p) =>
    evidenceContextLabel((p as PractitionerProtocol).evidenceTypeLabel),
  );

  return (
    <div className="mt-12 rounded-3xl border border-[var(--sx-line)] bg-[var(--sx-panel)] p-7 sm:p-9">
      <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2">
        <p className="sx-mono text-[0.6875rem] tracking-[0.14em] text-[var(--sx-text)] uppercase">
          Quick reference
        </p>
        <p className="sx-mono text-[0.625rem] tracking-[0.13em] text-[var(--sx-faint)] uppercase">
          {overview.regimenCount} {overview.regimenCount === 1 ? 'regimen' : 'regimens'} ·{' '}
          {overview.sourceCount} {overview.sourceCount === 1 ? 'source' : 'sources'}
        </p>
      </div>
      <p className="mt-5 max-w-[62ch] text-sm leading-relaxed text-[var(--sx-soft)]">
        {overview.compared
          ? 'What the regimens below share, where they part, and what none of them states. Counted from the records, never averaged, and no regimen is singled out.'
          : 'One regimen is held, so there is nothing to compare it with. The source and route are listed; the regimen itself is below.'}
      </p>
      <div className="mt-9">
        <Overview overview={overview} />
      </div>
    </div>
  );
}
