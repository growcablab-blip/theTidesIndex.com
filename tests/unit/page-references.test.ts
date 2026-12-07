/**
 * The page-level reference list.
 *
 * What is under test is not wording but the rules a reader relies on: a source
 * appears once however often the page cites it, a statement and a reported
 * protocol are counted apart rather than summed, every locator the page used is
 * kept, and the heaviest-used sources come first so the list can be read down.
 */
import { describe, expect, it } from 'vitest';
import { collectPageReferences, useSentence } from '@/domain/presentation/page-references';
import type {
  Citation,
  EvidenceRecord,
  PublicClaim,
  SimpleProtocol,
} from '@/server/public/shapes';

function citation(key: string, fields: Partial<Citation> = {}): Citation {
  return {
    sourceId: `id-${key}`,
    sourceKey: key,
    sourceTitle: `Title of ${key}`,
    sourceTypeLabel: 'Peer-reviewed journal article',
    authors: ['Fixture A'],
    year: 2020,
    locatorText: null,
    printedPage: null,
    filePage: null,
    doi: null,
    canonicalUrl: null,
    isCitable: true,
    ...fields,
  };
}

function evidence(cite: Citation): EvidenceRecord {
  return {
    id: `ev-${cite.sourceKey}-${cite.locatorText ?? ''}`,
    evidenceTypeKey: 'fixture',
    evidenceTypeLabel: 'Fixture evidence',
    evidenceClass: 'human',
    isHumanEvidence: true,
    isInterpretive: false,
    relationship: 'supports',
    populationModel: null,
    routeKey: null,
    routeName: null,
    formulation: null,
    interpretation: null,
    primarySourceVerified: true,
    primaryTrace: 'primary_source_is_cited',
    citation: cite,
  };
}

function claim(id: string, cites: readonly Citation[]): PublicClaim {
  return {
    id,
    claimKey: id,
    claimText: `Statement ${id}`,
    plainLanguageText: null,
    claimCategory: 'mechanism',
    importance: 'normal',
    certificateTypeScope: null,
    interpretationNotes: null,
    uncertaintyText: null,
    isEditorialNonEvidentiary: false,
    needsUpdate: false,
    lastReviewedAt: null,
    evidence: cites.map(evidence),
  };
}

function protocol(id: string, cites: readonly Citation[]): SimpleProtocol {
  return {
    id,
    protocolKey: id,
    objectiveContext: 'Fixture objective',
    populationModel: null,
    routeName: null,
    regulatoryContext: null,
    evidenceTypeLabel: 'Practitioner reference',
    isHumanEvidence: false,
    hasMonitoringGuidance: false,
    hasSafetyGuidance: false,
    sources: cites,
  };
}

describe('collectPageReferences', () => {
  it('lists a source once however many statements cite it', () => {
    const groups = collectPageReferences(
      [
        claim('c1', [citation('SRC-001')]),
        claim('c2', [citation('SRC-001')]),
        claim('c3', [citation('SRC-001')]),
      ],
      [],
    );
    const all = groups.flatMap((g) => g.references);
    expect(all).toHaveLength(1);
    expect(all[0]?.citation.sourceKey).toBe('SRC-001');
    expect(all[0]?.use.statements).toBe(3);
  });

  it('counts one statement once even when it cites the source at several locators', () => {
    const groups = collectPageReferences(
      [
        claim('c1', [
          citation('SRC-001', { locatorText: 'p. 44' }),
          citation('SRC-001', { locatorText: 'p. 91' }),
        ]),
      ],
      [],
    );
    const reference = groups[0]?.references[0];
    expect(reference?.use.statements).toBe(1);
    expect(reference?.use.locators).toEqual(['p. 44', 'p. 91']);
  });

  it('counts statements and reported protocols apart, never summed', () => {
    const groups = collectPageReferences(
      [claim('c1', [citation('SRC-001')]), claim('c2', [citation('SRC-001')])],
      [protocol('p1', [citation('SRC-001')])],
    );
    const use = groups[0]?.references[0]?.use;
    expect(use?.statements).toBe(2);
    expect(use?.protocols).toBe(1);
    expect(useSentence(use ?? { statements: 0, protocols: 0, locators: [] })).toBe(
      'Cited by 2 statements and 1 reported protocol on this page.',
    );
  });

  it('keeps a source cited only by a protocol, and says so', () => {
    const groups = collectPageReferences([], [protocol('p1', [citation('SRC-009')])]);
    const reference = groups[0]?.references[0];
    expect(reference?.citation.sourceKey).toBe('SRC-009');
    expect(reference?.use.statements).toBe(0);
    expect(useSentence(reference?.use ?? { statements: 0, protocols: 0, locators: [] })).toBe(
      'Cited by 1 reported protocol on this page.',
    );
  });

  it('groups by source type and orders the heaviest-used group first', () => {
    const groups = collectPageReferences(
      [
        claim('c1', [citation('SRC-001', { sourceTypeLabel: 'Practitioner handbook' })]),
        claim('c2', [citation('SRC-002', { sourceTypeLabel: 'Regulatory label' })]),
        claim('c3', [citation('SRC-002', { sourceTypeLabel: 'Regulatory label' })]),
      ],
      [],
    );
    expect(groups.map((g) => g.typeLabel)).toEqual(['Regulatory label', 'Practitioner handbook']);
    expect(groups[0]?.statements).toBe(2);
  });

  it('orders references within a group by how much of the page rests on them', () => {
    const groups = collectPageReferences(
      [
        claim('c1', [citation('SRC-light')]),
        claim('c2', [citation('SRC-heavy')]),
        claim('c3', [citation('SRC-heavy')]),
      ],
      [],
    );
    expect(groups[0]?.references.map((r) => r.citation.sourceKey)).toEqual([
      'SRC-heavy',
      'SRC-light',
    ]);
  });

  it('returns nothing for a record with no citations at all', () => {
    expect(collectPageReferences([], [])).toEqual([]);
    expect(collectPageReferences([claim('c1', [])], [protocol('p1', [])])).toEqual([]);
  });

  it('ignores a blank locator rather than listing it', () => {
    const groups = collectPageReferences(
      [claim('c1', [citation('SRC-001', { locatorText: '   ' })])],
      [],
    );
    expect(groups[0]?.references[0]?.use.locators).toEqual([]);
  });
});
