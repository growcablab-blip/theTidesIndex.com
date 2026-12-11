/**
 * The quality area on the public surface.
 *
 * This area was built once and reachable from one place: the research
 * application. Twenty-one topics, sixteen carrying source-linked statements,
 * and no route a member of the public could open — so the face of the site
 * could say what a compound is reported to do and nothing at all about whether
 * the vial contains it.
 *
 * Three things have to hold for the new route to be worth having, and each is a
 * case below. The reading map must point at topics that exist, or a dimension
 * links to a 404. The paths must be served, or the whole area answers
 * "not in the index" on the public domain while passing every test. And the
 * search must be able to send a reader here, since a kind of record that is
 * indexed and unreachable is the dead end the surface module exists to prevent.
 */
import { describe, expect, it } from 'vitest';
import { seedData } from '@db/seed/seed-data';
import { isPublicSurfacePath } from '@/domain/publishing/surface';
import { QUALITY_MOVEMENTS, isReadable, stateLabel } from '@/domain/quality/dimensions';
import { SHOWCASE_NAV } from '@/components/showcase/showcase-chrome';
import {
  PUBLIC_ENTITY_TYPES,
  describeKind,
  destinationFor,
} from '@/domain/showcase/search-destinations';

const topics = new Set(seedData.qualityTopics.map((topic) => topic.slug));
const dimensions = QUALITY_MOVEMENTS.flatMap((movement) => movement.dimensions);

describe('the reading map', () => {
  it('points every dimension at a topic the register holds', () => {
    expect(dimensions.length).toBeGreaterThan(0);
    for (const dimension of dimensions) {
      expect(topics.has(dimension.topicSlug), `${dimension.key} → ${dimension.topicSlug}`).toBe(
        true,
      );
    }
  });

  it('names each dimension once', () => {
    const keys = dimensions.map((d) => d.key);
    expect(new Set(keys).size).toBe(keys.length);
  });

  /*
   * The line beside a dimension is the question it asks, never what the index
   * found. A finding there would be an unsourced statement on a page whose
   * whole argument is that statements carry sources, and it would go stale
   * silently because nothing recomputes it.
   */
  it('asks a question rather than stating a finding', () => {
    for (const dimension of dimensions) {
      expect(dimension.question.trim().endsWith('?'), dimension.key).toBe(true);
    }
  });
});

describe('what the surface serves', () => {
  it('serves the quality index and a topic under it', () => {
    expect(isPublicSurfacePath('/research/quality')).toBe(true);
    for (const slug of topics) {
      expect(isPublicSurfacePath(`/research/quality/${slug}`), slug).toBe(true);
    }
  });

  it('refuses the research application’s own quality paths', () => {
    // These keep working on the research surface; the public one has its own.
    expect(isPublicSurfacePath('/quality')).toBe(false);
    expect(isPublicSurfacePath('/quality/hplc-purity')).toBe(false);
    expect(isPublicSurfacePath('/quality/certificate-of-analysis')).toBe(false);
  });

  it('refuses a malformed topic path', () => {
    expect(isPublicSurfacePath('/research/quality/')).toBe(true); // the index, trailing slash
    expect(isPublicSurfacePath('/research/quality/Not_A_Slug')).toBe(false);
    expect(isPublicSurfacePath('/research/quality/a/b')).toBe(false);
  });

  it('offers the area in the chrome', () => {
    const quality = SHOWCASE_NAV.find((item) => item.href === '/research/quality');
    expect(quality, 'the quality area is not in the navigation').toBeDefined();
    for (const item of SHOWCASE_NAV) {
      expect(isPublicSurfacePath(item.href), item.href).toBe(true);
    }
  });
});

describe('search reaching the area', () => {
  it('asks for quality topics', () => {
    expect(PUBLIC_ENTITY_TYPES).toContain('quality_topic');
  });

  it('sends a quality result to a path the surface serves', () => {
    for (const slug of topics) {
      const destination = destinationFor(
        { entityType: 'quality_topic', slug, peptideSlug: null },
        new Set(),
      );
      expect(destination.withheld, slug).toBeNull();
      expect(destination.href, slug).toBe(`/research/quality/${slug}`);
      expect(isPublicSurfacePath(destination.href ?? ''), slug).toBe(true);
    }
  });

  /*
   * The exposure list gates compounds. A quality topic carries no compound, no
   * amount and nobody's regimen, so passing an empty list must not withhold
   * one: that would hide the area from search on a surface that serves it.
   */
  it('does not gate a quality topic on the compound exposure list', () => {
    const withNothingExposed = destinationFor(
      { entityType: 'quality_topic', slug: 'hplc-purity', peptideSlug: null },
      new Set(),
    );
    expect(withNothingExposed.href).toBe('/research/quality/hplc-purity');
  });

  it('names the kind in a reader’s words', () => {
    expect(describeKind('quality_topic')).toBe('Quality topic');
  });
});

describe('reporting a topic’s state', () => {
  it('treats a topic with statements as readable, published or not', () => {
    expect(isReadable({ isPublished: false, reviewState: 'draft', claimCount: 3, openIssueKey: null }))
      .toBe(true);
    expect(isReadable({ isPublished: true, reviewState: 'draft', claimCount: 0, openIssueKey: null }))
      .toBe(true);
  });

  it('treats a topic with neither as not readable', () => {
    expect(isReadable({ isPublished: false, reviewState: 'draft', claimCount: 0, openIssueKey: null }))
      .toBe(false);
    expect(isReadable(undefined)).toBe(false);
  });

  /*
   * "Nobody has written this yet" and "the source this needs cannot be
   * obtained" are different states, and the second is the more useful one to
   * report. The labels have to keep telling them apart.
   */
  it('distinguishes a recorded open question from nothing having been done', () => {
    const open = stateLabel({
      isPublished: false,
      reviewState: 'draft',
      claimCount: 0,
      openIssueKey: 'VI-001',
    });
    const idle = stateLabel({
      isPublished: false,
      reviewState: 'draft',
      claimCount: 0,
      openIssueKey: null,
    });
    expect(open.label).not.toBe(idle.label);
    expect(open.tone).toBe('open');
    expect(idle.tone).toBe('open');
  });

  it('never dresses an unwritten topic up as ready', () => {
    const label = stateLabel({
      isPublished: false,
      reviewState: 'draft',
      claimCount: 0,
      openIssueKey: null,
    });
    expect(label.tone).toBe('open');
  });
});
