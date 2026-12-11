/**
 * Where a search result goes on the public surface, and what it says when it
 * goes nowhere.
 *
 * The search service indexes every published record and knows nothing about
 * surfaces. The public surface serves a strict subset. Two failures sit either
 * side of that gap and the page can only avoid one at a time by accident:
 *
 *   a result that links to a page the surface refuses, which is a 404 for a
 *   reader who did nothing wrong;
 *   a result dropped because it cannot be linked, which tells a reader
 *   searching for a compound this index holds that it holds nothing.
 *
 * The rule here takes the second path on purpose: the result stays and says
 * why it does not open. These cases hold that, hold the wording to being about
 * the index rather than about the compound, and hold the entity list to what
 * this surface can actually serve.
 */
import { describe, expect, it } from 'vitest';
import { describeKind, destinationFor, PUBLIC_ENTITY_TYPES } from '@/domain/showcase/search-destinations';
import { EXPOSED_COMPOUNDS, HELD_COMPOUNDS } from '@/server/public/guide-research';

const exposed = new Set(['bpc-157']);

describe('a search result on the public surface', () => {
  it('opens an exposed compound on its own record', () => {
    const d = destinationFor({ entityType: 'peptide', slug: 'bpc-157', peptideSlug: null }, exposed);
    expect(d.href).toBe('/compounds/bpc-157');
    expect(d.withheld).toBeNull();
  });

  it('keeps an unexposed compound, unlinked, and says the index holds it', () => {
    const d = destinationFor({ entityType: 'peptide', slug: 'tb-500', peptideSlug: null }, exposed);
    expect(d.href).toBeNull();
    // About this index rather than about the compound, which is the rule the
    // suite exists to hold. The exact sentence changed when the exposure list
    // widened; what it has to keep doing is name the index as what is holding
    // the record, and point at where the reason is written down.
    expect(d.withheld).toMatch(/held/i);
    expect(d.withheld).toMatch(/compound index/i);
    // Never a statement about the compound: "not published" is about this
    // index, "does not exist" would be about the world.
    expect(d.withheld).not.toMatch(/does not exist|no record|unknown compound/i);
  });

  it('reads a statement and a reported protocol on their compound', () => {
    for (const entityType of ['claim', 'protocol']) {
      const open = destinationFor(
        { entityType, slug: 'BPC-001', peptideSlug: 'bpc-157' },
        exposed,
      );
      expect(open.href, entityType).toBe('/compounds/bpc-157');

      const closed = destinationFor(
        { entityType, slug: 'TB500-001', peptideSlug: 'tb-500' },
        exposed,
      );
      expect(closed.href, entityType).toBeNull();
      expect(closed.withheld, entityType).toMatch(/compound/i);
    }
  });

  /*
   * A statement with no compound is a different kind of problem from an
   * unexposed one, and saying so is the only way anybody finds it: an
   * exposure message would make a data defect look like an editorial queue.
   */
  it('distinguishes a record attached to no compound from one not yet published', () => {
    const orphan = destinationFor({ entityType: 'claim', slug: 'X', peptideSlug: null }, exposed);
    expect(orphan.href).toBeNull();
    expect(orphan.withheld).toMatch(/not attached to a compound/i);
  });

  it('always opens a source, which no exposure list stands in front of', () => {
    const d = destinationFor(
      { entityType: 'source', slug: 'SRC-002', peptideSlug: null },
      new Set(),
    );
    expect(d.href).toBe('/research/sources/SRC-002');
    expect(d.withheld).toBeNull();
  });

  it('opens nothing for a kind this surface does not serve', () => {
    // `quality_topic` was here until the quality area was built. The surface
    // serves it now, so what is left in this case is the kind that is in the
    // search enum and has no page anywhere on this surface.
    for (const entityType of ['publication']) {
      const d = destinationFor({ entityType, slug: 'sterility', peptideSlug: null }, exposed);
      expect(d.href, entityType).toBeNull();
      expect(d.withheld, entityType).toBeTruthy();
    }
  });

  /*
   * And the page never asks for those kinds, so that message is a fallback
   * rather than something a reader meets. This is the case that said a quality
   * topic was "a finished record on the other surface" and that a result which
   * could not open it would be the clearest possible signal that there are two
   * Tides experiences. That was right, and the answer was to build the area
   * rather than to keep asking for less.
   */
  it('searches only the kinds it can serve', () => {
    expect([...PUBLIC_ENTITY_TYPES]).toEqual([
      'peptide',
      'claim',
      'protocol',
      'quality_topic',
      'source',
    ]);
    for (const entityType of PUBLIC_ENTITY_TYPES) {
      const d = destinationFor(
        { entityType, slug: 'bpc-157', peptideSlug: 'bpc-157' },
        exposed,
      );
      expect(d.href, entityType).not.toBeNull();
    }
  });

  it('names a result in a reader’s words', () => {
    expect(describeKind('peptide')).toBe('Compound');
    expect(describeKind('claim')).toBe('Statement');
    expect(describeKind('protocol')).toBe('Reported protocol');
    expect(describeKind('source')).toBe('Source');
    expect(describeKind('something-new')).toBe('Record');
  });

  /*
   * The live gate, asserted rather than assumed, as the combination suite does.
   * This case named bpc-157 as the one linked compound while the exposure list
   * held it alone; it now reads the list instead, so widening the list again
   * changes what is checked rather than what fails. A held compound still has
   * to come back without a destination: the search is allowed to find a record
   * the surface cannot open, and a result that says so is the whole point, but
   * a link to a page that answers 404 is not.
   */
  it('links a served compound and refuses a held one', () => {
    for (const slug of EXPOSED_COMPOUNDS) {
      expect(
        destinationFor({ entityType: 'peptide', slug, peptideSlug: null }, EXPOSED_COMPOUNDS).href,
        slug,
      ).not.toBeNull();
    }
    for (const slug of HELD_COMPOUNDS.keys()) {
      expect(
        destinationFor({ entityType: 'peptide', slug, peptideSlug: null }, EXPOSED_COMPOUNDS).href,
        slug,
      ).toBeNull();
    }
  });
});
