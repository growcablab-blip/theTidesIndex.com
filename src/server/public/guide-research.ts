/**
 * The bridge between a public protocol guide and the research engine.
 *
 * The guides are owner-supplied artwork. This module is what lets one of them
 * point at the published record behind a compound it names — without the guide
 * register learning anything about evidence, and without the research engine
 * learning anything about artwork.
 *
 * Three rules hold here.
 *
 *  - **Slugs, never display names.** The register carries "Thymosin beta-4" as
 *    an alias of `tb-500` and the reverse, so resolving a guide's printed name
 *    against the register sends TB-500 to the wrong compound. Joins are on the
 *    slug a guide declares.
 *  - **Publication gates are the database's.** Every read below goes through
 *    `public_v_*` views on the anon role, which is the same path every other
 *    public page takes. An unpublished compound is not hidden by this file; it
 *    is invisible to it.
 *  - **Exposure is explicit.** `EXPOSED_COMPOUNDS` is the list of compounds the
 *    public surface will serve a profile for. The library is not migrated by
 *    adding a route; it is migrated one reviewed slug at a time.
 */
import 'server-only';

import { sql } from 'drizzle-orm';
import { cache } from 'react';
import { getPublicDb } from '../db/client';
import { withPublicSession } from '../db/session';
import { rows, str } from './shapes';

/**
 * Compounds whose profile the public surface serves.
 *
 * Thirty-one of the thirty-two records the library holds. The list is written
 * out rather than derived, because exposure is the one thing on this surface
 * that should never happen by accident: a record is served because a line was
 * added for it. `tests/unit/compound-exposure.test.ts` asserts that this set
 * and `HELD_COMPOUNDS` together account for every record in the library, so a
 * new record can neither slip into public view nor silently vanish from it.
 *
 * The bar for a slug being here is that its record is structurally complete:
 * every claim attributed, every protocol tied to the source reporting it, every
 * known gap stated. The bar is deliberately not "the evidence is strong" — a
 * compound with one source is a finished page when the page says so, and
 * twenty-one of these are labelled LIMITED EVIDENCE for exactly that reason.
 *
 * What exposure is not is a scientific review. No record in the index carries
 * one, every reading says "Human review: not yet", and widening this list does
 * not change that or pretend otherwise.
 */
export const EXPOSED_COMPOUNDS: ReadonlySet<string> = new Set([
  '5-amino-1mq',
  'aod-9604',
  'ara-290',
  'bpc-157',
  'cjc-1295',
  'dsip',
  'epitalon',
  'ghk-cu',
  'ipamorelin',
  'kisspeptin',
  'larazotide',
  'll-37',
  'mgf',
  'mod-grf-1-29',
  'mots-c',
  'nad-plus',
  'pnc-27',
  'pt-141',
  'retatrutide',
  'selank',
  'semaglutide',
  'semax',
  'sermorelin',
  'ss-31',
  'tb-500',
  'tesamorelin',
  'thymosin-alpha-1',
  'thymosin-beta-4',
  'thymulin',
  'tirzepatide',
  'vip',
]);

/**
 * Records the index holds and publishes but does not serve here, and why.
 *
 * A reason is required and has to be about this record. "Not reviewed yet" is
 * true of all thirty-two and is therefore not a reason to hold one of them.
 */
export const HELD_COMPOUNDS: ReadonlyMap<string, string> = new Map([
  [
    'kpv',
    'The Recovery guide card prints 500 mcg subcutaneously once daily. The one source ' +
      'this index holds for KPV states 500 mcg orally, twice daily. The amount matches; ' +
      'the route and the frequency do not, and nothing held here establishes which of ' +
      'the two is describing what. The card is already public, so serving the record ' +
      'beside it would put a reader in front of two different routes for one compound ' +
      'with no means of telling them apart, which is worse than either alone. It opens ' +
      'when a second source settles the route or the card is corrected.',
  ],
]);

export function isExposedCompound(slug: string): boolean {
  return EXPOSED_COMPOUNDS.has(slug);
}

/**
 * Why a record the index holds is not served here, or null when it is served.
 *
 * A page that lists a held record should be able to say what is holding it. The
 * alternative, one sentence covering every held record, was accurate while the
 * list was everything and says nothing now that it is one.
 */
export function heldReason(slug: string): string | null {
  return HELD_COMPOUNDS.get(slug) ?? null;
}

/** A compound as a guide lists it: enough to decide whether to link, and what to say. */
export interface GuideCompound {
  readonly slug: string;
  readonly name: string;
  readonly categoryLabel: string | null;
  readonly shortDescription: string | null;
  /** Statements resting on evidence from people. */
  readonly humanClaims: number;
  /** Distinct published works cited anywhere on the record. */
  readonly sources: number;
  /** Source-reported protocols held for the compound. */
  readonly protocols: number;
  /** Whether the public surface currently serves a profile for it. */
  readonly exposed: boolean;
}

/**
 * Read the published compounds a guide names.
 *
 * Returns them in the order the guide declares, which is the order its artwork
 * presents them. A slug with no published record simply does not come back —
 * the guide then shows the name without a link, exactly as its artwork prints
 * it, and claims nothing.
 */
export const readGuideCompounds = cache(
  async (slugs: readonly string[]): Promise<readonly GuideCompound[]> => {
    if (slugs.length === 0) return [];

    const found = await withPublicSession(getPublicDb(), async (tx) => {
      const list = sql.join(
        slugs.map((s) => sql`${s}`),
        sql`, `,
      );
      /*
       * One query, all counts computed in Postgres. `claim_evidence` is the
       * provenance join the whole index rests on: a claim counts as human
       * evidence only through an evidence record whose type says so.
       */
      const result = await tx.execute(sql`
        select
          p.slug,
          p.canonical_name,
          cc.label as category_label,
          p.short_description,
          (
            select count(distinct c.id) from public_v_claims c
            join public_v_claim_evidence ce on ce.claim_id = c.id
            join public_v_evidence_types et on et.key = ce.evidence_type_key
            where c.peptide_id = p.id and et.is_human_evidence
          )::int as human_claims,
          (
            select count(distinct s.id) from public_v_claims c
            join public_v_claim_evidence ce on ce.claim_id = c.id
            join public_v_source_locations sl on sl.id = ce.source_location_id
            join public_v_sources s on s.id = sl.source_id
            where c.peptide_id = p.id
          )::int as sources,
          (
            select count(*) from public_v_protocol_practitioner pr
            where pr.peptide_id = p.id
          )::int as protocols
        from public_v_peptides p
        left join public_v_compound_categories cc on cc.key = p.primary_category_key
        where p.slug in (${list})
      `);

      const bySlug = new Map<string, GuideCompound>();
      for (const row of rows<Record<string, unknown>>(result)) {
        const slug = String(row['slug']);
        bySlug.set(slug, {
          slug,
          name: String(row['canonical_name']),
          categoryLabel: str(row['category_label']),
          shortDescription: str(row['short_description']),
          humanClaims: Number(row['human_claims'] ?? 0),
          sources: Number(row['sources'] ?? 0),
          protocols: Number(row['protocols'] ?? 0),
          exposed: isExposedCompound(slug),
        });
      }
      return bySlug;
    });

    return slugs.flatMap((s) => {
      const compound = found.get(s);
      return compound === undefined ? [] : [compound];
    });
  },
);

/**
 * Every published compound, for the index a reader browses.
 *
 * The same counts and the same shape as the guide reader, because a compound
 * should not describe itself one way on a guide and another in the index. The
 * only difference is that this asks for all of them, and that it is ordered by
 * name, which carries no judgement: there is no ranking of compounds here and
 * there will not be one.
 *
 * `exposed` says whether this surface serves a profile. An unexposed compound
 * is still listed, with its counts, because the counts are true and the
 * alternative is an index that grows silently — a reader who came looking for
 * a compound this index holds would be told nothing is held.
 */
export const readPublishedCompounds = cache(
  async (): Promise<readonly GuideCompound[]> =>
    withPublicSession(getPublicDb(), async (tx) => {
      const result = await tx.execute(sql`
        select
          p.slug,
          p.canonical_name,
          cc.label as category_label,
          p.short_description,
          (
            select count(distinct c.id) from public_v_claims c
            join public_v_claim_evidence ce on ce.claim_id = c.id
            join public_v_evidence_types et on et.key = ce.evidence_type_key
            where c.peptide_id = p.id and et.is_human_evidence
          )::int as human_claims,
          (
            select count(distinct s.id) from public_v_claims c
            join public_v_claim_evidence ce on ce.claim_id = c.id
            join public_v_source_locations sl on sl.id = ce.source_location_id
            join public_v_sources s on s.id = sl.source_id
            where c.peptide_id = p.id
          )::int as sources,
          (
            select count(*) from public_v_protocol_practitioner pr
            where pr.peptide_id = p.id
          )::int as protocols
        from public_v_peptides p
        left join public_v_compound_categories cc on cc.key = p.primary_category_key
        order by p.canonical_name
      `);
      return rows<Record<string, unknown>>(result).map((row) => {
        const slug = String(row['slug']);
        return {
          slug,
          name: String(row['canonical_name']),
          categoryLabel: str(row['category_label']),
          shortDescription: str(row['short_description']),
          humanClaims: Number(row['human_claims'] ?? 0),
          sources: Number(row['sources'] ?? 0),
          protocols: Number(row['protocols'] ?? 0),
          exposed: isExposedCompound(slug),
        };
      });
    }),
);
