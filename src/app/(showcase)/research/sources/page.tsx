import type { Metadata } from 'next';
import Link from 'next/link';
import { listSources, type PublicSource } from '@/server/public/queries';

/**
 * The source register.
 *
 * Every work this index has registered, grouped by what kind of thing it is,
 * because that is the distinction a reader weighing a statement needs first: a
 * practitioner handbook and a randomised trial are not two opinions about the
 * same question.
 *
 * The register is a list of records, never a library. No source file is served
 * from here and none ever will be.
 */
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Sources',
  description:
    'Every work The Tides Index has registered, what each can support, and how far each has been checked.',
};

/** Reading order: what carries most weight about people, first. */
const TYPE_ORDER: readonly string[] = [
  'regulatory_label',
  'clinical_trial_registry',
  'primary_journal_article',
  'systematic_review_meta_analysis',
  'regulatory_guidance',
  'compendial_standard',
  'academic_textbook',
  'academic_methods_reference',
  'practitioner_handbook',
  'expert_interview',
  'conference_presentation',
  'manufacturer_quality_document',
  'community_experiential',
  'other',
];

/** Same figure treatment the compound profile uses, so the two read as one product. */
function Readout({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex flex-col border-t border-[rgb(165_243_252/0.16)] pt-5">
      <dt className="order-2 mt-2.5 text-sm font-medium text-[var(--sx-soft)]">{label}</dt>
      <dd className="order-1">
        <span className="sx-stat-value block text-[var(--sx-text)]">{value}</span>
      </dd>
    </div>
  );
}

function groupByType(sources: readonly PublicSource[]): [string, PublicSource[]][] {
  const groups = new Map<string, PublicSource[]>();
  for (const source of sources) {
    groups.set(source.sourceTypeKey, [...(groups.get(source.sourceTypeKey) ?? []), source]);
  }
  return [...groups.entries()].sort(([a], [b]) => {
    const ai = TYPE_ORDER.indexOf(a);
    const bi = TYPE_ORDER.indexOf(b);
    return (ai === -1 ? TYPE_ORDER.length : ai) - (bi === -1 ? TYPE_ORDER.length : bi);
  });
}

export default async function SourcesRoute() {
  const sources = await listSources();
  const groups = groupByType(sources);
  const cited = sources.filter((s) => s.citedByCount > 0).length;

  return (
    <article className="bg-[var(--sx-bg)] pb-24">
      <section className="relative overflow-hidden pt-28 pb-14 sm:pt-32">
        <div className="sx-grid-bg" aria-hidden="true" />
        <div className="sx-wrap relative">
          <p className="sx-kicker">The register</p>
          <h1 className="sx-display mt-5 text-[var(--sx-text)]">Sources</h1>
          <p className="sx-lede mt-7 max-w-[58ch]">
            Every work this index has registered, and what each one can be asked to support.
            Follow any statement on the site and it ends here.
          </p>

          <dl className="mt-12 grid grid-cols-2 gap-x-6 gap-y-9 lg:grid-cols-3">
            <Readout value={sources.length} label="Registered sources" />
            <Readout value={cited} label="Carrying a published statement" />
            <Readout value={groups.length} label="Kinds of source" />
          </dl>
        </div>
      </section>

      <div className="sx-divider" aria-hidden="true" />

      {groups.map(([typeKey, group]) => (
        <section key={typeKey} className="sx-section" aria-labelledby={`type-${typeKey}`}>
          <div className="sx-wrap">
            <h2
              id={`type-${typeKey}`}
              className="sx-mono text-[0.6875rem] tracking-[0.14em] text-[var(--sx-faint)] uppercase"
            >
              {group[0]?.sourceTypeLabel ?? typeKey} ({group.length})
            </h2>
            <ul className="mt-6 divide-y divide-[var(--sx-line)] border-t border-[var(--sx-line)]">
              {group.map((source) => (
                <li key={source.sourceKey}>
                  <Link
                    href={`/research/sources/${source.sourceKey}`}
                    className="group block py-5 transition-colors hover:bg-[var(--sx-panel)]"
                  >
                    <p className="text-[var(--sx-text)] transition-colors group-hover:text-[var(--sx-cyan-soft)]">
                      {source.title}
                    </p>
                    <p className="mt-1.5 text-sm text-[var(--sx-faint)]">
                      <span className="sx-mono">{source.sourceKey}</span>
                      {source.authors[0] === undefined ? '' : ` · ${source.authors[0]}`}
                      {source.year === null ? '' : ` · ${String(source.year)}`}
                      {source.citedByCount === 0
                        ? ''
                        : ` · ${String(source.citedByCount)} published ${source.citedByCount === 1 ? 'statement' : 'statements'}`}
                      {source.isCitable ? '' : ' · not citable'}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ))}
    </article>
  );
}
