/**
 * The research pulse reads across compounds, which is where a page can most
 * easily say something no record supports.
 *
 * Three failures are specific to a cross-compound reading, and the first two
 * were real:
 *
 *   it carries no documents, so it is tempting to infer from "no registry
 *   results" that no publication exists. For the one phase 3 trial whose
 *   article this index holds at abstract level, that inference was false, and
 *   the page printed it;
 *   it carries no reading mode, so if it ever selected a dosing column there
 *   would be nothing to withhold it;
 *   and it must respect whichever compounds its surface may name, in the query
 *   rather than in the page.
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { seedDatabase } from '@db/seed';
import { readRegisteredTrials } from '@/server/public/trials';
import { readResearchQuestions } from '@/server/public/research-index';
import { findDoses } from '@/domain/presentation/dose-text';
import { closeTestDb, createTestDb, truncateContent, type TestDb } from '../support/test-db';

describe('the research pulse', () => {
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
  });

  it('reads every registered trial, across compounds', async () => {
    const trials = await readRegisteredTrials(db, { preview: true });
    expect(trials.length).toBeGreaterThanOrEqual(18);
    expect(new Set(trials.map((t) => t.peptideSlug)).size).toBeGreaterThan(1);
    expect(new Set(trials.map((t) => t.registryId)).size).toBe(trials.length);
  });

  /*
   * The defect this suite exists for. A registry with no posted results says
   * nothing about whether a journal published the trial, so the count has to
   * be read rather than inferred.
   */
  it('counts publications held of a trial rather than inferring them', async () => {
    const trials = await readRegisteredTrials(db, { preview: true });
    const withArticle = trials.filter((t) => t.heldPublications > 0);
    expect(withArticle.length).toBeGreaterThan(0);

    const unposted = withArticle.filter((t) => t.resultsPostedDate === null);
    expect(
      unposted.length,
      'no trial has a held publication and no posted results, so the count cannot be distinguished from an inference',
    ).toBeGreaterThan(0);
  });

  it('reaches no amount, in any field the page prints', async () => {
    const trials = await readRegisteredTrials(db, { preview: true });
    const payload = JSON.stringify(trials);
    expect(payload).not.toContain('doseArmsText');
    expect(payload).not.toContain('amountReported');
    for (const trial of trials) {
      for (const field of ['population', 'comparator', 'primaryOutcome'] as const) {
        const text = trial[field];
        if (typeof text !== 'string') continue;
        expect(findDoses(text), `${trial.trialKey} ${field}`).toEqual([]);
      }
    }
  });

  it('narrows to the compounds a surface may name, in the query', async () => {
    const whole = await readRegisteredTrials(db, { preview: true });
    const only = await readRegisteredTrials(db, { preview: true, only: new Set(['bpc-157']) });
    expect(only.length).toBeGreaterThan(0);
    expect(only.length).toBeLessThan(whole.length);
    expect(new Set(only.map((t) => t.peptideSlug))).toEqual(new Set(['bpc-157']));

    const none = await readRegisteredTrials(db, { preview: true, only: new Set<string>() });
    expect(none).toEqual([]);
  });

  it('keeps when a record was read apart from when its events happened', async () => {
    const trials = await readRegisteredTrials(db, { preview: true });
    for (const trial of trials) {
      expect(trial.registryCheckedAt, trial.trialKey).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      if (trial.resultsPostedDate !== null) {
        expect(
          trial.resultsPostedDate <= trial.registryCheckedAt,
          `${trial.trialKey} posted results after it was read`,
        ).toBe(true);
      }
    }
    // Several records were read months apart; one date for all of them would
    // have backdated the rest.
    expect(new Set(trials.map((t) => t.registryCheckedAt)).size).toBeGreaterThan(1);
  });

  /*
   * The questions half of the page. Each entry must describe work somebody
   * could do, never anything a reader could take, and each must name what
   * would close it or there is nothing for a reader to do with it.
   */
  it('states every open question as research, not as advice', async () => {
    const questions = await readResearchQuestions(db, { preview: true });
    expect(questions.length).toBeGreaterThan(100);
    const advice = /\b(you should|try |take |recommended dose|safe to use)\b/i;
    for (const q of questions) {
      expect(q.question, q.gapKey).not.toMatch(advice);
      expect(findDoses(q.question), q.gapKey).toEqual([]);
      expect(q.opportunityType, q.gapKey).toBeTruthy();
      expect(q.subjectName, q.gapKey).toBeTruthy();
    }
  });
});
