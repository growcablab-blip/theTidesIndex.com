/**
 * The gate in front of a combination record on the public surface.
 *
 * A combination page is the one place where exposing a record early does more
 * than show an unfinished page: it publishes a relationship. Put a released
 * compound beside one that has not been reviewed and the page asserts, in the
 * reader's mind, that the index stands behind using them together — while the
 * second record is not public and cannot be checked.
 *
 * So the gate is not "render what you can". It narrows the reading itself,
 * before any record is read, and refuses the page outright below two released
 * members. These cases hold that threshold in both places it is applied: the
 * compound page that offers the link, and the lookup the route shares with it.
 */
import { describe, expect, it } from 'vitest';
import {
  STACK_DEFINITIONS,
  stacksForCompound,
  stacksForCompoundWithin,
} from '@/server/public/stacks';
import { EXPOSED_COMPOUNDS } from '@/server/public/guide-research';

/** Every compound any combination names, so a test set can be built from them. */
const members = new Set(STACK_DEFINITIONS.flatMap((s) => s.memberSlugs));

describe('the combination exposure gate', () => {
  it('offers nothing while one compound is released', () => {
    for (const member of members) {
      expect(stacksForCompoundWithin(member, new Set([member])), member).toEqual([]);
    }
  });

  it('offers nothing to a compound that is not released itself', () => {
    const stack = STACK_DEFINITIONS[0];
    if (stack === undefined) throw new Error('no combinations registered');
    const [first, second] = stack.memberSlugs;
    if (first === undefined || second === undefined) throw new Error('stack has one member');
    // Both of its compounds released, asked about a third that is not.
    const only = new Set([first, second]);
    expect(stacksForCompoundWithin('semaglutide', only)).toEqual([]);
  });

  it('offers the page once two of its compounds are released', () => {
    const stack = STACK_DEFINITIONS[0];
    if (stack === undefined) throw new Error('no combinations registered');
    const [first, second] = stack.memberSlugs;
    if (first === undefined || second === undefined) throw new Error('stack has one member');
    const only = new Set([first, second]);
    expect(stacksForCompoundWithin(first, only).map((s) => s.slug)).toContain(stack.slug);
    expect(stacksForCompoundWithin(second, only).map((s) => s.slug)).toContain(stack.slug);
  });

  /*
   * The gated lookup can only ever be a subset of the ungated one. Stated as
   * its own case because the two are used side by side — the reference
   * application reads the whole group and the public surface reads a slice of
   * it — and a gate that widened the set would be worse than no gate at all.
   */
  it('never returns a combination the ungated lookup does not', () => {
    for (const member of members) {
      const all = new Set(stacksForCompound(member).map((s) => s.slug));
      for (const gated of stacksForCompoundWithin(member, members)) {
        expect(all.has(gated.slug), `${member} → ${gated.slug}`).toBe(true);
      }
    }
  });

  /*
   * What the live site offers, asserted rather than assumed. This case used to
   * record that no combination was reachable, because the exposure list held
   * one compound; it said it would fail when the list widened and that the
   * failure was the moment to look at what the widening published. It widened
   * to thirty-one, so what is asserted now is the threshold holding against
   * the real list rather than a constructed one: every combination the surface
   * offers stands on two served members, and a held member never counts as one.
   */
  it('offers a combination only where two of its compounds are served', () => {
    const offered = new Set<string>();
    for (const member of members) {
      for (const stack of stacksForCompoundWithin(member, EXPOSED_COMPOUNDS)) {
        expect(EXPOSED_COMPOUNDS.has(member), member).toBe(true);
        const definition = STACK_DEFINITIONS.find((s) => s.slug === stack.slug);
        if (definition === undefined) throw new Error(`unregistered combination ${stack.slug}`);
        const served = definition.memberSlugs.filter((s) => EXPOSED_COMPOUNDS.has(s));
        expect(served.length, stack.slug).toBeGreaterThanOrEqual(2);
        offered.add(stack.slug);
      }
    }
    // A combination is reachable now. Were this zero the threshold above would
    // pass without having been applied to anything.
    expect(offered.size).toBeGreaterThan(0);
  });
});
