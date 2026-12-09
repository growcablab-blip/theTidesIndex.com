/**
 * What the combination page is allowed to say in its own voice.
 *
 * Phase 1D rewrote the public copy. The risk of a voice pass is that prose
 * drifts ahead of the records — a headline that promises more than the sources
 * do, or a subtitle that names a research area nothing on the page supports.
 * The subtitle is the most-read line on the page and is therefore the one
 * checked hardest here.
 *
 * The objective texts below are the combination records as the register
 * publishes them. If a record is reworded upstream so the subtitle stops being
 * supported, this fails.
 */
import { describe, expect, it } from 'vitest';
import { seedData } from '@db/seed/seed-data';
import {
  attributeNames,
  matchTerms,
  STACK_DEFINITIONS,
  stackDefinition,
  stacksForCompound,
  type StackDefinition,
} from '@/server/public/stacks';

/*
 * The corpus every subtitle is checked against, derived rather than typed.
 *
 * The first version of this file listed the BPC-157 + TB-500 objectives by
 * hand. That worked for one page and would have rotted at the second: a
 * hand-kept corpus is a copy of the records, and a copy drifts. This rebuilds
 * it from the seed packets using the same functions the page itself uses, so a
 * subtitle can only say what some record on that page actually says.
 *
 * The selection below mirrors `readStackPage`: a protocol counts when it
 * carries combination text that names another member of the same stack. A note
 * about standard care, or about a compound outside the stack, is not a report
 * of the combination and contributes no vocabulary.
 */

const packets = new Map(seedData.compoundPackets.map((p) => [p.peptideKey, p]));

/** Every name a member can be matched by: register aliases and packet aliases alike. */
function termsFor(slug: string): readonly string[] {
  const entry = seedData.peptides.find((p) => p.slug === slug);
  if (entry === undefined) return [];
  const aliases = [
    ...entry.aliases.map((a) => a.alias),
    ...(packets.get(slug)?.compound.aliases ?? []).map((a) => a.alias),
  ];
  return matchTerms(entry.canonicalName, aliases);
}

function canonicalName(slug: string): string {
  return seedData.peptides.find((p) => p.slug === slug)?.canonicalName ?? slug;
}

/** The objectives of the records a stack page would show as combination reports. */
export function combinationObjectives(stack: StackDefinition): readonly string[] {
  const termsBySlug = new Map<string, readonly string[]>(
    stack.memberSlugs.map((slug) => [slug, termsFor(slug)]),
  );
  const nameBySlug = new Map<string, string>(
    stack.memberSlugs.map((slug) => [slug, canonicalName(slug)]),
  );

  const objectives: string[] = [];
  for (const slug of stack.memberSlugs) {
    for (const protocol of packets.get(slug)?.protocols ?? []) {
      const text = protocol.combinationsText;
      if (text === undefined || text === null || text === '') continue;
      const { partnerNames, ambiguousNames } = attributeNames(text, slug, termsBySlug, nameBySlug);
      if (partnerNames.length === 0 && ambiguousNames.length === 0) continue;
      objectives.push(protocol.objectiveContext);
    }
  }
  return objectives;
}

/*
 * Words a subtitle may use in the page's own voice.
 *
 * Short and closed on purpose. Every addition here is a word the records no
 * longer have to support, so the list is the exact size of the licence this
 * test grants: naming what the page is, never what the compounds do.
 */
const PAGE_VOICE = new Set(['research', 'reported', 'sources', 'source', 'records', 'held']);

/** Words a subtitle must find in the records, longest-first so prefixes do not mask. */
function substantiveWords(subtitle: string): readonly string[] {
  return [
    ...new Set(
      subtitle
        .toLowerCase()
        .split(/[^a-z0-9+]+/)
        .filter((w) => w.length >= 4 && !PAGE_VOICE.has(w)),
    ),
  ];
}

const corpus = combinationObjectives(stackDefinition('bpc-157-tb-500') as StackDefinition)
  .join(' ')
  .toLowerCase();

describe('the BPC-157 + TB-500 subtitle', () => {
  const stack = stackDefinition('bpc-157-tb-500');

  it('is registered', () => {
    expect(stack).not.toBeNull();
  });

  it.each(['recovery', 'tissue', 'repair'])(
    'says "%s" only because the records do',
    (term) => {
      expect(stack?.subtitle.toLowerCase()).toContain(term);
      expect(corpus, `no combination record mentions "${term}"`).toContain(term);
    },
  );

  it('does not promise an outcome, a benefit or a use', () => {
    const forbidden = [
      'heals',
      'treats',
      'cures',
      'effective',
      'proven',
      'works',
      'improves',
      'boosts',
      'accelerates',
      'recommended',
      'optimal',
      'best',
      'safe',
    ];
    const text = `${stack?.title ?? ''} ${stack?.subtitle ?? ''} ${stack?.summary ?? ''}`.toLowerCase();
    for (const word of forbidden) {
      expect(text, `register copy claims "${word}"`).not.toContain(word);
    }
  });

  it('keeps the headline free of the naming ambiguity', () => {
    // The ambiguity belongs beside the headline, not inside it: an H1 is not
    // a place to litigate what a source meant. The page carries the note.
    expect(stack?.title).toBe('BPC-157 + TB-500');
    expect(stack?.title.toLowerCase()).not.toContain('thymosin');
  });

  it('still covers thymosin beta-4 as a member, so the note has something to explain', () => {
    expect(stack?.memberSlugs).toContain('thymosin-beta-4');
    expect(stack?.memberSlugs).toContain('tb-500');
  });
});

describe('the register', () => {
  it('gives every stack a headline, a subtitle and at least two compounds', () => {
    for (const s of STACK_DEFINITIONS) {
      expect(s.title.length).toBeGreaterThan(0);
      expect(s.subtitle.length).toBeGreaterThan(0);
      expect(s.memberSlugs.length).toBeGreaterThanOrEqual(2);
    }
  });

  it('finds a compound its combination pages', () => {
    expect(stacksForCompound('bpc-157').map((s) => s.slug)).toContain('bpc-157-tb-500');
    expect(stacksForCompound('semaglutide')).toEqual([]);
  });

  it('gives every stack a distinct slug and headline', () => {
    const slugs = STACK_DEFINITIONS.map((s) => s.slug);
    const titles = STACK_DEFINITIONS.map((s) => s.title);
    expect(new Set(slugs).size).toBe(slugs.length);
    expect(new Set(titles).size).toBe(titles.length);
  });

  it('names only compounds the register holds', () => {
    const slugs = new Set(seedData.peptides.map((p) => p.slug));
    for (const stack of STACK_DEFINITIONS) {
      for (const member of stack.memberSlugs) {
        expect(slugs.has(member), `${stack.slug} names ${member}`).toBe(true);
      }
    }
  });

  it('names no compound twice in one stack', () => {
    for (const stack of STACK_DEFINITIONS) {
      expect(new Set(stack.memberSlugs).size, stack.slug).toBe(stack.memberSlugs.length);
    }
  });
});

/*
 * The rule that keeps the register honest, applied to every page.
 *
 * A combination page is the one surface where prose can manufacture a claim
 * out of nothing: put two compounds side by side under a confident subtitle
 * and the reader supplies the recommendation themselves. So the register is
 * allowed no vocabulary of its own. If a page shows no report of its own
 * members being used together, it has no corpus, and the first case below is
 * the one that fails — which is the point: that page should not exist.
 */
describe('every combination page', () => {
  it.each(STACK_DEFINITIONS.map((s) => [s.slug, s] as const))(
    '%s rests on at least one held report of its own members together',
    (_slug, stack) => {
      expect(combinationObjectives(stack).length).toBeGreaterThan(0);
    },
  );

  it.each(STACK_DEFINITIONS.map((s) => [s.slug, s] as const))(
    '%s says nothing in its subtitle the records do not say',
    (_slug, stack) => {
      const text = combinationObjectives(stack).join(' ').toLowerCase();
      for (const word of substantiveWords(stack.subtitle)) {
        expect(text, `no record on ${stack.slug} mentions "${word}"`).toContain(word);
      }
    },
  );

  it.each(STACK_DEFINITIONS.map((s) => [s.slug, s] as const))(
    '%s promises no outcome, benefit or use',
    (_slug, stack) => {
      const forbidden = [
        'heals',
        'treats',
        'cures',
        'effective',
        'proven',
        'works',
        'improves',
        'boosts',
        'accelerates',
        'recommended',
        'optimal',
        'best',
        'safe',
        'synergy',
        'synergistic',
        'should',
      ];
      const text = `${stack.title} ${stack.subtitle} ${stack.summary}`.toLowerCase();
      for (const word of forbidden) {
        expect(text, `${stack.slug} claims "${word}"`).not.toContain(word);
      }
    },
  );

  /*
   * No amount anywhere in the register. A combination page is where a reader
   * is most likely to read two figures as one regimen, and the register is
   * application code: nothing in it has been through review.
   */
  it.each(STACK_DEFINITIONS.map((s) => [s.slug, s] as const))(
    '%s states no amount',
    (_slug, stack) => {
      const text = `${stack.title} ${stack.subtitle} ${stack.summary}`;
      expect(text).not.toMatch(/\d+\s*(mcg|\u00b5g|ug|mg|g|ml|iu|units)\b/i);
    },
  );
});
