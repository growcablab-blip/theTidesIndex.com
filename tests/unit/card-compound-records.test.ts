import { describe, expect, it } from 'vitest';
import { seedData } from '@db/seed/seed-data';
import { findDoses } from '@/domain/presentation/dose-text';
import { PROTOCOL_GUIDES, isGuideReady } from '@/domain/showcase/protocol-guides';

/**
 * The four records added because a finished guide card already named them.
 *
 * These compounds arrived from the opposite direction to every other record in
 * the index. Normally a source is read and a record follows. Here the artwork
 * was printed first, a reader was already being shown the name, and the record
 * had to be built to catch them. That inverted order is what makes the mistakes
 * below easy, so each one has a test.
 *
 * Two of the four are not peptides. One of the four sits in a source whose own
 * arithmetic does not add up. One has three incompatible regimens in two
 * sources. None of them has a single study behind it.
 */

const peptides = new Map(seedData.peptides.map((p) => [p.slug, p]));
const packets = new Map(seedData.compoundPackets.map((p) => [p.peptideKey, p]));
const compoundTypes = new Map(seedData.compoundTypes.map((t) => [t.key, t]));

const CARD_COMPOUNDS = ['tirzepatide', 'ss-31', '5-amino-1mq', 'nad-plus'] as const;

describe('compounds added for a guide card', () => {
  it('each has a register entry and a packet', () => {
    for (const slug of CARD_COMPOUNDS) {
      expect(peptides.get(slug), slug).toBeDefined();
      expect(packets.get(slug), slug).toBeDefined();
    }
  });

  /*
   * The reason these records exist. If a card stops naming one of them this
   * test should be deleted deliberately, not left passing by accident.
   */
  it('each is still named on a ready guide card', () => {
    const slugsOnReadyCards = new Set(
      PROTOCOL_GUIDES.filter(isGuideReady).flatMap((g) => g.compoundSlugs),
    );
    for (const slug of CARD_COMPOUNDS) {
      expect(slugsOnReadyCards.has(slug), slug).toBe(true);
    }
  });

  /*
   * 5-Amino-1MQ and NAD+ are not peptides, and the sources that carry them say
   * so while filing them among peptides anyway. The whole index is built on
   * peptide pharmacology — reconstitution, degradation, storage, sequence
   * identity — and none of it applies to a quinolinium analogue or to a
   * dinucleotide coenzyme. The type field is where that stops.
   */
  it('classes the two non-peptides as non-peptides', () => {
    for (const slug of ['5-amino-1mq', 'nad-plus'] as const) {
      const type = compoundTypes.get(peptides.get(slug)?.compoundTypeKey ?? '');
      expect(type, slug).toBeDefined();
      expect(type?.isPeptide, slug).toBe(false);
    }
  });

  /** And the record says it in words, not only in a taxonomy key. */
  it('says in its own summary that the non-peptides are not peptides', () => {
    for (const slug of ['5-amino-1mq', 'nad-plus'] as const) {
      const packet = packets.get(slug);
      expect(packet?.compound.simpleSummary, slug).toMatch(/not a peptide/i);
    }
  });

  /*
   * Neither non-peptide has a sequence, and inventing one would be the easiest
   * way for an identity record to assert something no source says.
   */
  it('gives the non-peptides no sequence', () => {
    for (const slug of ['5-amino-1mq', 'nad-plus'] as const) {
      expect(packets.get(slug)?.compound.sequence, slug).toBeNull();
      for (const identity of packets.get(slug)?.identities ?? []) {
        expect(identity.sequence, `${slug}.${identity.identityKey}`).toBeNull();
      }
    }
  });

  /*
   * Every one of these four rests on practitioner sources and nothing else. A
   * human evidence type appearing on one of these records would mean a study
   * had been attributed to a record that holds none.
   */
  it('carries no human or preclinical evidence type', () => {
    const evidenceTypes = new Map(seedData.evidenceTypes.map((t) => [t.key, t]));
    for (const slug of CARD_COMPOUNDS) {
      const packet = packets.get(slug);
      const used = [
        ...(packet?.claims ?? []).flatMap((c) => c.evidence.map((e) => e.evidenceTypeKey)),
        ...(packet?.protocols ?? []).map((p) => p.evidenceTypeKey),
        ...(packet?.routes ?? []).map((r) => r.evidenceTypeKey),
        ...(packet?.identities ?? []).map((i) => i.evidenceTypeKey),
      ];
      for (const key of used) {
        const type = evidenceTypes.get(key);
        expect(type, `${slug} uses unknown evidence type ${key}`).toBeDefined();
        expect(type?.isHumanEvidence, `${slug}.${key}`).toBe(false);
      }
    }
  });

  /*
   * A packet may never publish a regimen to simple mode. The schema forbids it
   * with a literal, and this asserts it on the records most likely to tempt
   * someone: two of these compounds are prescription medicines and one is sold
   * as a capsule.
   */
  it('publishes no regimen to simple reading mode', () => {
    for (const slug of CARD_COMPOUNDS) {
      for (const protocol of packets.get(slug)?.protocols ?? []) {
        expect(protocol.patientVisibility, `${slug}.${protocol.protocolKey}`).toBe(false);
      }
    }
  });
});

describe('tirzepatide', () => {
  const packet = packets.get('tirzepatide');

  /*
   * The held sources assert Phase 3 superiority over placebo and over
   * semaglutide, and name no trial. The figure and the absence have to live in
   * one claim, because a quotable number separated from its provenance is how
   * this record would start reading as trial evidence.
   */
  it('holds the Phase 3 assertion and the absence of any held trial together', () => {
    const claim = packet?.claims.find((c) => c.claimKey === 'TIRZ-003');
    expect(claim?.importance).toBe('critical');
    expect(claim?.claimText).toMatch(/holds none of them/i);
    expect(claim?.uncertaintyText).toMatch(/No tirzepatide trial is held/i);
  });

  it('counts no trial of its own', () => {
    const trials = seedData.trialPackets.filter(
      (t) => JSON.stringify(t).toLowerCase().includes('"tirzepatide"'),
    );
    expect(trials).toEqual([]);
  });

  /*
   * Retatrutide and semaglutide are discussed in the same passages as
   * tirzepatide by every held source, and the obvious way to record that is an
   * alias. It is the wrong way twice over. A packet inserts aliases without a
   * type, so the column default would make another record's canonical name a
   * synonym of this one and move real trial evidence onto a record built from
   * two handbooks. Typing it `related_but_distinct` avoids that and causes a
   * different problem: combination pages build their match terms from every
   * alias, so the term "Retatrutide" would be owned by two records and every
   * report naming it would surface as an ambiguity no source actually has.
   * The distinction belongs in the nomenclature note, which is prose for a
   * reader and not an index entry.
   */
  it('carries no other record’s canonical name as an alias', () => {
    const names = new Set(seedData.peptides.map((p) => p.canonicalName.toLowerCase()));
    const packet = packets.get('tirzepatide');
    for (const alias of peptides.get('tirzepatide')?.aliases ?? []) {
      expect(names.has(alias.alias.toLowerCase()), alias.alias).toBe(false);
    }
    for (const alias of packet?.compound.aliases ?? []) {
      expect(names.has(alias.alias.toLowerCase()), alias.alias).toBe(false);
    }
    expect(packet?.compound.nomenclatureNote).toMatch(/separate compounds with separate records/i);
  });

  it('records the frequency disagreement rather than choosing a side', () => {
    const disagreement = packet?.disagreements.find((d) => d.disagreementKey === 'TIRZ-DIS-FREQUENCY');
    expect(disagreement?.resolution).toBe('unresolved');
    expect(disagreement?.positions.length).toBeGreaterThanOrEqual(3);
  });

  /*
   * One of the held regimens escalates to 15 mg a week in people with diabetes
   * and prints no monitoring instruction. The record says so, on the regimen,
   * because an empty field reads as nothing to report.
   */
  it('names the missing monitoring on the glycaemic escalation', () => {
    const protocol = packet?.protocols.find((p) => p.protocolKey === 'TIRZ-PR-CAMPBELL-GLYCAEMIC');
    expect(protocol?.safetyNotes).toMatch(/without monitoring instructions/i);
  });
});

describe('SS-31', () => {
  const packet = packets.get('ss-31');

  /*
   * Three weekly totals for one compound by one route: 2.5 mg, 10-20 mg and
   * 28 mg, two of them in the same paragraph of the same book. Averaging them
   * would produce a number no source states and no reader could trace.
   */
  it('records three positions on amount and resolves none of them', () => {
    const disagreement = packet?.disagreements.find((d) => d.disagreementKey === 'SS31-DIS-AMOUNT');
    expect(disagreement?.resolution).toBe('unresolved');
    expect(disagreement?.resolutionBasis).toBeNull();
    expect(packet?.protocols.length).toBe(3);
  });

  /*
   * The clinical literature for this compound is published under a different
   * name. Recording elamipretide as a synonym is useful; recording the identity
   * as established is not, because no held source prints a sequence to check.
   */
  it('registers elamipretide without claiming the identity is verified', () => {
    const aliases = new Map((peptides.get('ss-31')?.aliases ?? []).map((a) => [a.alias, a.aliasType]));
    expect(aliases.get('Elamipretide')).toBe('synonym');
    const identity = packet?.identities[0];
    expect(identity?.sequence).toBeNull();
    expect(identity?.verification).toBe('asserted_without_detail');
    expect(packet?.notYetSupported.some((g) => g.gapType === 'terminology_unresolved')).toBe(true);
  });
});

describe('5-Amino-1MQ', () => {
  const packet = packets.get('5-amino-1mq');

  /*
   * The source states there is no established dose and then prints one. The
   * statement is its own claim so that nothing downstream can show the figure
   * without it.
   */
  it('carries the source’s own statement that no established dose exists', () => {
    const claim = packet?.claims.find((c) => c.claimKey === 'AMQ-003');
    expect(claim?.importance).toBe('critical');
    expect(claim?.claimText).toMatch(/no established/i);
  });

  it('records the only regimen as one author’s own', () => {
    expect(packet?.protocols.length).toBe(1);
    const protocol = packet?.protocols[0];
    expect(protocol?.routeKey).toBe('oral');
    expect(protocol?.regulatoryContext).toMatch(/no established dosage exists/i);
  });

  /*
   * Nothing at all is held about safety for this compound. An empty safety
   * field on a regimen a reader might follow has to read as an absence.
   */
  it('says that no safety information is held, rather than leaving it blank', () => {
    expect(packet?.protocols[0]?.safetyNotes).toMatch(/No safety information/i);
    expect(packet?.notYetSupported.some((g) => g.gapType === 'safety_not_established')).toBe(true);
  });
});

describe('NAD+', () => {
  const packet = packets.get('nad-plus');

  /*
   * The held source gives oral doses for nicotinamide riboside and nicotinamide
   * mononucleotide inside its NAD+ dosage block. Those are different compounds.
   * If search resolved either as a synonym, a precursor's oral amount would be
   * served as this compound's.
   */
  it('keeps the precursors out of identity', () => {
    const aliases = new Map((peptides.get('nad-plus')?.aliases ?? []).map((a) => [a.alias, a.aliasType]));
    for (const name of ['Nicotinamide riboside', 'Nicotinamide mononucleotide', 'NMN']) {
      expect(aliases.get(name), name).toBe('related_but_distinct');
    }
    const claim = packet?.claims.find((c) => c.claimKey === 'NAD-003');
    expect(claim?.claimCategory).toBe('identity');
    expect(claim?.importance).toBe('critical');
  });

  /*
   * The held quick-reference row does not add up: a 500 mg vial in 3 ml makes
   * 100 mg about 60 units on a U-100 syringe, and the table prints 100. The
   * index records the inconsistency with the arithmetic shown and corrects
   * nothing, because which of the four figures is wrong cannot be determined
   * from the source.
   */
  it('records the quick-reference arithmetic error without correcting it', () => {
    const claim = packet?.claims.find((c) => c.claimKey === 'NAD-005');
    expect(claim?.importance).toBe('critical');
    expect(claim?.claimText).toMatch(/does not add up/i);
    expect(claim?.uncertaintyText).toMatch(/cannot be determined from the source/i);
    const protocol = packet?.protocols.find((p) => p.protocolKey === 'NAD-PR-CHEATSHEET');
    expect(protocol?.amountReported).toMatch(/internally inconsistent/i);
  });

  /*
   * And the working itself is on the citation and the protocol, not in the
   * claim. The patient boundary is enforced on text as well as on columns: a
   * claim renders at both reading depths, so an amount written into one goes
   * round the dose suppression entirely. `compound-library-integrity` holds
   * that line for every record; this says where the arithmetic went instead,
   * so a later edit cannot quietly drop it in the name of passing that test.
   */
  it('keeps the working on the citation, where the amounts are allowed', () => {
    const claim = packet?.claims.find((c) => c.claimKey === 'NAD-005');
    const citation = claim?.evidence[0];
    expect(citation?.interpretation).toMatch(/60 units/);
    expect(citation?.interpretation).toMatch(/not the 100 units the row prints/i);
    expect(findDoses(claim?.claimText ?? '')).toEqual([]);
    expect(findDoses(claim?.plainLanguageText ?? '')).toEqual([]);
  });

  /*
   * A guide card names an intranasal panel and no held source describes that
   * route. The gap belongs on the record, not only in the guide register, so a
   * reader who arrives at the record from anywhere else still finds it.
   */
  it('records that no held source covers the intranasal route', () => {
    const gap = packet?.notYetSupported.find((g) => g.gapType === 'route_not_established');
    expect(gap?.statement).toMatch(/intranasally/i);
    expect(packet?.routes.map((r) => r.routeKey)).not.toContain('intranasal');
  });

  it('carries the source’s own statement that long-term safety is unsettled', () => {
    const claim = packet?.claims.find((c) => c.claimKey === 'NAD-004');
    expect(claim?.claimText).toMatch(/long-term safety is still being studied/i);
  });
});
