/**
 * What the two reading depths of a compound page actually give a reader.
 *
 * Simple reading is a boundary, not a subset with holes in it. The rule under
 * test is that where simple mode withholds something, the page says what it
 * withheld and why, and still carries every fact that is not a dose: how many
 * regimens are held, that the sources disagree, how many do.
 *
 * The other half of the rule is the one the whole product rests on: no amount
 * reaches a simple-mode page. `assertPatientSafe` guards the payload; this
 * guards the markup.
 */
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { CompoundProfile } from '@/components/showcase/research/compound-profile';
import { peptidePage } from '../support/peptide-page-fixture';
import type { PractitionerProtocol } from '@/server/public/shapes';

const text = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

function protocol(key: string): PractitionerProtocol {
  return {
    id: key,
    protocolKey: key,
    objectiveContext: 'General use, as the handbook frames it.',
    populationModel: null,
    routeName: 'Subcutaneous',
    regulatoryContext: null,
    evidenceTypeLabel: 'Practitioner reference',
    isHumanEvidence: false,
    hasMonitoringGuidance: false,
    hasSafetyGuidance: false,
    sources: [],
    formulation: null,
    amountReported: '600',
    amountUnit: 'mcg',
    frequencyText: 'Daily',
    timingText: null,
    durationText: '30 days',
    cycleText: null,
    combinationsText: null,
    titrationText: null,
    monitoringText: null,
    contraindicationsText: null,
    safetyNotes: null,
    adverseEventsText: null,
    outcomeContext: null,
  };
}

const render = (mode: 'simple' | 'practitioner', overrides = {}) =>
  text(
    renderToStaticMarkup(
      <CompoundProfile peptide={peptidePage(overrides)} mode={mode} backTo={null} />,
    ),
  );

describe('simple reading depth', () => {
  /*
   * The case this index actually has: every protocol carries
   * patient_visibility = false, so the simple query returns nothing while the
   * practitioner count is nine. The section used to print one sentence
   * pointing somewhere else.
   */
  it('states how many regimens are held, and why the amounts are not shown', () => {
    const out = render('simple', { protocols: [], protocolCountAll: 9 });
    expect(out).toContain('9 source-reported regimens are held for this compound');
    expect(out).toContain('not shown at this reading depth');
    expect(out).toContain('Switch to practitioner depth');
  });

  it('counts the regimens in the opening figures too, with a note on the depth', () => {
    const out = render('simple', { protocols: [], protocolCountAll: 9 });
    expect(out).toContain('Reported protocols');
    expect(out).toContain('Amounts at practitioner depth');
  });

  it('says plainly when no source reports a regimen, rather than blaming the depth', () => {
    const out = render('simple', { protocols: [], protocolCountAll: 0 });
    expect(out).toContain('No source held here publishes a regimen');
    expect(out).not.toContain('Switch to practitioner depth');
  });

  it('carries no amount into the markup, even with protocols loaded', () => {
    /*
     * The query should never hand simple mode a practitioner protocol. If a
     * future change does, the page must still not print the amount: this is
     * the display-side half of the guarantee the query makes.
     */
    const out = render('simple', { protocols: [protocol('P1')], protocolCountAll: 1 });
    expect(out).not.toMatch(/600\s*mcg/);
    expect(out).not.toContain('30 days');
  });
});

describe('practitioner reading depth', () => {
  it('prints the regimen as its source stated it', () => {
    const out = render('practitioner', { protocols: [protocol('P1')], protocolCountAll: 1 });
    expect(out).toContain('600');
    expect(out).toContain('Daily');
  });

  it('says plainly when no source reports a regimen', () => {
    const out = render('practitioner', { protocols: [], protocolCountAll: 0 });
    expect(out).toContain('No source held here publishes a regimen');
  });
});
