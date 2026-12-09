/**
 * Where a search result goes on the public surface, and when it goes nowhere.
 *
 * The search service is shared: it indexes every published record and knows
 * nothing about surfaces. The public surface serves a strict subset — compound
 * profiles behind an editorial exposure list, combination records behind the
 * same list, and the source register with no list in front of it. Quality
 * topics and the learning area are not on it at all yet.
 *
 * A search that returned every indexed record and linked what it could would
 * produce the one thing this build exists to remove: a reader meeting a result
 * that opens nothing, or worse, a reader learning that there are two Tides
 * experiences because one of them answered and the other did not. So this
 * module decides, for a result, whether the public surface has anywhere to
 * send it, and the search page asks for nothing it cannot deliver.
 *
 * It is pure and takes the exposure list as an argument, so the rule can be
 * tested without a database and the page cannot drift from the route's gate.
 */

/** The entity types the public surface can serve at all. */
export const PUBLIC_ENTITY_TYPES = ['peptide', 'claim', 'protocol', 'source'] as const;

export interface Destination {
  /** Where it opens, or null when the public surface holds no page for it. */
  readonly href: string | null;
  /**
   * Why it opens nowhere, for the reader. Null when `href` is set.
   *
   * Always a statement about this index rather than about the record: a
   * compound whose profile is not published yet is not a compound that does
   * not exist, and a reader told the first will go looking for the second.
   */
  readonly withheld: string | null;
}

/**
 * Where a result opens.
 *
 * `peptideSlug` is the compound a statement or a reported protocol belongs to;
 * neither has a page of its own, and both are read on their compound's record.
 * A statement whose compound is unknown has nowhere to go even in principle,
 * which is a data defect rather than an exposure decision, and it says so.
 */
export function destinationFor(
  result: {
    readonly entityType: string;
    readonly slug: string;
    readonly peptideSlug: string | null;
  },
  exposed: ReadonlySet<string>,
): Destination {
  switch (result.entityType) {
    case 'source':
      // No exposure list stands in front of the register: a source is public
      // exactly when the database says it is.
      return { href: `/research/sources/${result.slug}`, withheld: null };

    case 'peptide':
      return exposed.has(result.slug)
        ? { href: `/compounds/${result.slug}`, withheld: null }
        : {
            href: null,
            withheld:
              'This compound’s record is held in the index and is not published yet. The index is opened one reviewed record at a time.',
          };

    case 'claim':
    case 'protocol': {
      const owner = result.peptideSlug;
      if (owner === null) {
        return {
          href: null,
          withheld: 'This record is not attached to a compound, so there is no page to open it on.',
        };
      }
      return exposed.has(owner)
        ? { href: `/compounds/${owner}`, withheld: null }
        : {
            href: null,
            withheld:
              'This is read on its compound’s record, which is held in the index and not published yet.',
          };
    }

    default:
      return {
        href: null,
        withheld: 'The public index holds no page of this kind yet.',
      };
  }
}

/** What to call a result, in a reader's words rather than the index's. */
export function describeKind(entityType: string): string {
  switch (entityType) {
    case 'peptide':
      return 'Compound';
    case 'claim':
      return 'Statement';
    case 'protocol':
      return 'Reported protocol';
    case 'source':
      return 'Source';
    default:
      return 'Record';
  }
}
