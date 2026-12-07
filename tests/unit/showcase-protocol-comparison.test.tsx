/**
 * The protocol comparison on the public page.
 *
 * The logic is the research surface's, unchanged: `compareProtocols` for the
 * prose, `compareProtocolFields` for the matrix, both already covered by their
 * own tests. What is under test here is that bringing them onto the showcase
 * did not lose the two rules they exist to keep.
 *
 * Records of different kinds are never pooled into one statement: a handbook's
 * regimen and a trial's dosing schedule are not two opinions about the same
 * question, and every point in the summary says which kind it is about.
 *
 * Nothing is ranked and silence is not disagreement: columns keep the order
 * the records arrive in, wording letters are an index and not a score, and a
 * source that does not state a field reads as silent.
 */
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { ProtocolComparison } from '@/components/showcase/research/protocol-comparison';
import type { Citation, PractitionerProtocol } from '@/server/public/shapes';

const text = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

function citation(key: string, author: string): Citation {
  return {
    sourceId: `id-${key}`,
    sourceKey: key,
    sourceTitle: `Title of ${key}`,
    sourceTypeLabel: 'Practitioner handbook',
    authors: [author],
    year: 2022,
    locatorText: null,
    printedPage: null,
    filePage: null,
    doi: null,
    canonicalUrl: null,
    isCitable: true,
  };
}

function protocol(
  key: string,
  human: boolean,
  fields: Partial<PractitionerProtocol> = {},
): PractitionerProtocol {
  return {
    id: key,
    protocolKey: key,
    objectiveContext: 'General use.',
    populationModel: null,
    routeName: 'Subcutaneous',
    regulatoryContext: null,
    evidenceTypeLabel: human ? 'Randomised human trial' : 'Practitioner reference',
    isHumanEvidence: human,
    hasMonitoringGuidance: false,
    hasSafetyGuidance: false,
    sources: [citation(`SRC-${key}`, `Author ${key}`)],
    formulation: null,
    amountReported: '500',
    amountUnit: 'mcg',
    frequencyText: 'Daily',
    timingText: null,
    durationText: null,
    cycleText: null,
    combinationsText: null,
    titrationText: null,
    monitoringText: null,
    contraindicationsText: null,
    safetyNotes: null,
    adverseEventsText: null,
    outcomeContext: null,
    ...fields,
  };
}

const render = (protocols: readonly PractitionerProtocol[], simple = false) =>
  text(renderToStaticMarkup(<ProtocolComparison protocols={protocols} simple={simple} />));

describe('the protocol comparison on the public page', () => {
  it('renders nothing for a single record, because one record is not a comparison', () => {
    expect(renderToStaticMarkup(<ProtocolComparison protocols={[protocol('A', false)]} simple={false} />)).toBe('');
    expect(renderToStaticMarkup(<ProtocolComparison protocols={[]} simple={false} />)).toBe('');
  });

  it('never pools a trial regimen with a handbook regimen', () => {
    const out = render([
      protocol('A', false, { amountReported: '500' }),
      protocol('B', true, { amountReported: '900' }),
    ]);
    // Each record is alone in its own kind, so neither group can produce a
    // difference. A pooled comparison would report one.
    expect(out).toContain('Records of people');
    expect(out).toContain('Sources reporting their own practice');
    expect(out).not.toContain('2 different amount values');
  });

  it('compares within a kind when a kind has more than one record', () => {
    const out = render([
      protocol('A', false, { amountReported: '500' }),
      protocol('B', false, { amountReported: '900' }),
    ]);
    expect(out).toContain('Sources reporting their own practice');
    expect(out).toMatch(/2 different amount values|report 2 different amount values/);
  });

  it('always says that no source reports how its regimen was arrived at', () => {
    const out = render([protocol('A', false), protocol('B', false)]);
    expect(out).toContain('No source reports how its regimen was arrived at');
  });

  it('marks a field no source states as silence, not as disagreement', () => {
    const out = render([protocol('A', false), protocol('B', false)]);
    expect(out).toContain('Not reported by any source');
    expect(out).toContain('silent, not in conflict');
  });

  it('labels each column with the kind of record it is, not with a rank', () => {
    const out = render([protocol('A', false), protocol('B', true)]);
    expect(out).toContain('Practitioner handbook');
    expect(out).toContain('Human trial regimen');
    expect(out).not.toMatch(/recommended|best|strongest column/i);
  });

  it('says a wording letter is an index rather than a score', () => {
    const out = render([
      protocol('A', false, { frequencyText: 'Daily' }),
      protocol('B', false, { frequencyText: 'Twice daily' }),
    ]);
    expect(out).toContain('A is not better than B');
    expect(out).toContain('Difference between sources');
  });

  it('converts nothing, and says so', () => {
    const out = render([protocol('A', false), protocol('B', false)]);
    expect(out).toContain('twice daily');
    expect(out).toContain('every 12 hours');
    expect(out).toContain('stay two wordings');
  });

  it('compares no dose-bearing field at simple depth', () => {
    const out = render(
      [protocol('A', false, { amountReported: '500' }), protocol('B', false, { amountReported: '900' })],
      true,
    );
    expect(out).not.toContain('Amount as reported');
    expect(out).not.toContain('Frequency');
    expect(out).not.toMatch(/500\s*mcg|900\s*mcg/);
    // The non-dosing fields still compare.
    expect(out).toContain('Route');
  });
});
