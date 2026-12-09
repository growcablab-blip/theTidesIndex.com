import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { seedDatabase } from '@db/seed';
import { findDoses } from '@/domain/presentation/dose-text';
import { readStackPage, STACK_DEFINITIONS } from '@/server/public/stacks';
import { closeTestDb, createTestDb, query, truncateContent, type TestDb } from '../support/test-db';

/**
 * Every registered combination renders, on the public path, in both depths.
 *
 * The register is a hand-written list in application code, and that is the
 * whole reason this suite exists. A compound record is checked by the packet
 * schema before it can be seeded; a combination is three or four slugs typed
 * into a TypeScript array. Nothing stops that array naming a compound whose
 * record does not render, or naming two compounds no source reports together,
 * and the page that results is the worst kind this index can produce: two
 * compounds side by side under a confident headline, with nothing behind it.
 *
 * `tests/unit/stack-register.test.ts` already holds the register's copy to the
 * records. This holds the page: it renders every combination through the real
 * reader, in both reading depths, and checks the one boundary a combination
 * page can breach that a compound page cannot — a dose reaching simple mode
 * through a field that only exists on this page.
 *
 * It names no combination. One added next year is covered without anyone
 * remembering to come back here.
 */

describe('every registered combination renders on the public path', () => {
  let db: TestDb;

  beforeAll(async () => {
    db = await createTestDb();
  });

  afterAll(async () => {
    await closeTestDb(db);
  });

  beforeEach(async () => {
    await truncateContent(db);
    await seedDatabase(db);
    for (const table of [
      'peptides',
      'claims',
      'protocols',
      'peptide_routes',
      'regulatory_statuses',
    ]) {
      await query(db, `update ${table} set publication_state = 'published'`);
    }
  });

  it('has combinations to check', () => {
    expect(STACK_DEFINITIONS.length).toBeGreaterThan(1);
  });

  it('renders every combination in practitioner mode', async () => {
    for (const definition of STACK_DEFINITIONS) {
      const page = await readStackPage(db, definition.slug, 'practitioner');
      expect(page, `${definition.slug} does not render`).not.toBeNull();
      if (page === null) continue;

      // Every member resolved. A combination that quietly drops a compound is
      // telling the reader the group is smaller than the register says.
      expect(page.members.length, `${definition.slug} lost a member`).toBe(
        definition.memberSlugs.length,
      );
      expect(page.withheldMemberCount, definition.slug).toBe(0);

      // And it rests on something. A page with no held report of its own
      // members together is an assertion the index cannot support.
      expect(
        page.combination.length,
        `${definition.slug} holds no report of its members together`,
      ).toBeGreaterThan(0);

      for (const report of page.combination) {
        expect(report.sourceName, `${report.protocolKey} has no attribution`).not.toBe(
          'Source not recorded',
        );
        expect(report.citations.length, `${report.protocolKey} has no citation`).toBeGreaterThan(0);
        // Either it named a member or it named something ambiguous. A report
        // that did neither should not have been selected at all.
        expect(
          report.partnerNames.length + report.ambiguousNames.length,
          report.protocolKey,
        ).toBeGreaterThan(0);
      }
    }
  });

  /*
   * The boundary this page can breach on its own.
   *
   * `combinationsText` is a regimen field. It is the one piece of protocol
   * free text a combination page shows that a compound page in simple mode
   * never reaches, so the suppression for it is implemented here rather than
   * inherited — and anything implemented once is worth a test that does not
   * depend on remembering it.
   */
  it('reaches no amount in simple mode', async () => {
    for (const definition of STACK_DEFINITIONS) {
      const page = await readStackPage(db, definition.slug, 'simple');
      expect(page, `${definition.slug} does not render in simple mode`).not.toBeNull();
      if (page === null) continue;

      for (const report of page.combination) {
        expect(report.combinationsText, `${report.protocolKey} carries regimen text`).toBeNull();
        const payload = {
          objectiveContext: report.objectiveContext,
          partnerNames: report.partnerNames,
          ambiguousNames: report.ambiguousNames,
          evidenceTypeLabel: report.evidenceTypeLabel,
          sourceName: report.sourceName,
        };
        expect(findDoses(payload), `${report.protocolKey} leaks an amount`).toEqual([]);
      }
      for (const member of page.members) {
        expect(member.page.protocols.length, member.slug).toBe(
          member.page.protocols.filter((p) => !('amountReported' in p)).length,
        );
      }
    }
  });

  /*
   * The exposure gate, exercised against the reader rather than the helper.
   *
   * `stacksForCompoundWithin` decides which link a compound page draws, and a
   * unit test holds that. This holds the other half: that narrowing the
   * reading actually narrows it, and that a combination cannot be read at all
   * once fewer than two of its compounds are released. Without this, the gate
   * is a filter on links with an open door behind it.
   */
  it('refuses a combination narrowed below two compounds', async () => {
    for (const definition of STACK_DEFINITIONS) {
      const [first, second] = definition.memberSlugs;
      if (first === undefined || second === undefined) continue;

      expect(
        await readStackPage(db, definition.slug, 'practitioner', { only: new Set([first]) }),
        `${definition.slug} opened on one compound`,
      ).toBeNull();

      const pair = await readStackPage(db, definition.slug, 'practitioner', {
        only: new Set([first, second]),
      });
      expect(pair, `${definition.slug} did not open on two compounds`).not.toBeNull();
      if (pair === null) continue;

      expect(pair.members.map((m) => m.slug).sort()).toEqual([first, second].sort());
      expect(pair.withheldMemberCount).toBe(definition.memberSlugs.length - 2);

      /*
       * And nothing from a member left out reached the page. Attribution is
       * built from the member list, so a narrowed reading cannot name a
       * compound it did not read — which is the property that makes this gate
       * worth having rather than merely tidy.
       */
      const shown = new Set(pair.members.map((m) => m.name));
      for (const report of pair.combination) {
        expect(shown.has(report.memberName), report.protocolKey).toBe(true);
        for (const partner of report.partnerNames) {
          expect(shown.has(partner), `${report.protocolKey} names ${partner}`).toBe(true);
        }
        for (const ambiguous of report.ambiguousNames) {
          for (const candidate of ambiguous.candidates) {
            expect(shown.has(candidate), `${report.protocolKey} names ${candidate}`).toBe(true);
          }
        }
      }
    }
  });
});
