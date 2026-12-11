/**
 * The exposure list against the library it draws from.
 *
 * `EXPOSED_COMPOUNDS` is written out by hand on purpose, so that nothing
 * reaches the public surface because a seed file grew. The cost of writing it
 * out is that it can fall behind the library silently, in either direction: a
 * record built next month would be invisible with nothing failing, and a record
 * withdrawn from the library would leave a slug here pointing at nothing.
 *
 * These cases are what make the hand-written list safe to keep. They do not
 * decide what is exposed; they insist that every record is accounted for, one
 * way or the other, and that holding one is a decision somebody wrote down.
 */
import { describe, expect, it } from 'vitest';
import { seedData } from '@db/seed/seed-data';
import {
  EXPOSED_COMPOUNDS,
  HELD_COMPOUNDS,
  heldReason,
  isExposedCompound,
} from '@/server/public/guide-research';

const library = seedData.peptides.map((p) => p.slug).sort();

describe('the exposure list and the library', () => {
  it('accounts for every record in the library', () => {
    const accounted = [...EXPOSED_COMPOUNDS, ...HELD_COMPOUNDS.keys()].sort();
    expect(accounted).toEqual(library);
  });

  it('names no slug the library does not hold', () => {
    const held = new Set(library);
    for (const slug of EXPOSED_COMPOUNDS) expect(held.has(slug), slug).toBe(true);
    for (const slug of HELD_COMPOUNDS.keys()) expect(held.has(slug), slug).toBe(true);
  });

  it('does not expose and hold the same record', () => {
    for (const slug of HELD_COMPOUNDS.keys()) expect(isExposedCompound(slug), slug).toBe(false);
  });
});

describe('holding a record', () => {
  it('gives a reason for each held record', () => {
    for (const [slug, reason] of HELD_COMPOUNDS) {
      expect(reason.trim().length, slug).toBeGreaterThan(80);
      expect(heldReason(slug)).toBe(reason);
    }
  });

  /*
   * No record in the index carries a human scientific review, so "awaiting
   * review" is true of all thirty-two and distinguishes none of them. A reason
   * that says only that is not a reason to hold one record while serving the
   * rest; it is the library's general position, and the reading already states
   * it on every page.
   */
  it('gives a reason specific to the record rather than the library position', () => {
    for (const [slug, reason] of HELD_COMPOUNDS) {
      const generic = /^\s*(held|awaiting|pending|not)\b[^.]*\breview(ed)?\b[^.]*\.?\s*$/i;
      expect(generic.test(reason), slug).toBe(false);
    }
  });

  it('reports no reason for a record it serves', () => {
    for (const slug of EXPOSED_COMPOUNDS) expect(heldReason(slug), slug).toBeNull();
  });
});

describe('what the surface serves', () => {
  it('serves the great majority of the library', () => {
    // A guard against the list being emptied by a bad merge, not a target.
    expect(EXPOSED_COMPOUNDS.size).toBeGreaterThan(library.length / 2);
  });

  it('refuses a slug that is not a record', () => {
    expect(isExposedCompound('not-a-compound')).toBe(false);
    expect(isExposedCompound('')).toBe(false);
  });
});
