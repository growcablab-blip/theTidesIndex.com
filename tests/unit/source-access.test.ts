/**
 * What the register says it holds, and the two lines that must not blur.
 *
 * The source register promises that following any statement ends there. It
 * did, and a reader scanning 220 titles still could not tell a work this index
 * has read from one it knows only by abstract — the field was recorded and
 * never published. Migration 0034 publishes it and `src/domain/sources/access`
 * states what each value means.
 *
 * The two lines these cases hold are the ones that make the register a ledger
 * rather than a catalogue:
 *
 *   held or not held — whether this index has read the work at all;
 *   ours to close or not — whether a copy could lawfully be obtained.
 *
 * Collapsing the second into the first would turn a paywall into a to-do item
 * and a to-do item into an excuse. Nothing in this index is obtained by
 * bypassing a paywall, so the distinction is a commitment, not a nicety.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { ACCESS_ORDER, describeAccess, tallyAccess } from '@/domain/sources/access';

interface ManifestSource {
  readonly source_key: string;
  readonly access_status?: string;
  readonly qc_status?: string;
}

const manifest = JSON.parse(readFileSync('SOURCE_MANIFEST.json', 'utf8')) as {
  sources: readonly ManifestSource[];
};

describe('the access vocabulary', () => {
  it('describes every state the register actually uses', () => {
    const used = new Set(manifest.sources.map((s) => s.access_status ?? 'unknown'));
    for (const state of used) {
      expect(describeAccess(state).label, state).not.toBe('Not recorded');
      expect(describeAccess(state).detail.length, state).toBeGreaterThan(40);
    }
  });

  it('orders every described state, so none is unreachable from a filter', () => {
    const used = new Set(manifest.sources.map((s) => s.access_status ?? 'unknown'));
    for (const state of used) {
      expect(ACCESS_ORDER as readonly string[], state).toContain(state);
    }
  });

  it('treats exactly one state as having read the work', () => {
    const read = ACCESS_ORDER.filter((s) => describeAccess(s).isHeld);
    expect(read).toEqual(['held']);
  });

  /*
   * The commitment, in a test. A paywalled work and one with no route to a
   * copy are absences this index cannot close by deciding to; an openly
   * published work it has not fetched is one it can. If a later edit marks a
   * paywalled source as ours to close, this fails, which is the point: the
   * queue would then be promising something the policy forbids.
   */
  it('never claims a paywalled or unfindable work is obtainable', () => {
    expect(describeAccess('subscription_required').isOursToClose).toBe(false);
    expect(describeAccess('unavailable').isOursToClose).toBe(false);
    expect(describeAccess('public_not_yet_retrieved').isOursToClose).toBe(true);
    expect(describeAccess('abstract_held').isOursToClose).toBe(true);
  });

  it('counts a register rather than describing one', () => {
    const states = manifest.sources.map((s) => s.access_status ?? 'unknown');
    const tally = tallyAccess(states);
    expect(tally.held + tally.notHeld).toBe(states.length);
    expect(tally.held).toBe(states.filter((s) => s === 'held').length);
    expect(tally.oursToClose).toBeLessThanOrEqual(tally.notHeld);
    // A register where everything is held would make the field pointless, and
    // one where nothing is would make the index a bibliography.
    expect(tally.held).toBeGreaterThan(0);
    expect(tally.notHeld).toBeGreaterThan(0);
  });

  /*
   * And the register's own figures are not optimistic. Sixty per cent of the
   * register being unheld is a real property of this project, not a bug, but a
   * silent slide towards claiming more would be: this fails if `held` ever
   * covers most of the register without somebody looking at why.
   */
  it('records the register as it is, with most of it not held', () => {
    const states = manifest.sources.map((s) => s.access_status ?? 'unknown');
    const tally = tallyAccess(states);
    expect(tally.held).toBeLessThan(states.length / 2);
  });
});
