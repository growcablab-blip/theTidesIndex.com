/**
 * The V1 content coverage matrix.
 *
 *   npm run qa:v1-coverage                 print the matrix
 *   npm run qa:v1-coverage -- --out docs/V1_CONTENT_COVERAGE.md
 *
 * One row per compound record, counted off the seed packets rather than the
 * database, so it runs with no Postgres and answers the same question before
 * and after a seed: **what does this compound record actually contain, and is
 * it fit to be public.**
 *
 * It grades nothing scientific. A low count is not a failing record; several
 * compounds in this library genuinely have little evidence, and the mandate for
 * those is an intentionally complete limited-evidence page rather than a padded
 * one. What the matrix catches is the other thing: a record that is public, or
 * linked from a published guide, while a section a reader will open is empty.
 *
 * `readiness` is therefore a statement about completeness of structure, never
 * about weight of evidence:
 *
 *   COMPLETE                   every structural section has something in it
 *   COMPLETE — LIMITED EVIDENCE  the same, on a record with little evidence
 *   INCOMPLETE                 a section a reader would open is empty
 *
 * A record cannot reach either COMPLETE state without an unknowns summary,
 * because "what remains uncertain" is the section this index exists to fill.
 */
import { writeFileSync } from 'node:fs';
import { seedData } from '@db/seed/seed-data';
import { PROTOCOL_GUIDES, isGuideReady } from '@/domain/showcase/protocol-guides';
import { EXPOSED_COMPOUNDS } from '@/server/public/guide-research';

type EvidenceClass = 'human' | 'preclinical' | 'reference_opinion';

const evidenceClassByKey = new Map<string, EvidenceClass>(
  seedData.evidenceTypes.map((t) => [t.key, t.evidenceClass]),
);

/** Compound slugs a finished guide links to, with the guides that do it. */
/** How many source-linked statements each quality topic holds, from the packets. */
const qualityClaimCount = new Map<string, number>(
  seedData.evidencePackets.map((p) => [p.qualityKey, p.claims.length]),
);

const guideLinks = new Map<string, string[]>();
for (const guide of PROTOCOL_GUIDES.filter(isGuideReady)) {
  for (const slug of guide.compoundSlugs) {
    guideLinks.set(slug, [...(guideLinks.get(slug) ?? []), guide.title]);
  }
}

export interface CoverageRow {
  readonly slug: string;
  readonly name: string;
  readonly overview: boolean;
  readonly simple: boolean;
  readonly practitioner: boolean;
  readonly unknowns: boolean;
  readonly aliases: number;
  readonly claims: number;
  readonly mechanismClaims: number;
  readonly safetyClaims: number;
  readonly human: number;
  readonly preclinical: number;
  readonly reference: number;
  readonly protocols: number;
  readonly routes: number;
  readonly regulatory: number;
  readonly gaps: number;
  readonly disagreements: number;
  readonly sources: number;
  readonly trials: number;
  readonly guides: readonly string[];
  readonly exposed: boolean;
  readonly readiness: 'COMPLETE' | 'COMPLETE — LIMITED EVIDENCE' | 'INCOMPLETE';
  readonly missing: readonly string[];
}

/** Trial records are held in their own packets, one packet per compound. */
function trialsFor(peptideKey: string): number {
  let n = 0;
  for (const packet of seedData.trialPackets) {
    if (packet.peptideKey === peptideKey) n += packet.trials.length;
  }
  return n;
}

export function coverageRows(): readonly CoverageRow[] {
  const byKey = new Map(seedData.compoundPackets.map((p) => [p.peptideKey, p]));

  return seedData.peptides
    .map((peptide): CoverageRow => {
      const packet = byKey.get(peptide.peptideKey);
      const guides = guideLinks.get(peptide.slug) ?? [];
      const exposed = EXPOSED_COMPOUNDS.has(peptide.slug);

      if (packet === undefined) {
        return {
          slug: peptide.slug,
          name: peptide.canonicalName,
          overview: false,
          simple: false,
          practitioner: false,
          unknowns: false,
          aliases: peptide.aliases?.length ?? 0,
          claims: 0,
          mechanismClaims: 0,
          safetyClaims: 0,
          human: 0,
          preclinical: 0,
          reference: 0,
          protocols: 0,
          routes: 0,
          regulatory: 0,
          gaps: 0,
          disagreements: 0,
          sources: 0,
          trials: trialsFor(peptide.peptideKey),
          guides,
          exposed,
          readiness: 'INCOMPLETE',
          missing: ['no evidence packet'],
        };
      }

      let human = 0;
      let preclinical = 0;
      let reference = 0;
      const locations = new Set<string>();

      for (const claim of packet.claims) {
        for (const evidence of claim.evidence) {
          const cls = evidenceClassByKey.get(evidence.evidenceTypeKey);
          if (cls === 'human') human += 1;
          else if (cls === 'preclinical') preclinical += 1;
          else reference += 1;
          locations.add(evidence.locationKey);
        }
      }
      for (const protocol of packet.protocols) locations.add(protocol.locationKey);

      // Distinct sources, derived from the packet's own location register.
      const sourceOfLocation = new Map(packet.locations.map((l) => [l.key, l.sourceKey]));
      const sources = new Set(
        [...locations].map((key) => sourceOfLocation.get(key)).filter((s) => s !== undefined),
      );

      const mechanismClaims = packet.claims.filter(
        (c) => c.claimCategory !== null && c.claimCategory.includes('mechanism'),
      ).length;
      const safetyClaims = packet.claims.filter((c) => c.claimCategory === 'safety').length;

      const missing: string[] = [];
      if (packet.compound.shortDescription.length === 0) missing.push('overview');
      if (packet.compound.unknownsSummary.length === 0) missing.push('unknowns summary');
      if (packet.notYetSupported.length === 0) missing.push('recorded gaps');
      if (packet.routes.length === 0) missing.push('route context');
      if (safetyClaims === 0 && packet.protocols.every((p) => p.safetyNotes === null))
        missing.push('safety context');
      if (packet.regulatory.length === 0) missing.push('regulatory context');
      if (sources.size === 0) missing.push('sources');

      // "Limited evidence" is a statement about the library, not about the
      // compound: one source and no human evidence means a reader should be
      // told plainly that this is all there is.
      const limited = sources.size <= 2 || human === 0;

      const readiness =
        missing.length > 0
          ? 'INCOMPLETE'
          : limited
            ? 'COMPLETE — LIMITED EVIDENCE'
            : 'COMPLETE';

      return {
        slug: peptide.slug,
        name: peptide.canonicalName,
        overview: packet.compound.shortDescription.length > 0,
        simple: packet.compound.simpleSummary.length > 0,
        practitioner: packet.compound.practitionerSummary.length > 0,
        unknowns: packet.compound.unknownsSummary.length > 0,
        aliases: packet.compound.aliases.length,
        claims: packet.claims.length,
        mechanismClaims,
        safetyClaims,
        human,
        preclinical,
        reference,
        protocols: packet.protocols.length,
        routes: packet.routes.length,
        regulatory: packet.regulatory.length,
        gaps: packet.notYetSupported.length,
        disagreements: packet.disagreements.length,
        sources: sources.size,
        trials: trialsFor(peptide.peptideKey),
        guides,
        exposed,
        readiness,
        missing,
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

function markdown(rows: readonly CoverageRow[]): string {
  const today = new Date().toISOString().slice(0, 10);
  const complete = rows.filter((r) => r.readiness !== 'INCOMPLETE').length;
  const exposed = rows.filter((r) => r.exposed).length;
  const guideLinked = rows.filter((r) => r.guides.length > 0).length;

  const out: string[] = [];
  out.push('# V1 CONTENT COVERAGE');
  out.push('');
  out.push(`Generated by \`npm run qa:v1-coverage\` on ${today}. Do not edit by hand.`);
  out.push('');
  out.push(
    'Counted off the seed packets, not the database, so it answers the same question ' +
      'with or without Postgres running. Readiness is about completeness of structure, ' +
      'never weight of evidence: a compound with one source can be COMPLETE — LIMITED ' +
      'EVIDENCE, and that is a finished page.',
  );
  out.push('');
  out.push('## Summary');
  out.push('');
  out.push('| | |');
  out.push('|---|---|');
  out.push(`| Compound records | ${rows.length} |`);
  out.push(`| Structurally complete | ${complete} |`);
  out.push(`| Incomplete | ${rows.length - complete} |`);
  out.push(`| Linked from a published guide | ${guideLinked} |`);
  out.push(`| Exposed on the public surface | ${exposed} |`);
  out.push('');
  out.push('## Matrix');
  out.push('');
  out.push(
    '| Compound | Claims | Human | Precl | Ref | Protocols | Routes | Gaps | Disag | Sources | Trials | Reg | Guide | Public | Readiness |',
  );
  out.push(
    '|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|---|',
  );
  for (const r of rows) {
    out.push(
      `| ${r.name} | ${r.claims} | ${r.human} | ${r.preclinical} | ${r.reference} | ${r.protocols} | ${r.routes} | ${r.gaps} | ${r.disagreements} | ${r.sources} | ${r.trials} | ${r.regulatory} | ${r.guides.length > 0 ? 'yes' : ''} | ${r.exposed ? 'yes' : ''} | ${r.readiness} |`,
    );
  }
  out.push('');
  out.push('## What each incomplete record is missing');
  out.push('');
  const incomplete = rows.filter((r) => r.readiness === 'INCOMPLETE');
  if (incomplete.length === 0) {
    out.push('Nothing. Every record carries every structural section.');
  } else {
    out.push('| Compound | Missing | Guide-linked |');
    out.push('|---|---|---|');
    for (const r of incomplete) {
      out.push(
        `| ${r.name} | ${r.missing.join(', ')} | ${r.guides.length > 0 ? r.guides.join('; ') : ''} |`,
      );
    }
  }
  out.push('');
  out.push('## Compounds named on a guide that do not link');
  out.push('');
  const normalise = (value: string): string => value.toLowerCase().replace(/[^a-z0-9]/g, '');
  const registerNames = new Set<string>();
  for (const peptide of seedData.peptides) {
    registerNames.add(normalise(peptide.slug));
    registerNames.add(normalise(peptide.canonicalName));
    for (const alias of peptide.aliases ?? []) registerNames.add(normalise(alias.alias));
  }
  const missingRecord: string[] = [];
  const withheld: string[] = [];
  for (const guide of PROTOCOL_GUIDES.filter(isGuideReady)) {
    for (const name of guide.compounds) {
      const reason = guide.notLinked?.[name];
      if (reason !== undefined) {
        withheld.push(`- **${name}** (${guide.title}) — ${reason}`);
        continue;
      }
      if (!registerNames.has(normalise(name))) missingRecord.push(`${name} (${guide.title})`);
    }
  }
  out.push('A name here does not become a link on the guide page. Nothing is invented to make one.');
  out.push('');
  out.push('### No register record held');
  out.push('');
  if (missingRecord.length === 0) {
    out.push('None. Every other name the ready guides print resolves to a record.');
  } else {
    out.push('Work not yet done. Each of these is a compound the index does not hold.');
    out.push('');
    for (const o of [...new Set(missingRecord)].sort()) out.push(`- ${o}`);
  }
  out.push('');
  out.push('### Deliberately not linked');
  out.push('');
  if (withheld.length === 0) {
    out.push('None.');
  } else {
    out.push(
      'A record exists that the printed name does not resolve to: a similar name for a different compound, or a route the record does not cover. Linking would hand a reader evidence that is not about what the card names, so the name stays plain text.',
    );
    out.push('');
    for (const w of [...new Set(withheld)].sort()) out.push(w);
  }
  out.push('');

  /*
   * The quality area, held to the same rule as the guides.
   *
   * A quality topic with no source-linked statement is not a defect: no source
   * this index holds supports one, and inventing content is the thing the
   * editorial policy exists to forbid. What is a defect is an empty topic that
   * does not say why it is empty, because the page then falls back to general
   * wording and a reader cannot tell a document nobody acquired from a
   * defective copy from a monograph nobody can lawfully obtain.
   */
  out.push('## Quality topics');
  out.push('');
  const withStatements: string[] = [];
  const explained: string[] = [];
  const unexplained: string[] = [];
  for (const topic of [...seedData.qualityTopics].sort((a, b) => a.sortOrder - b.sortOrder)) {
    const claims = qualityClaimCount.get(topic.qualityKey) ?? 0;
    if (claims > 0) {
      withStatements.push(`- **${topic.name}** — ${String(claims)} statements`);
      continue;
    }
    if (topic.notYetRecorded === null) {
      unexplained.push(`- **${topic.name}** (${topic.qualityKey})`);
      continue;
    }
    explained.push(`- **${topic.name}** — ${topic.notYetRecorded.statement}`);
  }
  out.push(
    `${String(withStatements.length)} of ${String(seedData.qualityTopics.length)} topics carry source-linked statements. ${String(explained.length)} record why they carry none. ${String(unexplained.length)} do neither.`,
  );
  out.push('');
  out.push('### Carrying statements');
  out.push('');
  for (const w of withStatements) out.push(w);
  out.push('');
  out.push('### Empty, with the reason recorded');
  out.push('');
  if (explained.length === 0) out.push('None.');
  else for (const e of explained) out.push(e);
  out.push('');
  out.push('### Empty, with no reason recorded');
  out.push('');
  if (unexplained.length === 0) {
    out.push('None. Every empty topic says what is missing and what would close it.');
  } else {
    out.push(
      'Each of these renders general wording a reader cannot act on. A recorded reason names the document that would close it.',
    );
    out.push('');
    for (const u of unexplained) out.push(u);
  }
  out.push('');
  return out.join('\n');
}

const outIndex = process.argv.indexOf('--out');
const text = markdown(coverageRows());
if (outIndex !== -1 && process.argv[outIndex + 1] !== undefined) {
  writeFileSync(process.argv[outIndex + 1] as string, `${text}\n`, 'utf8');
  process.stdout.write(`wrote ${process.argv[outIndex + 1] as string}\n`);
} else {
  process.stdout.write(`${text}\n`);
}
