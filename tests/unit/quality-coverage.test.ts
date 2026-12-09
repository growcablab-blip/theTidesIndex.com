/**
 * Every quality topic either says something or says why it says nothing.
 *
 * Eight of twenty-one topics held no source-linked statement, and the page
 * handled that honestly in the only way a component can: one sentence, on all
 * eight. That sentence claimed the references were held as partial copies
 * awaiting replacement. For some topics it was exactly right. For others no
 * copy was held at all and the document needed is published openly, and for
 * one what a reader would need is a monograph this index has no lawful copy of.
 *
 * Those are three different situations and the single sentence merged them into
 * the most flattering one. So the reason is now recorded per topic, and this
 * holds the rule that makes it worth recording: a topic with no statements and
 * no reason is a page that falls back to general wording a reader cannot act
 * on, and nothing else in the suite would notice.
 */
import { describe, expect, it } from 'vitest';
import { seedData } from '@db/seed/seed-data';

const claimCount = new Map(seedData.evidencePackets.map((p) => [p.qualityKey, p.claims.length]));

const topics = seedData.qualityTopics;

describe('the quality register', () => {
  it('holds topics to check', () => {
    expect(topics.length).toBeGreaterThan(15);
  });

  it('gives every topic either statements or a recorded reason', () => {
    for (const topic of topics) {
      const claims = claimCount.get(topic.qualityKey) ?? 0;
      if (claims > 0) continue;
      expect(
        topic.notYetRecorded,
        `${topic.qualityKey} has no statements and no recorded reason`,
      ).not.toBeNull();
    }
  });

  /*
   * And never both. A reason on a topic that has statements is a note written
   * when the topic was empty and left behind when it stopped being — the kind
   * of staleness that is invisible until a reader believes it.
   */
  it('records no reason on a topic that carries statements', () => {
    for (const topic of topics) {
      if ((claimCount.get(topic.qualityKey) ?? 0) === 0) continue;
      expect(topic.notYetRecorded, `${topic.qualityKey} carries a stale reason`).toBeNull();
    }
  });

  /*
   * The resolution has to name something. "More research" closes nothing and
   * cannot be acted on; a document has a title somebody can go and find. The
   * length floor is crude and it catches the failure that matters, which is a
   * placeholder typed to satisfy the field.
   */
  it('names what would close each absence', () => {
    for (const topic of topics) {
      const reason = topic.notYetRecorded;
      if (reason === null) continue;
      expect(reason.statement.length, topic.qualityKey).toBeGreaterThan(60);
      expect(reason.whatWouldResolveIt.length, topic.qualityKey).toBeGreaterThan(40);
      // Not a restatement of the gap: a route out of it.
      expect(reason.whatWouldResolveIt, topic.qualityKey).not.toBe(reason.statement);
    }
  });

  /*
   * A packet exists for a topic the register holds, and a topic exists for
   * every packet. Either orphan is a quality page that cannot be reached or a
   * topic page that renders empty while its content sits in a file.
   */
  it('matches every quality packet to a registered topic', () => {
    const keys = new Set(topics.map((t) => t.qualityKey));
    for (const packet of seedData.evidencePackets) {
      expect(keys.has(packet.qualityKey), `packet ${packet.packetKey} has no topic`).toBe(true);
    }
    expect(new Set(seedData.evidencePackets.map((p) => p.qualityKey)).size).toBe(
      seedData.evidencePackets.length,
    );
  });

  /*
   * The three topics built in phase 11, named here so that removing one is a
   * decision rather than an accident. Each rests only on a source held in full
   * and marked usable; a defective copy supports nothing, which is why the
   * other five topics are still empty.
   */
  it.each([
    ['mass-spectrometry', 'SRC-006'],
    ['gmp-cgmp', 'SRC-017'],
    ['administration-delivery', 'SRC-007'],
  ])('builds %s only on %s, which is held in full', (qualityKey, sourceKey) => {
    const packet = seedData.evidencePackets.find((p) => p.qualityKey === qualityKey);
    expect(packet, qualityKey).toBeDefined();
    expect(packet?.claims.length ?? 0).toBeGreaterThan(4);
    for (const location of packet?.locations ?? []) {
      expect(location.sourceKey, `${qualityKey} cites something else`).toBe(sourceKey);
    }
    // Every statement is located. An unlocated claim in the quality area is a
    // sentence about analysis with nothing behind it.
    for (const claim of packet?.claims ?? []) {
      expect(claim.evidence.length, claim.claimKey).toBeGreaterThan(0);
      for (const citation of claim.evidence) {
        expect(citation.locationKey, claim.claimKey).toBeTruthy();
      }
    }
  });
});
