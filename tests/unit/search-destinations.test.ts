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
import { EXPOSED_COMPOUNDS } from '@/server/public/guide-research';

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
    expect(d.withheld).toMatch(/held in the index/i);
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
    for (const entityType of ['quality_topic', 'publication']) {
      const d = destinationFor({ entityType, slug: 'sterility', peptideSlug: null }, exposed);
      expect(d.href, entityType).toBeNull();
      expect(d.withheld, entityType).toBeTruthy();
    }
  });

  /*
   * And the page never asks for those kinds, so that message is a fallback
   * rather than something a reader meets. A quality topic is a finished record
   * on the other surface; a search result that cannot open it would be the
   * clearest possible signal that there are two Tides experiences.
   */
  it('searches only the kinds it can serve', () => {
    expect([...PUBLIC_ENTITY_TYPES]).toEqual(['peptide', 'claim', 'protocol', 'source']);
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
   * One exposed compound means almost every compound result is unlinked today.
   * That is correct and temporary, and this fails when the list widens, which
   * is the moment to look at what the search starts opening.
   */
  it('links only bpc-157 at the current exposure', () => {
    expect([...EXPOSED_COMPOUNDS]).toEqual(['bpc-157']);
    expect(
      destinationFor({ entityType: 'peptide', slug: 'bpc-157', peptideSlug: null }, EXPOSED_COMPOUNDS)
        .href,
    ).not.toBeNull();
    expect(
      destinationFor({ entityType: 'peptide', slug: 'tb-500', peptideSlug: null }, EXPOSED_COMPOUNDS)
        .href,
    ).toBeNull();
  });
});
