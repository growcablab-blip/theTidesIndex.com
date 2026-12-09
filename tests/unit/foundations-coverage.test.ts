/**
 * Foundations: the entry point, and the one place a reader arrives without
 * being able to judge what they are reading.
 *
 * The topic pages print three promises, and this holds all three, because each
 * is the kind that stays true until somebody adds a topic in a hurry:
 *
 *   a synthesis is this index's own reading, so it names the statements it
 *   rests on and says what it does not conclude;
 *   every statement is cited to a page;
 *   and no amount appears anywhere, which is the claim the index page makes in
 *   so many words.
 *
 * The last one is not a patient-boundary rule inherited from the compound
 * pages. It is a claim about this content, made on the page, and a pharmacology
 * topic is exactly where a figure from a study would arrive unnoticed.
 */
import { describe, expect, it } from 'vitest';
import { seedData } from '@db/seed/seed-data';
import { findDoses } from '@/domain/presentation/dose-text';

const packets = seedData.learningPackets;
const syntheses = seedData.syntheses;

describe('the foundations area', () => {
  it('holds enough topics to be an entry point rather than a stub', () => {
    expect(packets.length).toBeGreaterThanOrEqual(10);
    const claims = packets.reduce((n, p) => n + p.claims.length, 0);
    expect(claims).toBeGreaterThan(150);
  });

  it('gives every topic a title, a summary and statements', () => {
    for (const packet of packets) {
      const topic = packet.topic;
      expect(topic.title.length, topic.slug).toBeGreaterThan(8);
      expect(topic.summary, topic.slug).not.toBeNull();
      expect((topic.summary ?? '').length, topic.slug).toBeGreaterThan(40);
      expect(packet.claims.length, topic.slug).toBeGreaterThan(5);
    }
  });

  it('cites every statement to a location', () => {
    for (const packet of packets) {
      for (const claim of packet.claims) {
        expect(claim.evidence.length, `${packet.topic.slug} ${claim.claimKey}`).toBeGreaterThan(0);
        for (const e of claim.evidence) {
          expect(e.locationKey, `${packet.topic.slug} ${claim.claimKey}`).toBeTruthy();
        }
      }
    }
  });

  /*
   * A synthesis without its working is an assertion in this index's voice with
   * nothing underneath it, which is worse than no synthesis: a reader cannot
   * tell it from a source statement.
   */
  it('makes every synthesis show its working and its limits', () => {
    expect(syntheses.length).toBeGreaterThan(0);
    for (const s of syntheses) {
      expect(s.claimKeys.length, s.synthesisKey).toBeGreaterThanOrEqual(2);
      expect(s.reasoning.length, s.synthesisKey).toBeGreaterThan(60);
      expect(s.doesNotConclude.length, s.synthesisKey).toBeGreaterThan(40);
      expect(s.statement, s.synthesisKey).not.toBe(s.reasoning);
    }
  });

  it('rests every synthesis on statements that exist', () => {
    const known = new Set(packets.flatMap((p) => p.claims.map((c) => c.claimKey)));
    for (const s of syntheses) {
      for (const key of s.claimKeys) {
        expect(known.has(key), `${s.synthesisKey} rests on ${key}`).toBe(true);
      }
    }
  });

  it('states no amount, anywhere a reader reads', () => {
    for (const packet of packets) {
      for (const claim of packet.claims) {
        for (const field of ['claimText', 'plainLanguageText', 'uncertaintyText'] as const) {
          const text = claim[field];
          if (typeof text !== 'string') continue;
          expect(findDoses(text), `${packet.topic.slug} ${claim.claimKey} ${field}`).toEqual([]);
        }
      }
      for (const gap of packet.notYetSupported) {
        expect(findDoses(gap.statement), packet.topic.slug).toEqual([]);
        expect(findDoses(gap.why), packet.topic.slug).toEqual([]);
      }
      expect(findDoses(packet.topic.summary ?? ''), packet.topic.slug).toEqual([]);
    }
    for (const s of syntheses) {
      expect(findDoses(s.statement), s.synthesisKey).toEqual([]);
      expect(findDoses(s.plainLanguageText), s.synthesisKey).toEqual([]);
      expect(findDoses(s.reasoning), s.synthesisKey).toEqual([]);
      expect(findDoses(s.doesNotConclude), s.synthesisKey).toEqual([]);
    }
  });

  /*
   * And it recommends nothing. These pages are read before a reader has any
   * way to weigh a recommendation, which is precisely why there is none.
   */
  it('recommends nothing', () => {
    const forbidden = /\b(you should|we recommend|recommended dose|safe to use|proven to|cures?)\b/i;
    for (const packet of packets) {
      for (const claim of packet.claims) {
        expect(claim.claimText, `${packet.topic.slug} ${claim.claimKey}`).not.toMatch(forbidden);
        if (typeof claim.plainLanguageText === 'string') {
          expect(claim.plainLanguageText, claim.claimKey).not.toMatch(forbidden);
        }
      }
    }
    for (const s of syntheses) {
      expect(s.statement, s.synthesisKey).not.toMatch(forbidden);
      expect(s.plainLanguageText, s.synthesisKey).not.toMatch(forbidden);
    }
  });
});
