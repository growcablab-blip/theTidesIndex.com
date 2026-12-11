import type { MetadataRoute } from 'next';
import {
  listLearningTopics,
  listPeptides,
  listQualityRegister,
  listSources,
} from '@/server/public/queries';
import { listPublishedStacks } from '@/server/public/stacks';

import { EXPOSED_COMPOUNDS } from '@/server/public/guide-research';
import { PROTOCOL_GUIDES, isGuideReady } from '@/domain/showcase/protocol-guides';
import { currentSurface, isPublicSurfacePath } from '@/domain/publishing/surface';
import { isReadable } from '@/domain/quality/dimensions';

/**
 * The sitemap, built from the database rather than from a hand-kept list, and
 * from the surface this deployment actually serves.
 *
 * Everything here comes through a `public_v_*` view, which is the same gate the
 * pages themselves read. That is half the safety argument: a hand-maintained
 * list could name an unpublished slug, a demonstration record or a route that
 * only exists in development, and nobody would notice until it was indexed. A
 * list derived from the public views cannot, because those views exclude
 * unpublished rows and demonstration records by construction.
 *
 * The other half is the surface. This file used to describe the research
 * application whatever it was deployed as, and on the public service the path
 * allowlist refuses almost every one of those paths and rewrites it to
 * `/not-in-index`. Turning indexing on would have handed a crawler two hundred
 * URLs that all answer "not in the index" — not a wrong page, a wrong sitemap,
 * and the single worst thing a sitemap can be. So the public surface now lists
 * what the public surface serves, and nothing is listed that its own gates
 * would refuse: `assertServed` checks every entry against the same predicate
 * the proxy uses, and a path that fails it does not reach the file.
 *
 * Not listed, deliberately:
 *   - `/admin` and `/dev`, which are not public;
 *   - compounds whose record is held rather than released: their page is a
 *     404 on the public surface and "record in preparation" on the research
 *     one, and neither belongs in a search result;
 *   - quality topics that have not been written, for the same reason.
 *
 * While `TIDES_ALLOW_INDEXING` is unset, `robots.txt` disallows everything and
 * does not advertise this file. It is generated anyway so that it can be read
 * and checked before launch rather than first appearing on the day it matters.
 */
export const dynamic = 'force-dynamic';

/** Pages of the research application that exist whatever is in the database. */
const RESEARCH_STATIC_PATHS: readonly string[] = [
  '/',
  '/learn',
  '/learn/figures',
  '/learn/publications',
  '/peptides',
  '/protocols',
  '/research',
  '/quality',
  '/quality/certificate-of-analysis',
  '/quality/sequence-to-vial',
  '/sources',
  '/search',
  '/evidence',
  '/routes',
  '/methodology',
  '/editorial-policy',
  '/corrections',
  '/coverage',
];

/** Pages of the public surface that exist whatever is in the database. */
const PUBLIC_STATIC_PATHS: readonly string[] = [
  '/',
  '/compounds',
  '/research/protocols',
  '/research/learn',
  '/research/sources',
  '/research/pulse',
  '/research/search',
  '/research/quality',
  '/research/methodology',
  '/research/editorial-policy',
  '/research/corrections',
];

async function publicSurfacePaths(): Promise<readonly string[]> {
  const [foundations, sources, stacks, quality] = await Promise.all([
    listLearningTopics(),
    listSources(),
    listPublishedStacks(),
    listQualityRegister(),
  ]);

  return [
    ...PUBLIC_STATIC_PATHS,
    ...PROTOCOL_GUIDES.filter(isGuideReady).map((g) => `/guides/${g.slug}`),
    // Only released records: a held one answers 404 on this surface.
    ...[...EXPOSED_COMPOUNDS].map((slug) => `/compounds/${slug}`),
    // The same two-released-members rule the combination route itself applies.
    ...stacks
      .filter((s) => s.memberSlugs.filter((slug) => EXPOSED_COMPOUNDS.has(slug)).length >= 2)
      .map((s) => `/combinations/${s.slug}`),
    ...foundations.map((t) => `/research/learn/${t.slug}`),
    ...sources.map((s) => `/research/sources/${s.sourceKey}`),
    /*
     * The same test the quality index applies before it draws a link. A topic
     * holding no statement is reachable and worth reading — it records what is
     * missing — but it is not a page to send a crawler to.
     */
    ...quality.filter((t) => isReadable(t)).map((t) => `/research/quality/${t.slug}`),
  ];
}

async function researchSurfacePaths(): Promise<readonly string[]> {
  const [peptides, quality, learning, sources, stacks] = await Promise.all([
    listPeptides(),
    listQualityRegister(),
    listLearningTopics(),
    listSources(),
    listPublishedStacks(),
  ]);

  return [
    ...RESEARCH_STATIC_PATHS,
    // `listPeptides` reads public_v_peptides, so every row here is published.
    ...peptides.map((p) => `/peptides/${p.slug}`),
    // The register lists unwritten topics too, so this one needs the filter.
    ...quality.filter((t) => t.isPublished).map((t) => `/quality/${t.slug}`),
    ...learning.map((t) => `/learn/${t.slug}`),
    // Sources are public whether or not anything cites them yet: the register is
    // itself a published statement about what this index holds.
    ...sources.map((s) => `/sources/${s.sourceKey}`),
    // Only combinations whose compounds are published: the others have no page.
    ...stacks.map((s) => `/protocols/stacks/${s.slug}`),
  ];
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://thetidesindex.com';
  const surface = currentSurface();

  const paths =
    surface === 'public'
      ? (await publicSurfacePaths()).filter(isPublicSurfacePath)
      : await researchSurfacePaths();

  /*
   * Deduplicated by URL, keeping the first occurrence.
   *
   * Two of the research static paths are also quality-topic slugs —
   * /quality/certificate-of-analysis is a real topic with a hand-built page over
   * it — so the two lists legitimately overlap. A sitemap that names the same
   * URL twice is not fatal, but it is the kind of small wrongness that makes a
   * crawler's report harder to read than it needs to be.
   */
  const seen = new Set<string>();
  return paths
    .filter((path) => {
      if (seen.has(path)) return false;
      seen.add(path);
      return true;
    })
    .map((path) => ({ url: `${site}${path}` }));
}
