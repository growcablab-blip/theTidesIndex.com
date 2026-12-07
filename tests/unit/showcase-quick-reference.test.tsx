/**
 * The practitioner quick reference on the compound page.
 *
 * It renders `buildCompoundOverview`, the same builder the printed Protocol
 * Quick Reference opens each compound with. The builder is covered by its own
 * tests; what is under test here is the contract the summary makes with a
 * reader.
 *
 * It selects and counts. It never averages, never draws a range, never singles
 * out a regimen, and what a cap leaves out is named rather than dropped — a
 * field silently missing from a summary is worse than no summary.
 *
 * And it is practitioner depth only, because most of what it summarises is a
 * dose.
 */
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { QuickReference } from '@/components/showcase/research/quick-reference';
import type { Citation, PractitionerProtocol } from '@/server/public/shapes';

const text = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

function citation(key: string): Citation {
  return {
    sourceId: `id-${key}`,
    sourceKey: key,
    sourceTitle: `Title of ${key}`,
    sourceTypeLabel: 'Practitioner handbook',
    authors: ['Fixture A'],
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
  sourceKey: string,
  fields: Partial<PractitionerProtocol> = {},
): PractitionerProtocol {
  return {
    id: key,
    protocolKey: key,
    objectiveContext: 'General use.',
    populationModel: null,
    routeName: 'Subcutaneous',
    regulatoryContext: null,
    evidenceTypeLabel: 'Practitioner reference',
    isHumanEvidence: false,
    hasMonitoringGuidance: false,
    hasSafetyGuidance: false,
    sources: [citation(sourceKey)],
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
  text(renderToStaticMarkup(<QuickReference protocols={protocols} simple={simple} />));

describe('the quick reference', () => {
  it('renders nothing at simple depth, whatever it is handed', () => {
    expect(
      renderToStaticMarkup(
        <QuickReference protocols={[protocol('A', 'SRC-001')]} simple={true} />,
      ),
    ).toBe('');
  });

  it('renders nothing when no regimen is held', () => {
    expect(renderToStaticMarkup(<QuickReference protocols={[]} simple={false} />)).toBe('');
  });

  it('counts the regimens and the sources behind them', () => {
    const out = render([
      protocol('A', 'SRC-001'),
      protocol('B', 'SRC-001'),
      protocol('C', 'SRC-002'),
    ]);
    expect(out).toContain('3 regimens');
    expect(out).toContain('2 sources');
  });

  it('says plainly that one regimen cannot be compared', () => {
    const out = render([protocol('A', 'SRC-001')]);
    expect(out).toContain('nothing to compare it with');
    expect(out).not.toContain('Differ between sources');
  });

  it('counts a difference without printing a value or a range', () => {
    const out = render([
      protocol('A', 'SRC-001', { amountReported: '500' }),
      protocol('B', 'SRC-002', { amountReported: '900' }),
    ]);
    expect(out).toContain('Differ between sources');
    expect(out).toContain('2 wordings across 2 sources');
    // The summary counts; it does not quote the differing values, and it
    // certainly does not draw a 500-900 range across two sources.
    expect(out).not.toMatch(/500\s*(mcg)?\s*[-–—]\s*900/);
  });

  it('keeps within-source variation apart from a difference between sources', () => {
    const out = render([
      protocol('A', 'SRC-001', { frequencyText: 'Daily' }),
      protocol('B', 'SRC-001', { frequencyText: 'Twice daily' }),
    ]);
    expect(out).toContain('Varies within one source');
    expect(out).toContain('all from SRC-001');
  });

  it('names what a cap left out rather than dropping it', () => {
    // Eleven regimens from eleven sources: past the default cap of ten.
    const many = Array.from({ length: 11 }, (_, i) =>
      protocol(`P${String(i)}`, `SRC-${String(i).padStart(3, '0')}`),
    );
    const out = render(many);
    expect(out).toMatch(/and \d+ more/);
  });

  it('lists the fields no regimen reports at all', () => {
    const out = render([protocol('A', 'SRC-001'), protocol('B', 'SRC-002')]);
    expect(out).toContain('Reported by nobody');
    expect(out).toContain('Titration');
  });

  it('never recommends or ranks a regimen', () => {
    const out = render([
      protocol('A', 'SRC-001', { amountReported: '500' }),
      protocol('B', 'SRC-002', { amountReported: '900' }),
    ]);
    expect(out).toContain('never averaged, and no regimen is singled out');
    expect(out).not.toMatch(/recommended|preferred|best|typical dose/i);
  });
});
