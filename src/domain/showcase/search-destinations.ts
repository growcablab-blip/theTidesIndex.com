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

/**
 * The entity types the public surface can serve at all.
 *
 * `quality_topic` was left out while the quality area existed only in the
 * research application: asking for a kind of record the surface had no page for
 * would have produced exactly the dead end this module exists to prevent. The
 * area is public now, so it is in.
 *
 * `claim` and `protocol` are in the search enum and are never indexed as
 * documents of their own — a compound's statements and regimens are folded into
 * its own document's text, which is how searching for a regimen finds the
 * compound that reports it. They stay listed because asking for them is
 * harmless and removing them would read as a decision that they can never be
 * served.
 */
export const PUBLIC_ENTITY_TYPES = [
  'peptide',
  'claim',
  'protocol',
  'quality_topic',
  'source',
] as const;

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

    case 'quality_topic':
      /*
       * No exposure list stands in front of these either. A quality topic
       * carries no compound, no amount and nobody's regimen: it is what an
       * analytical test can establish, and it is public exactly when the
       * database says it is.
       */
      return { href: `/research/quality/${result.slug}`, withheld: null };

    case 'peptide':
      return exposed.has(result.slug)
        ? { href: `/compounds/${result.slug}`, withheld: null }
        : {
            href: null,
            /*
             * This said the index "is opened one reviewed record at a time",
             * which described the surface while one compound was served and
             * stopped being true at thirty-one. A held record now has a reason
             * of its own, printed on the compound index, so the reader is sent
             * to it rather than told a general policy.
             */
            withheld:
              'This compound’s record is held rather than served here. The compound index says what is holding it.',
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
    case 'quality_topic':
      return 'Quality topic';
    case 'source':
      return 'Source';
    default:
      return 'Record';
  }
}
