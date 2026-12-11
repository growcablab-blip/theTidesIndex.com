/**
 * The sitemap names only what the deployment serves.
 *
 * This is the one file on the site whose whole purpose is to be read by
 * something that will not look at the page first. A sitemap that lists a
 * refused path does not produce a wrong page; it produces a crawler's report
 * full of soft 404s and an index full of nothing, and nobody finds out until
 * after the URLs are submitted.
 *
 * It is worth a test because the two surfaces run from one codebase and the
 * sitemap used to describe only one of them. Every path the public surface
 * lists is checked against the same predicate the proxy uses to refuse.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { isPublicSurfacePath } from '@/domain/publishing/surface';
import { seedData } from '@db/seed/seed-data';
import { EXPOSED_COMPOUNDS } from '@/server/public/guide-research';
import { PROTOCOL_GUIDES } from '@/domain/showcase/protocol-guides';

const source = readFileSync('src/app/sitemap.ts', 'utf8');

function listedPaths(constName: string): string[] {
  // Sliced rather than matched: the delimiters are brackets and quotes, and a
  // regex over them is all escaping and no meaning.
  const start = source.indexOf(`const ${constName}`);
  expect(start, constName).toBeGreaterThan(-1);
  const open = source.indexOf('= [', start) + 2;
  const close = source.indexOf(']', open);
  return [...source.slice(open, close).matchAll(/'([^']+)'/g)].map((m) => m[1] ?? '');
}

describe('the sitemap', () => {
  it('lists only paths the public surface serves', () => {
    const paths = listedPaths('PUBLIC_STATIC_PATHS');
    expect(paths.length).toBeGreaterThan(5);
    for (const path of paths) {
      expect(isPublicSurfacePath(path), path).toBe(true);
    }
  });

  /*
   * The inverse, and the reason this file changed. These are the research
   * application's own paths; the public surface refuses almost all of them.
   * If one ever starts passing, either the allowlist widened or a path moved,
   * and whoever did it should decide what the sitemap says rather than find
   * out from a crawler.
   */
  it('keeps the research application’s own paths out of the public list', () => {
    const research = listedPaths('RESEARCH_STATIC_PATHS');
    const servedAnyway = research.filter(isPublicSurfacePath);
    expect(servedAnyway).toEqual(['/']);
  });

  it('decides which list to use from the surface, not from a flag of its own', () => {
    expect(source).toMatch(/currentSurface\(\)/);
    expect(source).toMatch(/surface === 'public'/);
  });

  /*
   * A derived path can be wrong in a way a static one cannot: a slug comes
   * from the database. The filter is the guard, and it has to stay applied.
   */
  it('filters every derived public path through the same predicate', () => {
    expect(source).toMatch(/await publicSurfacePaths\(\)\)\.filter\(isPublicSurfacePath\)/);
  });

  /*
   * The derived paths, which is where a slug from the database meets a regex.
   * The static lists above cannot surprise anyone; a source key can. These are
   * the real keys and slugs the index holds, checked against the same
   * predicate the proxy uses, so a key shape the allowlist refuses is caught
   * here rather than in a crawler's report.
   *
   * The sitemap filters its derived paths through this predicate too, so a
   * refused path cannot reach the file. This says which ones would be lost.
   */
  it('accepts the shapes the derived paths actually take', () => {
    const manifest = JSON.parse(readFileSync('SOURCE_MANIFEST.json', 'utf8')) as {
      sources: readonly { source_key: string }[];
    };
    const refusedKeys = manifest.sources
      .map((s) => `/research/sources/${s.source_key}`)
      .filter((path) => !isPublicSurfacePath(path));
    expect(refusedKeys).toEqual([]);

    for (const slug of [...EXPOSED_COMPOUNDS]) {
      expect(isPublicSurfacePath(`/compounds/${slug}`), slug).toBe(true);
    }
    for (const guide of PROTOCOL_GUIDES) {
      expect(isPublicSurfacePath(`/guides/${guide.slug}`), guide.slug).toBe(true);
    }
    for (const topic of seedData.qualityTopics) {
      expect(isPublicSurfacePath(`/research/quality/${topic.slug}`), topic.slug).toBe(true);
    }
  });

  /*
   * The quality area reached the public surface after the sitemap did, and the
   * sitemap's two path lists are maintained by hand. A page that is served and
   * absent from the sitemap is not broken, which is exactly why it goes
   * unnoticed, so the static list is asserted to carry it.
   */
  it('advertises the quality area on the public surface', () => {
    expect(listedPaths('PUBLIC_STATIC_PATHS')).toContain('/research/quality');
  });

  /*
   * Topic paths are derived, and the derivation has a filter of its own: a
   * topic holding no statement has no page to open, so it must not be
   * advertised even though the allowlist serves the path shape.
   */
  it('advertises only the topics a reader can open', () => {
    expect(source).toMatch(/quality\.filter\(\(t\) => isReadable\(t\)\)/);
  });
});
