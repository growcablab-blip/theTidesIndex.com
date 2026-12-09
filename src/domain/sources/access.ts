/**
 * What this index holds of a source, in one place.
 *
 * The register, a source record and `npm run sources:queue` all have to say
 * the same thing about the same five states, and before this they said it in
 * three vocabularies: one in the queue script, one implied by a "not citable"
 * flag on a list row, and one in the record page's note about the held copy.
 * Three wordings for one fact is how a register starts reading like a library
 * in one place and an honest ledger in another.
 *
 * So the labels live here, with the two distinctions a reader needs drawn
 * explicitly: whether the index has read the work, and whether anybody could.
 * A work nobody can lawfully obtain is not the same kind of absence as one
 * published openly that simply has not been fetched, and the second is the
 * only one that is anybody's fault.
 */

export type AccessState =
  | 'held'
  | 'abstract_held'
  | 'public_not_yet_retrieved'
  | 'subscription_required'
  | 'unavailable'
  | 'unknown';

export interface AccessDescription {
  /** Short enough for a list row. */
  readonly label: string;
  /** What it means for a statement resting on this source. */
  readonly detail: string;
  /** Whether the index has read the work itself. */
  readonly isHeld: boolean;
  /**
   * Whether the absence is this index's to close.
   *
   * True where a copy could be obtained and has not been. False where no
   * lawful route to one has been found, which is a fact about the world and
   * not a queue item. Nothing here is obtained by bypassing a paywall, so a
   * paywalled work is not something this index can simply decide to hold.
   */
  readonly isOursToClose: boolean;
}

const UNKNOWN: AccessDescription = {
  label: 'Not recorded',
  detail:
    'The register has not recorded what this index holds of this work. Nothing rests on it until it does.',
  isHeld: false,
  isOursToClose: true,
};

const ACCESS: Readonly<Record<string, AccessDescription>> = {
  held: {
    label: 'Held in full',
    detail: 'This index holds the work and has read it at the pages its citations name.',
    isHeld: true,
    isOursToClose: false,
  },
  abstract_held: {
    label: 'Abstract only',
    detail:
      'This index holds the abstract and not the work. An abstract supports what an abstract can support: that a study exists, what it set out to do, and what its authors summarised. It does not support a method, a population or a number read from a table.',
    isHeld: false,
    isOursToClose: true,
  },
  public_not_yet_retrieved: {
    label: 'Open, not yet retrieved',
    detail:
      'The work is publicly available and this index has not fetched it. The only thing standing between the register and this source is the work of getting it.',
    isHeld: false,
    isOursToClose: true,
  },
  subscription_required: {
    label: 'Behind a paywall',
    detail:
      'The full text is behind a subscription. Nothing in this index is obtained by bypassing one, so the citation stays registered and anything resting on it rests on the abstract.',
    isHeld: false,
    isOursToClose: false,
  },
  unavailable: {
    label: 'No copy found',
    detail:
      'No route to a copy has been found. The work is cited because it exists and is named by something this index does hold, not because this index has read it.',
    isHeld: false,
    isOursToClose: false,
  },
};

export function describeAccess(state: string): AccessDescription {
  return ACCESS[state] ?? UNKNOWN;
}

/** Reading order: read, then closable, then not. */
export const ACCESS_ORDER: readonly AccessState[] = [
  'held',
  'public_not_yet_retrieved',
  'abstract_held',
  'subscription_required',
  'unavailable',
  'unknown',
];

export interface AccessTally {
  readonly held: number;
  readonly notHeld: number;
  readonly oursToClose: number;
}

/**
 * The register's own figures, counted rather than written.
 *
 * The page states these above the list, so they have to come from the same
 * rows the list renders. A hand-written count on a page that says it is a
 * ledger is the one error this whole module exists to prevent.
 */
export function tallyAccess(states: readonly string[]): AccessTally {
  let held = 0;
  let oursToClose = 0;
  for (const state of states) {
    const description = describeAccess(state);
    if (description.isHeld) held += 1;
    else if (description.isOursToClose) oursToClose += 1;
  }
  return { held, notHeld: states.length - held, oursToClose };
}
