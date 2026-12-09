import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/**
 * The 14 September 2026 source batch, held to the rules it was ingested under.
 *
 * Every rule here is one a careless later edit could quietly undo: a USP copy
 * relabelled as official, a transcription promoted to the article, an
 * advertisement becoming citable because the filename says "Lehninger", a
 * substudy counted as another trial, or an arm amount drifting into text a
 * patient receives. Each is asserted against the committed data, not against
 * intent.
 */

interface IntakeRow {
  file: string;
  classification: string;
  disposition: string;
  sourceKey?: string;
  artifact?: {
    artifactKey: string;
    sourceKey: string;
    artifactKind: string;
    disposition: string;
    verification: string;
    distributionProvenance: string | null;
    publicNote: string | null;
  };
}

interface ManifestSource {
  source_key: string;
  qc_status: string;
  access_status: string;
  known_local_filename: string | null;
  limitations_notes: string | null;
  access_notes: string | null;
  bibliographic_verified: boolean;
}

const read = <T>(path: string): T => JSON.parse(readFileSync(path, 'utf8')) as T;

const intake = read<{ files: IntakeRow[] }>('data/seed/source-artifacts/intake-2026-09-14.json').files;
const manifest = read<{ sources: ManifestSource[] }>('SOURCE_MANIFEST.json').sources;
const source = (key: string): ManifestSource => {
  const found = manifest.find((s) => s.source_key === key);
  if (!found) throw new Error(`${key} missing from manifest`);
  return found;
};
const artifacts = intake.flatMap((row) => (row.artifact ? [row.artifact] : []));

const trials = read<{
  trials: {
    trialKey: string;
    registryId: string;
    acronym: string | null;
    population: string;
    design: string;
    comparator: string | null;
    doseArmsText: string | null;
    notes: string | null;
    /** When the registry record was read, which is not when anything happened. */
    registryCheckedAt: string;
    startDate: string | null;
    resultsPostedDate: string | null;
    documents: { sourceKey: string; role: string }[];
    comparisons: { comparisonKey: string; aReports: string; bReports: string; doseSpecific: boolean }[];
  }[];
}>('data/seed/trials/retatrutide-trials.json').trials;

const retatrutide = read<{
  claims: { claimKey: string; claimText: string; plainLanguageText: string | null; uncertaintyText: string }[];
  notYetSupported: { statement: string; why: string; resolution: { state: string } | null }[];
}>('data/seed/evidence/retatrutide.json');

const AMOUNT = /\b\d+(?:\.\d+)?\s?(?:mg|mcg|µg|ug)\b/i;

describe('the 14 September 2026 intake register', () => {
  it('classifies every file it considered and gives each a disposition', () => {
    expect(intake.length).toBeGreaterThanOrEqual(35);
    for (const row of intake) {
      expect(row.classification, row.file).toBeTruthy();
      expect(row.disposition, row.file).toMatch(/^(working_copy|retained_reference|not_retained|rejected)$/);
    }
  });

  it('never labels a USP copy as an official artifact obtained from USP', () => {
    const usp = artifacts.filter((a) => a.sourceKey === 'SRC-022' || a.sourceKey === 'SRC-023');
    expect(usp.length).toBeGreaterThanOrEqual(3);
    for (const a of usp) {
      expect(a.distributionProvenance ?? '', a.artifactKey).toMatch(/not (a copy )?obtained from USP/i);
      expect(a.artifactKind, a.artifactKey).not.toBe('issuer_download');
    }
    for (const key of ['SRC-022', 'SRC-023']) {
      expect(source(key).limitations_notes).toMatch(/DISTRIBUTION PROVENANCE UNVERIFIED/);
      expect(source(key).limitations_notes).toMatch(/must never be described as one/);
    }
  });

  it('keeps the owner transcription a transcription', () => {
    const transcription = artifacts.find((a) => a.artifactKind === 'owner_transcription');
    expect(transcription?.sourceKey).toBe('SRC-029');
    expect(transcription?.verification).toBe('transcription_unverified');
    expect(transcription?.disposition).not.toBe('working_copy');
    expect(source('SRC-029').access_status).toBe('abstract_held');
    expect(source('SRC-029').known_local_filename).toBeNull();
  });

  it('refuses advertisements and mislabelled files as the works they name', () => {
    for (const key of ['ART-SRC120-ADVERT', 'ART-SRC014-ADVERT-2', 'ART-SRC031-MISLABELLED']) {
      const a = artifacts.find((x) => x.artifactKey === key);
      expect(a?.disposition, key).toBe('rejected');
      expect(a?.verification, key).toBe('identity_refuted');
    }
    expect(source('SRC-120').qc_status).toBe('pending');
    expect(source('SRC-120').known_local_filename).toBeNull();
    expect(source('SRC-014').qc_status).toBe('replace');
    expect(source('SRC-013').qc_status).toBe('replace');
    expect(source('SRC-013').limitations_notes).toMatch(/INDEX SOURCE ONLY/);
  });

  it('holds at most one working copy per source, and only a verified one', () => {
    const working = artifacts.filter((a) => a.disposition === 'working_copy');
    const keys = working.map((a) => a.sourceKey);
    expect(new Set(keys).size).toBe(keys.length);
    for (const a of working) {
      expect(['matched_to_issuer', 'title_page_verified'], a.artifactKey).toContain(a.verification);
    }
  });

  it('records the translated Rang and Dale sample as partial, and the English edition as still needed', () => {
    expect(source('SRC-121').qc_status).toBe('incomplete');
    expect(source('SRC-121').limitations_notes).toMatch(/PARTIAL AND TRANSLATED/);
    expect(source('SRC-122').qc_status).toBe('pending');
    expect(source('SRC-122').access_status).not.toBe('held');
  });
});

describe('sources not held, and what answers their questions instead', () => {
  interface Packet {
    locations: { key: string; sourceKey: string; pageStart?: number | null }[];
    claims: { claimKey: string; claimText: string; plainLanguageText: string | null; uncertaintyText: string }[];
  }
  const formulation = read<Packet>('data/seed/evidence/formulation-excipients.json');
  const routes = read<Packet>('data/seed/learning/peptides-as-medicines.json');

  it('records each unobtainable book as SOURCE NOT HELD, never as replaced by another work', () => {
    for (const key of ['SRC-014', 'SRC-120', 'SRC-122']) {
      expect(source(key).limitations_notes, key).toMatch(/SOURCE NOT HELD/);
      expect(source(key).limitations_notes, key).toMatch(/none is presented as this source/);
      // SRC-014 still names the rejected advertisement it was first registered
      // with; what matters is that nothing can cite it.
      expect(source(key).qc_status, key).not.toBe('usable');
      expect(source(key).access_status, key).not.toBe('held');
    }
    const third = artifacts.find((a) => a.artifactKey === 'ART-SRC014-ADVERT-3');
    expect(third?.disposition).toBe('rejected');
    expect(third?.verification).toBe('identity_refuted');
  });

  it('registers no OpenStax textbook: their pages forbid AI ingestion without permission (D-26)', () => {
    const records = read<{ sources: Record<string, unknown>[] }>('SOURCE_MANIFEST.json').sources;
    for (const s of records) {
      const fields = [s.title, s.publisher, s.canonical_url]
        .map((v) => (typeof v === 'string' ? v : ''))
        .join(' ');
      expect(fields, String(s.source_key)).not.toMatch(/openstax/i);
    }
  });

  it('rests the answers only on usable sources, never on the missing books or the off-topic review', () => {
    for (const packet of [formulation, routes]) {
      for (const loc of packet.locations) {
        expect(['SRC-014', 'SRC-120', 'SRC-122', 'SRC-144'], loc.key).not.toContain(loc.sourceKey);
        expect(source(loc.sourceKey).qc_status, loc.key).toBe('usable');
      }
    }
    // The ICH guidelines are PDFs held in full, so every locator carries a page.
    for (const loc of formulation.locations.filter((l) => ['SRC-147', 'SRC-148'].includes(l.sourceKey))) {
      expect(loc.pageStart, loc.key).toBeGreaterThan(0);
    }
  });

  it('keeps amounts out of every claim field simple mode receives, and gives each a plain version', () => {
    for (const packet of [formulation, routes]) {
      for (const claim of packet.claims) {
        for (const text of [claim.claimText, claim.plainLanguageText ?? '', claim.uncertaintyText]) {
          expect(text, claim.claimKey).not.toMatch(AMOUNT);
        }
        expect(claim.plainLanguageText, claim.claimKey).toBeTruthy();
      }
    }
  });
});

describe('foundations from permissively licensed sources (D-26)', () => {
  interface LearningPacket {
    locations: { key: string; sourceKey: string }[];
    claims: {
      claimKey: string;
      claimText: string;
      plainLanguageText: string | null;
      uncertaintyText: string;
      evidence: { locationKey: string }[];
    }[];
  }
  const PACKETS = [
    'what-is-a-peptide',
    'amino-acids-to-proteins',
    'peptides-in-the-body',
    'peptide-signalling',
    'receptor-pharmacology',
    'pharmacokinetic-concepts',
    'routes-of-administration',
    'where-peptides-come-from',
  ] as const;
  const packets = PACKETS.map((name) => read<LearningPacket>(`data/seed/learning/${name}.json`));
  // Chapter seven also cites the earlier review-based packet on peptides as medicines.
  const claimKeys = new Set(
    [...packets, read<LearningPacket>('data/seed/learning/peptides-as-medicines.json')].flatMap((p) =>
      p.claims.map((c) => c.claimKey),
    ),
  );
  const records = read<{ sources: Record<string, unknown>[] }>('SOURCE_MANIFEST.json').sources;

  it('rests every claim on a usable source whose licence was read and permits this use', () => {
    for (const packet of packets) {
      for (const loc of packet.locations) {
        const s = records.find((r) => r.source_key === loc.sourceKey);
        expect(s, loc.key).toBeDefined();
        expect(s?.qc_status, loc.key).toBe('usable');
        expect(s?.access_status, loc.key).toBe('held');
        const text = (v: unknown): string => (typeof v === 'string' ? v : '');
        const notes = `${text(s?.integrity_notes)} ${text(s?.limitations_notes)}`;
        // Held reviews registered earlier record their licence in limitations_notes.
        expect(notes, loc.sourceKey).toMatch(/CC BY|Creative Commons|public domain|Licence as stated/i);
        expect(notes, loc.sourceKey).not.toMatch(/NonCommercial|NoDerivatives|CC BY-NC|CC BY-ND/i);
        const identity = [s?.title, s?.publisher, s?.canonical_url]
          .map((v) => (typeof v === 'string' ? v : ''))
          .join(' ');
        expect(identity, loc.sourceKey).not.toMatch(/openstax/i);
      }
    }
  });

  it('keeps amounts out of every foundational claim and gives each a plain version', () => {
    for (const packet of packets) {
      for (const claim of packet.claims) {
        for (const text of [claim.claimText, claim.plainLanguageText ?? '', claim.uncertaintyText]) {
          expect(text, claim.claimKey).not.toMatch(AMOUNT);
        }
        expect(claim.plainLanguageText, claim.claimKey).toBeTruthy();
      }
    }
  });

  it('names only claims that exist in the chapters written from them', () => {
    const book = readFileSync('src/publishing/books/understanding-peptides.tsx', 'utf8');
    for (const name of [
      'CHAPTER_ONE_CLAIMS',
      'CHAPTER_TWO_CLAIMS',
      'CHAPTER_THREE_CLAIMS',
      'CHAPTER_FOUR_CLAIMS',
      'CHAPTER_FIVE_ENGLISH_CLAIMS',
      'CHAPTER_SEVEN_CLAIMS',
    ]) {
      const block = new RegExp(`${name} = \\[([\\s\\S]*?)\\] as const`).exec(book)?.[1] ?? '';
      const named = [...block.matchAll(/'([A-Z]{2,3}-\d{2})'/g)].map((m) => m[1] ?? '');
      expect(named.length, name).toBeGreaterThan(0);
      for (const key of named) expect(claimKeys.has(key), `${name}: ${key}`).toBe(true);
    }
  });

  it('marks what no source supports as SOURCE NEEDED instead of writing it', () => {
    const book = readFileSync('src/publishing/books/understanding-peptides.tsx', 'utf8');
    // Chapter one's chain ends and chapter four's paracrine definitions are
    // points no held source states. Chapter three's "the body makes it" point
    // follows from its claims and is printed as a named Tides synthesis instead.
    expect(book).not.toMatch(/<SourceNeeded\s+point="Why “the body makes it”/);
    expect(book).toMatch(/<TidesSynthesis\s+synthesisKey="SYN-BODY-01"/);
    expect(book).toMatch(/<SourceNeeded\s+point="What the two ends of a chain/);
    expect(book).toMatch(/<SourceNeeded\s+point="Plain definitions of the local forms of signalling/);
  });
});

describe('Understanding Peptides chapter five', () => {
  it('names only receptor claims that exist in the learning-topic packet', () => {
    const chapter = readFileSync('src/publishing/books/understanding-peptides.tsx', 'utf8');
    const block = /CHAPTER_FIVE_CLAIMS = \[([\s\S]*?)\] as const/.exec(chapter)?.[1] ?? '';
    const named = [...block.matchAll(/'(RECEPT-\d{3})'/g)].map((m) => m[1]);
    expect(named.length).toBeGreaterThan(0);
    const packet = read<{ claims: { claimKey: string }[] }>(
      'data/seed/learning/pharmacology-receptors.json',
    );
    const keys = new Set(packet.claims.map((c) => c.claimKey));
    for (const key of named) expect(keys.has(key ?? ''), key).toBe(true);
  });
});

describe('retatrutide trials', () => {
  /*
   * Stated as the property rather than as a number. A trial is one trial
   * however many documents describe it, and the failure this guards against is
   * a substudy or a post hoc analysis arriving as a fourteenth or fifteenth
   * trial and inflating the human evidence base. A fixed count would also have
   * to be edited every time the registry is read again, which is how a guard
   * quietly becomes a chore.
   */
  it('counts trials by registration, never by publication', () => {
    const ids = trials.map((t) => t.trialKey);
    expect(new Set(ids).size).toBe(ids.length);
    const registered = trials.map((t) => t.registryId);
    expect(new Set(registered).size).toBe(trials.length);
    expect(trials.length).toBeGreaterThanOrEqual(14);
    // The MASLD substudy and the post hoc analysis are documents of trials.
    const substudy = trials.flatMap((t) => t.documents).filter((d) => d.sourceKey === 'SRC-051');
    expect(substudy.map((d) => d.role)).toEqual(['substudy_publication']);
  });

  /*
   * The TRIUMPH programme, which this record showed none of until 9 December
   * 2026. Nine named trials, not the five the refresh task named: the registry
   * is the authority on what exists, and a record that stopped at five would
   * have understated the programme by four trials and about 2,000 people.
   */
  it('holds the whole named TRIUMPH programme, read from the registry', () => {
    const triumph = trials.filter((t) => (t.acronym ?? '').startsWith('TRIUMPH-'));
    expect(triumph.map((t) => t.acronym).sort()).toEqual([
      'TRIUMPH-1',
      'TRIUMPH-2',
      'TRIUMPH-3',
      'TRIUMPH-4',
      'TRIUMPH-5',
      'TRIUMPH-6',
      'TRIUMPH-7',
      'TRIUMPH-8',
      'TRIUMPH-9',
    ]);
    for (const t of triumph) {
      expect(t.registryId, t.trialKey).toMatch(/^NCT\d{8}$/);
      expect(t.registryCheckedAt, t.trialKey).toBe('2026-12-09');
      // Every arm in the programme is labelled "Dose 1", "Dose 2" or an
      // escalation scheme, and the registry states no amount for any of them.
      expect(t.doseArmsText, t.trialKey).toBeNull();
      expect(t.documents.length, t.trialKey).toBeGreaterThan(0);
    }
  });

  /*
   * When the registry was read is not when the thing happened. TRIUMPH-4's
   * results were first posted on the day this record was read, and a record
   * that carried only one date could not say that.
   */
  it('keeps when a record was read apart from when its events happened', () => {
    for (const t of trials) {
      expect(t.registryCheckedAt, t.trialKey).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      if (t.startDate !== null) {
        expect(
          t.startDate <= t.registryCheckedAt,
          `${t.trialKey} starts after it was read`,
        ).toBe(true);
      }
      if (t.resultsPostedDate !== null) {
        expect(
          t.resultsPostedDate <= t.registryCheckedAt,
          `${t.trialKey} posts results after it was read`,
        ).toBe(true);
      }
    }
    const posted = trials.filter((t) => t.resultsPostedDate !== null).map((t) => t.registryId);
    expect(posted).toContain('NCT05931367');
  });

  it('keeps arm amounts out of every trial field that simple mode receives', () => {
    for (const t of trials) {
      for (const text of [t.population, t.design, t.comparator ?? '', t.notes ?? '']) {
        expect(text, t.trialKey).not.toMatch(AMOUNT);
      }
      for (const c of t.comparisons) {
        if (AMOUNT.test(c.aReports) || AMOUNT.test(c.bReports)) {
          expect(c.doseSpecific, c.comparisonKey).toBe(true);
        }
      }
    }
  });

  it('keeps arm amounts out of claim text, plain language and uncertainty', () => {
    for (const claim of retatrutide.claims) {
      expect(claim.claimText, claim.claimKey).not.toMatch(AMOUNT);
      expect(claim.plainLanguageText ?? '', claim.claimKey).not.toMatch(AMOUNT);
      expect(claim.uncertaintyText, claim.claimKey).not.toMatch(AMOUNT);
    }
  });

  it('records what happened to every earlier gap instead of deleting it', () => {
    const earlier = retatrutide.notYetSupported.slice(0, 8);
    for (const gap of earlier) expect(gap.resolution?.state, gap.statement).toBeTruthy();
    expect(retatrutide.notYetSupported.some((g) => /FULL TEXT NOT HELD/.test(JSON.stringify(g)))).toBe(true);
  });
});
