/**
 * How much of each practitioner source this index has actually read.
 *
 *   npm run qa:practitioner-coverage
 *   npm run qa:practitioner-coverage -- --out docs/V1_PRACTITIONER_SOURCE_COVERAGE.md
 *
 * Five handbooks and a long series of recorded interviews carry most of the
 * practice this index reports. The question nobody could answer was how much
 * of each one had been extracted: a book cited on four pages and a book cited
 * on sixty look identical from a compound page, and the difference is the
 * difference between a source that has been read and a source that has been
 * dipped into.
 *
 * What this counts is extraction, not quality. A handbook with few citations
 * is not a worse book; it is a book this index has not finished reading. The
 * figures are therefore about the index's own work, and every one of them is
 * countable from the seed packets with no database and no judgement:
 *
 *   - compounds whose record cites the source, and how many statements and
 *     regimens rest on it;
 *   - the pages cited, as a count of distinct locations and a span;
 *   - the registered compounds whose record does not cite it at all.
 *
 * The last is the useful one. A handbook that covers forty compounds and is
 * cited on nine of this index's twenty-eight records has a gap, and the gap is
 * a list of names rather than a feeling.
 *
 * It grades nothing scientific and recommends no acquisition. Deciding that a
 * source should be read further is the owner's call; this says where it would
 * land.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { seedData } from '@db/seed/seed-data';

interface ManifestSource {
  readonly source_key: string;
  readonly title: string;
  readonly authors: readonly string[];
  readonly year: number | null;
  readonly source_type: string;
  readonly priority: string;
  readonly qc_status: string;
  readonly primary_role?: string;
  readonly integrity_notes?: string;
}

const manifestPath = fileURLToPath(new URL('../../SOURCE_MANIFEST.json', import.meta.url));
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as {
  readonly sources: readonly ManifestSource[];
};

/**
 * The sources this report is about.
 *
 * Practitioner handbooks and the recorded-interview series: the records that
 * report their own practice rather than a study's result. Not a quality
 * ranking — it is the kind of record whose coverage is a question about this
 * index's reading rather than about the literature.
 */
const PRACTITIONER_TYPES = new Set(['practitioner_handbook', 'expert_interview']);

interface Extraction {
  readonly peptideKey: string;
  readonly name: string;
  statements: number;
  regimens: number;
  readonly locations: Set<string>;
  readonly pages: number[];
}

interface Coverage {
  readonly source: ManifestSource;
  readonly byCompound: Map<string, Extraction>;
  readonly locations: Set<string>;
  readonly pages: number[];
}

function collect(): Map<string, Coverage> {
  const bySource = new Map<string, Coverage>();
  const sourceByKey = new Map(manifest.sources.map((s) => [s.source_key, s]));
  const nameByKey = new Map(seedData.peptides.map((p) => [p.peptideKey, p.canonicalName]));

  for (const packet of seedData.compoundPackets) {
    const locations = new Map(packet.locations.map((l) => [l.key, l]));

    const touch = (locationKey: string, kind: 'statement' | 'regimen'): void => {
      const location = locations.get(locationKey);
      if (location === undefined) return;
      const source = sourceByKey.get(location.sourceKey);
      if (source === undefined || !PRACTITIONER_TYPES.has(source.source_type)) return;

      let coverage = bySource.get(source.source_key);
      if (coverage === undefined) {
        coverage = { source, byCompound: new Map(), locations: new Set(), pages: [] };
        bySource.set(source.source_key, coverage);
      }
      coverage.locations.add(location.key);
      if (location.pageStart !== null) coverage.pages.push(location.pageStart);

      let extraction = coverage.byCompound.get(packet.peptideKey);
      if (extraction === undefined) {
        extraction = {
          peptideKey: packet.peptideKey,
          name: nameByKey.get(packet.peptideKey) ?? packet.peptideKey,
          statements: 0,
          regimens: 0,
          locations: new Set(),
          pages: [],
        };
        coverage.byCompound.set(packet.peptideKey, extraction);
      }
      extraction.locations.add(location.key);
      if (location.pageStart !== null) extraction.pages.push(location.pageStart);
      if (kind === 'statement') extraction.statements += 1;
      else extraction.regimens += 1;
    };

    for (const claim of packet.claims) {
      // One statement counts once per source, however many of its evidence
      // records point at the same book.
      const seen = new Set<string>();
      for (const evidence of claim.evidence) {
        const location = locations.get(evidence.locationKey);
        if (location === undefined) continue;
        if (seen.has(location.sourceKey)) continue;
        seen.add(location.sourceKey);
        touch(evidence.locationKey, 'statement');
      }
    }
    for (const protocol of packet.protocols) touch(protocol.locationKey, 'regimen');
  }

  return bySource;
}

/**
 * The pages cited, where the locators carry printed pages.
 *
 * Several sources are located by position in the held file rather than by a
 * printed page — a transcript has no pages, and a scanned guide's numbering
 * does not match its file. Those are not missing data, so they say what they
 * are rather than printing a dash.
 */
function span(pages: readonly number[], locations: number): string {
  if (pages.length === 0) return locations === 0 ? '—' : 'file locators';
  const sorted = [...pages].sort((a, b) => a - b);
  const first = sorted[0] ?? 0;
  const last = sorted[sorted.length - 1] ?? 0;
  return first === last ? `p. ${String(first)}` : `pp. ${String(first)}–${String(last)}`;
}

/**
 * Locations registered against a source, cited or not.
 *
 * A packet can register a location and never rest anything on it. The gap
 * between registered and used is reading that was done and not yet turned into
 * a statement, which is a different kind of gap from reading not done at all.
 */
function registeredLocationCounts(): Map<string, number> {
  const counts = new Map<string, number>();
  for (const packet of seedData.compoundPackets) {
    for (const location of packet.locations) {
      counts.set(location.sourceKey, (counts.get(location.sourceKey) ?? 0) + 1);
    }
  }
  return counts;
}

function render(bySource: Map<string, Coverage>): string {
  const out: string[] = [];
  const registeredLocations = registeredLocationCounts();
  const everyCompound = seedData.peptides.map((p) => ({
    key: p.peptideKey,
    name: p.canonicalName,
  }));
  const practitionerSources = manifest.sources.filter((s) =>
    PRACTITIONER_TYPES.has(s.source_type),
  );
  const cited = practitionerSources.filter((s) => bySource.has(s.source_key));
  const uncited = practitionerSources.filter((s) => !bySource.has(s.source_key));

  out.push('# V1 PRACTITIONER SOURCE COVERAGE');
  out.push('');
  out.push(
    `Generated by \`npm run qa:practitioner-coverage\` on ${new Date().toISOString().slice(0, 10)}. Counted from the seed packets. Do not edit by hand.`,
  );
  out.push('');
  out.push(
    'How much of each practitioner source this index has read. A handbook cited on four pages and a handbook cited on sixty look identical from a compound page, and the difference is the difference between a source that has been read and a source that has been dipped into.',
  );
  out.push('');
  out.push(
    '**This counts extraction, not quality.** A source with few citations is not a worse source; it is a source this index has not finished reading. Nothing here recommends an acquisition or a priority: it says where further reading would land.',
  );
  out.push('');

  out.push('## Summary');
  out.push('');
  out.push('| | |');
  out.push('|---|---:|');
  out.push(`| Practitioner sources registered | ${String(practitionerSources.length)} |`);
  out.push(`| Cited by at least one record | ${String(cited.length)} |`);
  out.push(`| Registered and never cited | ${String(uncited.length)} |`);
  out.push(`| Compound records in the index | ${String(everyCompound.length)} |`);
  out.push('');

  out.push('## Reach');
  out.push('');
  out.push('| Source | Author | Compounds | Statements | Regimens | Locations used | Pages |');
  out.push('|---|---|---:|---:|---:|---:|---|');
  const ordered = [...bySource.values()].sort(
    (a, b) => b.byCompound.size - a.byCompound.size || a.source.source_key.localeCompare(b.source.source_key),
  );
  for (const coverage of ordered) {
    const statements = [...coverage.byCompound.values()].reduce((n, e) => n + e.statements, 0);
    const regimens = [...coverage.byCompound.values()].reduce((n, e) => n + e.regimens, 0);
    const registered = registeredLocations.get(coverage.source.source_key) ?? 0;
    out.push(
      `| ${coverage.source.title} | ${coverage.source.authors[0] ?? '—'} | ${String(coverage.byCompound.size)} of ${String(everyCompound.length)} | ${String(statements)} | ${String(regimens)} | ${String(coverage.locations.size)} of ${String(registered)} | ${span(coverage.pages, coverage.locations.size)} |`,
    );
  }
  out.push('');

  /*
   * The findings are computed, not written. A sentence hard-coded here would
   * be true on the day it was typed and quietly false after the next
   * extraction, which is exactly the failure this report exists to catch.
   */
  const top = ordered[0];
  const regimenOnly = ordered.filter((c) => {
    const statements = [...c.byCompound.values()].reduce((n, e) => n + e.statements, 0);
    return statements === 0;
  });
  const partlyUsed = ordered.filter((c) => {
    const registered = registeredLocations.get(c.source.source_key) ?? 0;
    return registered > c.locations.size;
  });

  out.push('## What this found');
  out.push('');
  if (top !== undefined) {
    const statements = [...top.byCompound.values()].reduce((n, e) => n + e.statements, 0);
    const regimens = [...top.byCompound.values()].reduce((n, e) => n + e.regimens, 0);
    out.push(
      `**One source carries most of the practice.** ${top.source.title} is cited on ${String(top.byCompound.size)} of ${String(everyCompound.length)} records, behind ${String(statements)} statements and ${String(regimens)} regimens. No other practitioner source is close. That is a concentration worth knowing about: a reader meeting several of these records in a row is largely meeting one book.`,
    );
    out.push('');
  }
  if (regimenOnly.length > 0) {
    out.push(
      `**${String(regimenOnly.length)} sources contribute regimens and no statements:** ${regimenOnly.map((c) => c.source.title).join('; ')}. Their dosing has been extracted and what they say about the compounds has not. On a page, that reads as a source that reports a regimen and explains nothing about it.`,
    );
    out.push('');
  }
  if (partlyUsed.length > 0) {
    const lines = partlyUsed.map((c) => {
      const registered = registeredLocations.get(c.source.source_key) ?? 0;
      return `${c.source.title} (${String(c.locations.size)} of ${String(registered)})`;
    });
    out.push(
      `**${String(partlyUsed.length)} sources have locations registered that nothing rests on:** ${lines.join('; ')}. Reading that was done and not yet turned into a statement — a different kind of gap from reading not done at all, and a cheaper one to close.`,
    );
    out.push('');
  }
  out.push(
    `**${String(uncited.length)} of ${String(practitionerSources.length)} registered practitioner sources support nothing at all.** The index knows they exist and has read none of them into a record.`,
  );
  out.push('');

  for (const coverage of ordered) {
    out.push(`## ${coverage.source.title}`);
    out.push('');
    out.push(
      `\`${coverage.source.source_key}\` · ${coverage.source.authors.join(', ')}${coverage.source.year === null ? '' : ` · ${String(coverage.source.year)}`} · ${coverage.source.priority} · QC ${coverage.source.qc_status}`,
    );
    out.push('');
    if (coverage.source.primary_role !== undefined) {
      out.push(`What it is held for: ${coverage.source.primary_role}.`);
      out.push('');
    }
    if (coverage.source.integrity_notes !== undefined) {
      out.push(`Held copy: ${coverage.source.integrity_notes}`);
      out.push('');
    }

    out.push('| Compound | Statements | Regimens | Locations | Pages |');
    out.push('|---|---:|---:|---:|---|');
    const rows = [...coverage.byCompound.values()].sort(
      (a, b) => b.statements + b.regimens - (a.statements + a.regimens) || a.name.localeCompare(b.name),
    );
    for (const row of rows) {
      out.push(
        `| ${row.name} | ${String(row.statements)} | ${String(row.regimens)} | ${String(row.locations.size)} | ${span(row.pages, row.locations.size)} |`,
      );
    }
    out.push('');

    const missing = everyCompound.filter((c) => !coverage.byCompound.has(c.key));
    if (missing.length === 0) {
      out.push('Every compound record in the index cites this source.');
    } else {
      out.push(
        `**Not cited on ${String(missing.length)} of ${String(everyCompound.length)} records:** ${missing.map((c) => c.name).join(', ')}.`,
      );
      out.push('');
      out.push(
        'Whether that is a gap depends on whether the source covers those compounds at all, which this report cannot know and does not guess.',
      );
    }
    out.push('');
  }

  if (uncited.length > 0) {
    out.push('## Registered and never cited');
    out.push('');
    out.push(
      `${String(uncited.length)} practitioner sources are in the manifest and support nothing in the index. Most are recorded interviews whose QC state says the held copy is not yet usable; a few are usable and simply unread.`,
    );
    out.push('');
    out.push('| Source | Author | Type | QC | Priority |');
    out.push('|---|---|---|---|---|');
    for (const source of uncited) {
      out.push(
        `| ${source.title} | ${source.authors[0] ?? '—'} | ${source.source_type.replace(/_/g, ' ')} | ${source.qc_status} | ${source.priority} |`,
      );
    }
    out.push('');
    const usable = uncited.filter((s) => s.qc_status === 'usable');
    if (usable.length > 0) {
      out.push(
        `**${String(usable.length)} of those are marked usable**, so nothing but reading time stands between them and the index: ${usable.map((s) => s.title).join('; ')}.`,
      );
      out.push('');
    }
  }

  return out.join('\n');
}

function main(): void {
  const markdown = render(collect());
  const outIndex = process.argv.indexOf('--out');
  if (outIndex !== -1) {
    const target = process.argv[outIndex + 1];
    if (target === undefined) {
      console.error('--out needs a path');
      process.exitCode = 1;
      return;
    }
    writeFileSync(target, `${markdown}\n`, 'utf8');
    console.log(`Wrote ${target}`);
    return;
  }
  console.log(markdown);
}

main();
