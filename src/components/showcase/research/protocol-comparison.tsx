import { hasDistinctWordings, type FieldState } from '@/domain/protocols/field-comparison';
import {
  compareProtocolFields,
  COMPARISON_FIELDS,
  type ComparisonField,
  type ComparisonGroup,
  type ProtocolFieldComparison,
} from '@/domain/protocols/protocol-comparison';
import { compareProtocols } from '@/domain/presentation/protocol-comparison';
import {
  evidenceContextLabel,
  evidenceContextTone,
  fieldStateDetail,
  fieldStateLabel,
  type ContextTone,
} from '@/domain/presentation/protocol-fields';
import type { PractitionerProtocol } from '@/server/public/shapes';

/**
 * Source-reported regimens, side by side, in the showcase's own language.
 *
 * This is the research surface's comparison brought onto the public page. The
 * logic is not reimplemented: the prose summary is `compareProtocols`, the
 * matrix is `compareProtocolFields`, and both are the same functions the
 * research application has always used, with the same tests behind them. What
 * changed is the type, the colour and the shape of the thing on screen.
 *
 * Two rules survive the move intact, because they are the reason the view
 * exists.
 *
 * **Records of different kinds are never compared with each other.** A
 * practitioner handbook's regimen and a trial's dosing schedule are not two
 * opinions about one question. The summary groups them and compares inside
 * each group; the matrix labels every column with the kind of record it is.
 *
 * **Nothing is ranked and nothing is averaged.** There is no recommended
 * column, no consensus row, no ordering by quality. Columns keep the order the
 * records arrive in. Absence is never counted as disagreement: a source that
 * does not state a field is silent, not in conflict.
 */

const GROUP_LABEL: Readonly<Record<ComparisonGroup, string>> = {
  context: 'What it was for, and in whom',
  regimen: 'The regimen, in each source’s words',
  safety: 'Monitoring, cautions and standing',
};

const TONE_CLASS: Readonly<Record<ContextTone, string>> = {
  approved: 'border-[rgb(103_232_249/0.45)] text-[var(--sx-cyan-soft)]',
  human: 'border-[rgb(103_232_249/0.3)] text-[var(--sx-cyan-soft)]',
  preclinical: 'border-[var(--sx-line-strong)] text-[var(--sx-soft)]',
  reported: 'border-[var(--sx-line-strong)] text-[var(--sx-soft)]',
};

const STATE_CLASS: Readonly<Record<FieldState, string>> = {
  difference: 'text-[#fcd34d]',
  variation: 'text-[#fcd34d]',
  agreement: 'text-[var(--sx-cyan-soft)]',
  single: 'text-[var(--sx-faint)]',
  none: 'text-[var(--sx-faint)]',
};

/**
 * The fields a patient-facing depth may compare.
 *
 * Simple mode should never reach this component — the query returns no
 * practitioner protocols — but the boundary is stated here as well, because a
 * comparison that silently gained a dose row would be the worst possible place
 * to discover a wiring mistake.
 */
const NON_DOSING_FIELDS: readonly string[] = ['objective', 'population', 'route', 'regulatory'];

function fieldsFor(simple: boolean): readonly ComparisonField[] {
  return simple ? COMPARISON_FIELDS.filter((f) => NON_DOSING_FIELDS.includes(f.key)) : COMPARISON_FIELDS;
}

function ContextBadge({ protocol }: { protocol: PractitionerProtocol }) {
  const label = evidenceContextLabel(protocol.evidenceTypeLabel);
  const tone = evidenceContextTone(protocol.evidenceTypeLabel);
  return (
    <span
      className={`sx-mono inline-flex rounded-full border px-3 py-1 text-[0.5625rem] tracking-[0.12em] uppercase ${TONE_CLASS[tone]}`}
    >
      {label}
    </span>
  );
}

function sourceOf(protocol: PractitionerProtocol): string {
  const first = protocol.sources[0];
  if (first === undefined) return 'Source not recorded';
  return first.authors[0] ?? first.sourceTitle;
}

/** The index of a wording, never a rank: A is not better than B. */
function WordingTag({ letter }: { letter: string }) {
  return (
    <span className="sx-mono mr-2 inline-flex h-4 min-w-4 items-center justify-center rounded-sm border border-[rgb(252_211_77/0.4)] px-1 align-[1px] text-[0.5625rem] text-[#fcd34d]">
      {letter}
    </span>
  );
}

function Cell({
  comparison,
  index,
}: {
  comparison: ProtocolFieldComparison;
  index: number;
}) {
  const cell = comparison.cells[index];
  if (cell === undefined) return <span className="text-[var(--sx-faint)]">&mdash;</span>;
  if (cell.state === 'not_reported') {
    return (
      <span className="text-sm leading-relaxed text-[var(--sx-faint)] italic">
        {cell.note ?? 'Not specified by the source'}
      </span>
    );
  }
  const show = hasDistinctWordings(comparison.state) && cell.wording !== null;
  const letter = cell.wording === null ? '' : (comparison.wordings[cell.wording]?.letter ?? '');
  return (
    <span className="text-sm leading-relaxed text-[var(--sx-text)]">
      {show && letter !== '' ? <WordingTag letter={letter} /> : null}
      {cell.value}
    </span>
  );
}

function Legend() {
  return (
    <div className="mt-10 rounded-2xl border border-[var(--sx-line)] bg-[var(--sx-panel)] p-6 text-sm leading-relaxed text-[var(--sx-soft)]">
      <p className="sx-mono text-[0.625rem] tracking-[0.13em] text-[var(--sx-faint)] uppercase">
        How to read this
      </p>
      <ul className="mt-4 space-y-2.5">
        <li>
          <span className="text-[var(--sx-cyan-soft)]">Agreement</span> means two or more sources
          state the field and state it alike.
        </li>
        <li>
          <span className="text-[#fcd34d]">Difference between sources</span> means two or more
          sources state it and disagree.
        </li>
        <li>
          <span className="text-[#fcd34d]">Within-source variation</span> means one source gives
          more than one answer, for more than one purpose. Real, and not a contradiction between
          sources.
        </li>
        <li>
          <span className="text-[var(--sx-faint)]">Reported by one source only</span> means there
          is nothing to compare it with.
        </li>
        <li>
          A source that does not state a field is silent, not in conflict. Silence is never
          counted as a disagreement.
        </li>
      </ul>
      <p className="mt-5 text-[var(--sx-faint)]">
        Letters mark distinct wordings in the order they appear. A is not better than B. Nothing is
        converted: &ldquo;twice daily&rdquo; and &ldquo;every 12 hours&rdquo; stay two wordings,
        because deciding they are one is a scientific judgement and a converter that made it could
        hide a real difference.
      </p>
    </div>
  );
}

/** The prose summary: what the records agree on, differ on, and leave unsaid. */
function Summary({
  protocols,
  simple,
}: {
  protocols: readonly PractitionerProtocol[];
  simple: boolean;
}) {
  const comparison = compareProtocols(protocols, { includeDosing: !simple });
  const columns = [
    { key: 'agree', title: 'Agreed', points: comparison.agree },
    { key: 'differ', title: 'Differ', points: comparison.differ },
    { key: 'unknown', title: 'Unstated', points: comparison.unknown },
  ] as const;

  return (
    <div className="mt-12 grid gap-8 lg:grid-cols-3">
      {columns.map((column) => (
        <div key={column.key}>
          <h3 className="sx-mono text-[0.6875rem] tracking-[0.14em] text-[var(--sx-faint)] uppercase">
            {column.title} · {column.points.length}
          </h3>
          {column.points.length === 0 ? (
            <p className="mt-5 text-sm leading-relaxed text-[var(--sx-faint)]">Nothing here.</p>
          ) : (
            <ul className="mt-5 space-y-4 border-t border-[var(--sx-line)] pt-5">
              {column.points.map((point) => (
                <li key={point.key} className="text-sm leading-relaxed text-[var(--sx-soft)]">
                  {/* The group is the guard rail: a practitioner handbook and a
                      trial are never pooled into one statement, so every point
                      says which kind of record it is about. */}
                  <span className="sx-mono block text-[0.5625rem] tracking-[0.12em] text-[var(--sx-faint)] uppercase">
                    {point.groupLabel}
                  </span>
                  <span className="mt-1.5 block">{point.text}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      ))}
    </div>
  );
}

export function ProtocolComparison({
  protocols,
  simple,
}: {
  protocols: readonly PractitionerProtocol[];
  simple: boolean;
}) {
  // A comparison of one record is not a comparison. Below two, the cards above
  // already say everything this section would.
  if (protocols.length < 2) return null;

  const fields = fieldsFor(simple);
  const comparisons = compareProtocolFields(protocols, fields);
  const byGroup = new Map<ComparisonGroup, ProtocolFieldComparison[]>();
  for (const comparison of comparisons) {
    const group = byGroup.get(comparison.field.group);
    if (group === undefined) byGroup.set(comparison.field.group, [comparison]);
    else group.push(comparison);
  }
  const differences = comparisons.filter((c) => c.state === 'difference').length;

  return (
    <section className="sx-section" aria-labelledby="comparison-title">
      <div className="sx-wrap">
        <p className="sx-kicker">Comparison</p>
        <h2 id="comparison-title" className="sx-h2 mt-5">
          What the sources agree on, and <span className="sx-glow-text">where they part.</span>
        </h2>
        <p className="sx-lede mt-6 max-w-[58ch]">
          {protocols.length} reported regimens, read across rather than down.{' '}
          {differences === 0
            ? 'No field is reported differently by two sources.'
            : `${String(differences)} ${differences === 1 ? 'field is' : 'fields are'} reported differently by two or more sources.`}{' '}
          Records of different kinds are compared only with their own kind, and nothing here is
          averaged into a single answer.
        </p>

        <Summary protocols={protocols} simple={simple} />

        <div className="mt-14 overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <caption className="sr-only">
              Source-reported regimens compared field by field. Columns are in the order the
              records arrive in and carry no ranking.
            </caption>
            <thead>
              <tr className="border-b border-[var(--sx-line-strong)] align-bottom">
                <th scope="col" className="w-48 min-w-40 pr-6 pb-5">
                  <span className="sx-mono text-[0.625rem] font-normal tracking-[0.13em] text-[var(--sx-faint)] uppercase">
                    Field
                  </span>
                </th>
                {protocols.map((p, i) => (
                  <th key={p.id} scope="col" className="min-w-56 pr-6 pb-5 align-bottom">
                    <span className="sx-mono block text-[0.625rem] font-normal tracking-[0.13em] text-[var(--sx-faint)] uppercase">
                      {i + 1}
                    </span>
                    <span className="mt-2 block text-sm leading-snug font-normal text-[var(--sx-text)]">
                      {sourceOf(p)}
                    </span>
                    <span className="mt-2.5 block">
                      <ContextBadge protocol={p} />
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            {[...byGroup.entries()].map(([group, rows]) => (
              <tbody key={group}>
                <tr>
                  <th
                    scope="colgroup"
                    colSpan={protocols.length + 1}
                    className="pt-9 pb-3 text-left"
                  >
                    <span className="sx-mono text-[0.625rem] font-normal tracking-[0.13em] text-[var(--sx-faint)] uppercase">
                      {GROUP_LABEL[group]}
                    </span>
                  </th>
                </tr>
                {rows.map((comparison) => {
                  const detail = fieldStateDetail(comparison);
                  return (
                    <tr
                      key={comparison.field.key}
                      className="border-t border-[var(--sx-line)] align-top"
                      data-field-state={comparison.state}
                    >
                      <th scope="row" className="py-5 pr-6 text-left">
                        <span className="block text-sm leading-snug font-normal text-[var(--sx-text)]">
                          {comparison.field.label}
                        </span>
                        <span
                          className={`mt-2 block text-xs leading-relaxed ${STATE_CLASS[comparison.state]}`}
                        >
                          {fieldStateLabel(comparison)}
                        </span>
                        {detail === null ? null : (
                          <span className="mt-1 block text-xs leading-relaxed text-[var(--sx-faint)]">
                            {detail}
                          </span>
                        )}
                      </th>
                      {protocols.map((p, i) => (
                        <td key={p.id} className="py-5 pr-6">
                          <Cell comparison={comparison} index={i} />
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            ))}
          </table>
        </div>

        <Legend />
      </div>
    </section>
  );
}
