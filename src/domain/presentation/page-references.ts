import type { Citation, PublicClaim, SimpleProtocol } from '@/server/public/shapes';

/**
 * Every source a compound page rests on, collected once.
 *
 * Each section of a compound page already carries the citations behind that
 * section. What the page lacked was the whole list: the reader who wants to
 * know what the record is built from, rather than what one paragraph is built
 * from, had to open every drawer and keep their own tally.
 *
 * Two rules shape what this produces.
 *
 * The first is that a source is listed once, however many times the page
 * cites it, and the page says how much of itself rests on it. A list that
 * repeats a handbook eleven times tells the reader nothing about the handbook;
 * a list that says eleven statements cite it tells them where the weight sits.
 *
 * The second is that a statement and a reported protocol are counted apart.
 * They are different kinds of use: one is a claim the index makes with the
 * source behind it, the other is a regimen the source reported under its own
 * name. Summing them would produce a single number that means neither thing.
 */

/** How much of a page rests on one source. */
export interface ReferenceUse {
  /** Published statements on the page that cite this source. */
  readonly statements: number;
  /** Reported protocols on the page that cite this source. */
  readonly protocols: number;
  /** Distinct locators cited within the source, in the order first seen. */
  readonly locators: readonly string[];
}

export interface PageReference {
  /**
   * The citation as first seen, used for the source's title, authors, year and
   * type. Its own `locatorText` is not the reference's locator list: a source
   * cited at four pages has four, and `locators` carries them all.
   */
  readonly citation: Citation;
  readonly use: ReferenceUse;
}

/** References sharing a source type, as that type is labelled for readers. */
export interface ReferenceGroup {
  readonly typeLabel: string;
  readonly references: readonly PageReference[];
  readonly statements: number;
  readonly protocols: number;
}

interface Accumulator {
  citation: Citation;
  statements: Set<string>;
  protocols: Set<string>;
  locators: string[];
}

function take(map: Map<string, Accumulator>, citation: Citation): Accumulator {
  const held = map.get(citation.sourceKey);
  if (held !== undefined) return held;
  const fresh: Accumulator = {
    citation,
    statements: new Set<string>(),
    protocols: new Set<string>(),
    locators: [],
  };
  map.set(citation.sourceKey, fresh);
  return fresh;
}

function noteLocator(into: Accumulator, citation: Citation): void {
  const text = citation.locatorText;
  if (text === null) return;
  const trimmed = text.trim();
  if (trimmed.length === 0) return;
  if (into.locators.includes(trimmed)) return;
  into.locators.push(trimmed);
}

/**
 * Collect the page's references, grouped by source type.
 *
 * Groups are ordered by how much of the page rests on them, which puts the
 * sources a reader most wants to check first, and within a group the same
 * ordering applies. Ties fall back to the title, so the list is stable between
 * renders of the same record.
 */
export function collectPageReferences(
  claims: readonly PublicClaim[],
  protocols: readonly SimpleProtocol[],
): readonly ReferenceGroup[] {
  const sources = new Map<string, Accumulator>();

  for (const claim of claims) {
    for (const evidence of claim.evidence) {
      const held = take(sources, evidence.citation);
      held.statements.add(claim.id);
      noteLocator(held, evidence.citation);
    }
  }

  for (const protocol of protocols) {
    for (const citation of protocol.sources) {
      const held = take(sources, citation);
      held.protocols.add(protocol.id);
      noteLocator(held, citation);
    }
  }

  const byType = new Map<string, PageReference[]>();
  for (const held of sources.values()) {
    const reference: PageReference = {
      citation: held.citation,
      use: {
        statements: held.statements.size,
        protocols: held.protocols.size,
        locators: held.locators,
      },
    };
    const label = held.citation.sourceTypeLabel;
    const group = byType.get(label);
    if (group === undefined) byType.set(label, [reference]);
    else group.push(reference);
  }

  const groups: ReferenceGroup[] = [];
  for (const [typeLabel, references] of byType) {
    references.sort((a, b) => {
      const weight = b.use.statements - a.use.statements;
      if (weight !== 0) return weight;
      const reported = b.use.protocols - a.use.protocols;
      if (reported !== 0) return reported;
      return a.citation.sourceTitle.localeCompare(b.citation.sourceTitle);
    });
    groups.push({
      typeLabel,
      references,
      statements: references.reduce((n, r) => n + r.use.statements, 0),
      protocols: references.reduce((n, r) => n + r.use.protocols, 0),
    });
  }

  groups.sort((a, b) => {
    const weight = b.statements - a.statements;
    if (weight !== 0) return weight;
    const reported = b.protocols - a.protocols;
    if (reported !== 0) return reported;
    return a.typeLabel.localeCompare(b.typeLabel);
  });

  return groups;
}

/** The sentence under a reference saying what the page uses it for. */
export function useSentence(use: ReferenceUse): string {
  const parts: string[] = [];
  if (use.statements > 0) {
    parts.push(`${String(use.statements)} ${use.statements === 1 ? 'statement' : 'statements'}`);
  }
  if (use.protocols > 0) {
    parts.push(
      `${String(use.protocols)} reported ${use.protocols === 1 ? 'protocol' : 'protocols'}`,
    );
  }
  if (parts.length === 0) return 'Held, and not cited on this page.';
  return `Cited by ${parts.join(' and ')} on this page.`;
}
