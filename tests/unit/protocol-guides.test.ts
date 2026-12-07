/**
 * The protocol guide register on the public holding experience.
 *
 * A guide is owner-supplied artwork; the register only presents it. These tests
 * hold that line: the register cannot carry dosing fields, a guide without
 * finished artwork cannot be opened, and presentation copy stays free of the
 * amount/frequency language that belongs only in the artwork itself.
 */
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  guideBySlug,
  guideHref,
  isGuideReady,
  PROTOCOL_GUIDES,
  type ProtocolGuide,
} from '@/domain/showcase/protocol-guides';

/*
 * Presentation and reference fields. `compoundSlugs` is a reference into the
 * compound register — the join that lets a guide link to published research —
 * and carries no regimen data itself. Anything describing an amount, a
 * frequency or a duration still has no business here.
 */
const ALLOWED_FIELDS = new Set([
  'slug',
  'title',
  'focus',
  'compounds',
  'compoundSlugs',
  'description',
  'state',
  'artwork',
  'accent',
]);

/** Units and cadence words that would mean a regimen has leaked into the copy. */
const DOSING_PATTERN = /\b\d+(\.\d+)?\s?(mg|mcg|µg|iu|ml|units?)\b|\b(daily|weekly|twice|per day|per week|dose|dosing|inject)/i;

describe('protocol guide register', () => {
  it('has unique slugs', () => {
    const slugs = PROTOCOL_GUIDES.map((g) => g.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it('carries presentation fields only — no regimen fields', () => {
    for (const guide of PROTOCOL_GUIDES) {
      for (const key of Object.keys(guide)) {
        expect(ALLOWED_FIELDS.has(key), `${guide.slug}.${key}`).toBe(true);
      }
    }
  });

  it('keeps dosing language out of the presentation copy', () => {
    for (const guide of PROTOCOL_GUIDES) {
      const copy = [guide.title, guide.focus, guide.description, ...guide.compounds, guide.artwork?.alt ?? ''].join(' ');
      expect(copy, guide.slug).not.toMatch(DOSING_PATTERN);
    }
  });

  it('lists the recovery guide compounds exactly as the owner specified', () => {
    expect(guideBySlug('recovery-protocol')?.compounds).toEqual(['BPC-157', 'TB-500', 'GHK-Cu', 'KPV']);
  });

  /*
   * The conflation the compound register exists to refuse, in the one place
   * the register's own rule cannot reach: a guide card prints a compound name,
   * and the slug beside it decides which record a reader is sent to.
   *
   * "CJC-1295 no DAC" is a common misnomer of Modified GRF (1-29). Pointing it
   * at `cjc-1295` sends a reader to the albumin-binding molecule, whose
   * evidence both records say must not cross to the other.
   */
  it('sends the GH-axis card’s no-DAC panel to Modified GRF (1-29), never to CJC-1295', () => {
    const guide = guideBySlug('gh-axis-protocol');
    expect(guide?.compounds).toContain('CJC-1295 (no DAC)');
    expect(guide?.compoundSlugs).toContain('mod-grf-1-29');
    expect(guide?.compoundSlugs).not.toContain('cjc-1295');
  });

  /*
   * The reverse case, and the reason it is not a bug. The sexual/reproductive
   * card prints "Kisspeptin-10"; the index holds "Kisspeptin" and records that
   * its source does not say which member of the family it means. Linking the
   * two would assert an identity no held source establishes.
   */
  it('does not link the Kisspeptin-10 panel to the kisspeptin record', () => {
    const guide = guideBySlug('sexual-reproductive-protocol');
    expect(guide?.compounds).toContain('Kisspeptin-10');
    expect(guide?.compoundSlugs).not.toContain('kisspeptin');
  });

  it('never marks a guide ready without its artwork file', () => {
    for (const guide of PROTOCOL_GUIDES) {
      if (guide.state !== 'ready') continue;
      expect(guide.artwork, guide.slug).not.toBeNull();
      if (guide.artwork !== null) {
        expect(existsSync(join(process.cwd(), 'public', guide.artwork.src)), guide.artwork.src).toBe(true);
      }
    }
  });
});

describe('isGuideReady', () => {
  const base: ProtocolGuide = {
    slug: 'example',
    title: 'Example',
    focus: 'Example focus',
    compounds: ['A'],
    compoundSlugs: [],
    description: 'An example.',
    state: 'in_preparation',
    artwork: null,
    accent: 'cyan',
  };
  const artwork = { src: '/guides/example.webp', width: 1200, height: 1500, alt: 'Example guide layout' };

  it('is false while in preparation, even with artwork', () => {
    expect(isGuideReady({ ...base, artwork })).toBe(false);
  });

  it('is false when marked ready but the artwork is missing', () => {
    expect(isGuideReady({ ...base, state: 'ready' })).toBe(false);
  });

  it('is true only when ready and the artwork exists', () => {
    expect(isGuideReady({ ...base, state: 'ready', artwork })).toBe(true);
  });

  it('builds the guide route from the slug', () => {
    expect(guideHref(base)).toBe('/guides/example');
  });
});
