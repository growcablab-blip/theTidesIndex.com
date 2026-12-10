/**
 * Every internal link on the public surface points at a page that surface
 * serves.
 *
 * One codebase runs as two deployments. The research application and the
 * public surface share components, and a link written while thinking about the
 * research service — `/peptides/bpc-157`, say, or `/sources/SRC-002` — renders
 * perfectly in development and lands on "not in the index" for every member of
 * the public. Nothing fails; the reader just stops.
 *
 * So this reads the link literals out of the showcase tree and checks each
 * against the predicate the proxy uses. A path with an interpolated slug is
 * checked as a shape, with a stand-in slug in place of the expression, which
 * is what the allowlist's own patterns match on anyway.
 */
import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { isPublicSurfacePath } from '@/domain/publishing/surface';

const ROOTS = ['src/app/(showcase)', 'src/components/showcase', 'src/domain/showcase'];

function filesUnder(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) return filesUnder(path);
    return /\.tsx?$/.test(entry) ? [path] : [];
  });
}

/** `${anything}` becomes a plausible slug, since that is what it will be. */
function asShape(path: string): string {
  return path.replace(/\$\{[^}]*\}/g, 'a-slug');
}

function linksIn(source: string): string[] {
  const found = new Set<string>();
  for (const m of source.matchAll(/href[=:]\s*\{?["'`](\/[^"'`\s]*)["'`]/g)) {
    found.add(m[1] ?? '');
  }
  // `guideHref` and friends build a path from a template literal.
  for (const m of source.matchAll(/return `(\/[^`]*)`/g)) found.add(m[1] ?? '');
  return [...found];
}

describe('the showcase surface', () => {
  const links = ROOTS.flatMap((root) =>
    filesUnder(root).flatMap((file) =>
      linksIn(readFileSync(file, 'utf8')).map((href) => ({ file, href })),
    ),
  );

  it('finds the links to check', () => {
    // Vacuous passing is the failure mode of every test that scans a tree.
    expect(links.length).toBeGreaterThan(15);
  });

  it('links nowhere the public surface refuses', () => {
    const refused = links
      .map(({ file, href }) => ({ file, href, path: asShape(href.split(/[?#]/)[0] ?? '') }))
      // A bare fragment or query on the current page is not a path.
      .filter(({ path }) => path !== '' && path !== '/')
      .filter(({ path }) => !isPublicSurfacePath(path));
    expect(refused.map((r) => `${r.href} in ${r.file}`)).toEqual([]);
  });
});
