/**
 * The sections the showcase compound page was missing.
 *
 * These render relations `getPeptidePage` already returns — registered trials,
 * disagreements, pharmacokinetics, replication and identity. What is under
 * test is not layout but the rules each section exists to keep: a registration
 * is not a result, a disagreement is reported rather than averaged, a
 * measurement is shown with the conditions that produced it, a molecular
 * weight is shown with its basis, and the dose-bearing fields the query
 * suppresses in simple mode leave no trace when they arrive as null.
 */
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  Disagreements,
  Identity,
  Measured,
  RegisteredTrials,
  Replication,
} from '@/components/showcase/research/record-depth';
import type {
  CompoundForm,
  CompoundIdentityClaim,
  Disagreement,
  PkObservation,
  ReplicationAssessment,
} from '@/server/public/queries';
import type { Citation } from '@/server/public/shapes';
import type { ClinicalTrialRecord } from '@/server/public/trials';

const text = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

function citation(key: string): Citation {
  return {
    sourceId: `id-${key}`,
    sourceKey: key,
    sourceTitle: `Title of ${key}`,
    sourceTypeLabel: 'Peer-reviewed journal article',
    authors: ['Fixture A'],
    year: 2021,
    locatorText: null,
    printedPage: null,
    filePage: null,
    doi: null,
    canonicalUrl: null,
    isCitable: true,
  };
}

function trial(fields: Partial<ClinicalTrialRecord> = {}): ClinicalTrialRecord {
  return {
    trialKey: 'TRIAL-1',
    registryName: 'ClinicalTrials.gov',
    registryId: 'NCT00000001',
    sponsorProtocolId: null,
    acronym: null,
    officialTitle: 'A trial of the fixture compound',
    phase: 'Phase 2',
    design: 'Randomised, double-blind',
    population: 'Adults',
    comparator: 'Placebo',
    enrolmentText: '120 participants',
    countries: 'United States',
    siteCount: null,
    durationText: '24 weeks',
    primaryOutcome: 'Change in the fixture measure',
    analysisPopulations: null,
    statisticalPlan: null,
    oversight: null,
    doseArmsText: '4 mg and 8 mg once weekly',
    sponsor: 'Fixture Pharma',
    registryStatus: 'Completed',
    startDate: '2024-01-01',
    completionDate: '2024-12-01',
    resultsPostedDate: null,
    registryCheckedAt: '2026-12-01',
    notes: null,
    documents: [],
    comparisons: [],
    ...fields,
  };
}

describe('registered trials', () => {
  it('says how many registered and how many reported, and does not conflate them', () => {
    const out = text(
      renderToStaticMarkup(
        <RegisteredTrials trials={[trial(), trial({ trialKey: 'T2' })]} compound="Fixture" />,
      ),
    );
    expect(out).toContain('2 trials are registered for Fixture');
    expect(out).toContain('none has posted results');
    expect(out).toContain('A registration is a commitment to run a study, not evidence');
  });

  it('counts only the trials that posted results', () => {
    const out = text(
      renderToStaticMarkup(
        <RegisteredTrials
          trials={[trial(), trial({ trialKey: 'T2', resultsPostedDate: '2025-02-01' })]}
          compound="Fixture"
        />,
      ),
    );
    expect(out).toContain('1 has posted results');
  });

  it('prints the date the registry was last checked, not only the trial dates', () => {
    const out = text(renderToStaticMarkup(<RegisteredTrials trials={[trial()]} compound="F" />));
    expect(out).toContain('registry checked 2026-12-01');
  });

  it('renders no dose arms when the query withheld them', () => {
    const out = text(
      renderToStaticMarkup(
        <RegisteredTrials trials={[trial({ doseArmsText: null })]} compound="F" />,
      ),
    );
    expect(out).not.toContain('Dose arms');
    expect(out).not.toContain('once weekly');
  });

  it('renders nothing at all when no trial is registered', () => {
    expect(renderToStaticMarkup(<RegisteredTrials trials={[]} compound="F" />)).toBe('');
  });
});

function disagreement(fields: Partial<Disagreement> = {}): Disagreement {
  return {
    id: 'dis-1',
    topic: 'The sources state different amounts.',
    plainLanguageText: null,
    candidateExplanation: 'dose',
    explanationNotes: null,
    resolution: 'unresolved',
    resolutionBasis: null,
    resolvedAt: null,
    resolutionRequirement: null,
    positions: [
      {
        id: 'pos-1',
        positionText: '600 mcg daily',
        evidenceTypeLabel: 'Practitioner reference',
        evidenceClass: 'reference_opinion',
        citation: citation('SRC-002'),
      },
      {
        id: 'pos-2',
        positionText: '250 mcg twice daily',
        evidenceTypeLabel: 'Practitioner reference',
        evidenceClass: 'reference_opinion',
        citation: citation('SRC-003'),
      },
    ],
    ...fields,
  };
}

describe('disagreement', () => {
  it('reports the difference rather than resolving it into one value', () => {
    const out = text(renderToStaticMarkup(<Disagreements disagreements={[disagreement()]} />));
    expect(out).toContain('600 mcg daily');
    expect(out).toContain('250 mcg twice daily');
    expect(out).toContain('kept rather than averaged away');
  });

  it('counts the open ones separately from the accounted-for ones', () => {
    const out = text(
      renderToStaticMarkup(
        <Disagreements
          disagreements={[
            disagreement(),
            disagreement({ id: 'd2', resolution: 'explained_by_conditions' }),
          ]}
        />,
      ),
    );
    expect(out).toContain('2 recorded disagreements');
    expect(out).toContain('1 still open');
    expect(out).toContain('Explained by the conditions');
  });

  it('still says the sources differ when the positions are withheld in simple mode', () => {
    const suppressed = disagreement({
      positions: disagreement().positions.map((p) => ({ ...p, positionText: null })),
    });
    const out = text(renderToStaticMarkup(<Disagreements disagreements={[suppressed]} />));
    expect(out).toContain('1 recorded disagreement');
    // The reader learns that the sources differ, how many differ, and why the
    // positions are not printed — not a column of source names with the
    // content missing from it.
    expect(out).toContain('2 sources take different positions here');
    expect(out).toContain('shown at practitioner depth');
    expect(out).toContain('The disagreement itself is recorded either way');
    expect(out).not.toContain('mcg');
  });

  it('renders nothing when no disagreement is recorded', () => {
    expect(renderToStaticMarkup(<Disagreements disagreements={[]} />)).toBe('');
  });
});

function observation(fields: Partial<PkObservation> = {}): PkObservation {
  return {
    id: 'pk-1',
    observationKey: 'PK-1',
    parameter: 'Half-life',
    valueText: '6.2 hours',
    doseContext: 'after a single 4 mg dose',
    administration: 'Single injection',
    population: 'Healthy adults',
    routeName: 'Subcutaneous',
    studyCondition: null,
    productName: null,
    evidenceTypeLabel: 'Human pharmacokinetics',
    evidenceClass: 'human',
    notes: null,
    citation: citation('SRC-048'),
    ...fields,
  };
}

describe('what has been measured', () => {
  it('shows every figure with the conditions that produced it', () => {
    const out = text(renderToStaticMarkup(<Measured observations={[observation()]} />));
    expect(out).toContain('Half-life');
    expect(out).toContain('6.2 hours');
    expect(out).toContain('Single injection');
    expect(out).toContain('Healthy adults');
    expect(out).toContain('a number without them is not a measurement');
  });

  it('says how many of the measurements were made in people', () => {
    const out = text(
      renderToStaticMarkup(
        <Measured
          observations={[
            observation(),
            observation({ id: 'pk-2', evidenceClass: 'preclinical' }),
          ]}
        />,
      ),
    );
    expect(out).toContain('1 of them in people');
  });

  it('drops the dose context when the query withheld it, keeping the rest', () => {
    const out = text(
      renderToStaticMarkup(<Measured observations={[observation({ doseContext: null })]} />),
    );
    expect(out).toContain('Single injection');
    expect(out).not.toContain('4 mg');
  });
});

describe('repeatability', () => {
  const assessment: ReplicationAssessment = {
    id: 'rep-1',
    assessmentKey: 'REP-1',
    finding: 'The fixture effect in a rodent model.',
    state: 'replicated_same_group',
    studyCount: 9,
    groupCount: 1,
    countryCount: 1,
    models: 'Rat and mouse models.',
    humanConfirmed: false,
    basis: 'Nine reports, all from the originating laboratory.',
    limitations: 'No independent group has repeated it.',
    supportingRecords: null,
  };

  it('leads with the state rather than the number of studies', () => {
    const out = text(renderToStaticMarkup(<Replication assessments={[assessment]} />));
    expect(out).toContain('Repeated by the same group');
    expect(out).toContain('Not confirmed');
    // The state comes before the count. Nine reports from one laboratory is a
    // weaker position than two from two, and a panel that led with "9" would
    // say the opposite of what the record holds.
    expect(out.indexOf('Repeated by the same group')).toBeLessThan(out.indexOf('Studies'));
    expect(out).toContain('all from the originating laboratory');
    expect(out).toContain('No independent group has repeated it');
  });
});

describe('identity', () => {
  const form: CompoundForm = {
    id: 'form-1',
    formKey: 'FORM-1',
    chemicalForm: 'Acetate salt',
    molecularFormula: 'C62H98N16O22',
    molecularWeight: '1419.5 g/mol',
    weightBasis: 'free base',
    formStatedBySource: false,
    notes: null,
    citation: null,
  };

  const identity: CompoundIdentityClaim = {
    id: 'ident-1',
    identityKey: 'IDENT-1',
    nameUsed: 'Fixture-500',
    chemicalForm: 'Acetate salt',
    sequence: 'AcLKKTETQ',
    residueCount: 7,
    molecularWeight: '889.0 g/mol',
    weightBasis: 'free base',
    form: 'fragment',
    verification: 'contradicted',
    usageContext: 'Sold under the full-length name.',
    notes: 'The analysed material was the fragment, not the full-length peptide.',
    evidenceTypeLabel: 'Analytical report',
    citation: citation('SRC-100'),
  };

  it('never prints a molecular weight without the basis it is expressed on', () => {
    const out = text(
      renderToStaticMarkup(
        <Identity
          identities={[]}
          forms={[form]}
          aliases={[]}
          sequence={null}
          molecularDescription={null}
        />,
      ),
    );
    expect(out).toContain('1419.5 g/mol');
    expect(out).toContain('Weight basis');
    expect(out).toContain('free base');
  });

  it('says when a form was inferred rather than stated by the source', () => {
    const out = text(
      renderToStaticMarkup(
        <Identity
          identities={[]}
          forms={[form]}
          aliases={[]}
          sequence={null}
          molecularDescription={null}
        />,
      ),
    );
    expect(out).toContain('The source does not state the form');
  });

  it('separates a misnomer from a genuinely different substance', () => {
    const out = text(
      renderToStaticMarkup(
        <Identity
          identities={[identity]}
          forms={[]}
          aliases={[
            { alias: 'Fixture peptide', aliasType: 'synonym', notes: null },
            { alias: 'Thymosin beta-4', aliasType: 'common_misnomer', notes: null },
            { alias: 'TB1000', aliasType: 'related_but_distinct', notes: null },
          ]}
          sequence={null}
          molecularDescription={null}
        />,
      ),
    );
    expect(out).toContain('Also called');
    expect(out).toContain('Called this, wrongly');
    expect(out).toContain('A different substance');
    expect(out).toContain('Evidence does not cross between them');
    expect(out).toContain('Contradicted by a source');
  });

  it('renders nothing when the record carries no identity material at all', () => {
    expect(
      renderToStaticMarkup(
        <Identity
          identities={[]}
          forms={[]}
          aliases={[]}
          sequence={null}
          molecularDescription={null}
        />,
      ),
    ).toBe('');
  });
});
