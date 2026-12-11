/**
 * Which surface a deployment serves.
 *
 * The same codebase runs as two Railway services:
 *
 *   research  the full research application — compounds, evidence, sources,
 *             search, admin. The default, so an unconfigured deployment behaves
 *             exactly as it always has.
 *   public    the public holding experience only — the cinematic home page and
 *             finished protocol guides. Every other path answers 404, so an
 *             unfinished research page can never be reached on the public
 *             domain, even by a direct link.
 *
 * Set with TIDES_SURFACE=public on the public service. Any other value, or the
 * variable being absent, is `research`.
 */

export type Surface = 'research' | 'public';

export function currentSurface(env: Record<string, string | undefined> = process.env): Surface {
  return env.TIDES_SURFACE?.trim().toLowerCase() === 'public' ? 'public' : 'research';
}

/**
 * Exact paths the public surface serves, beyond the guide and compound pages.
 *
 * `/sitemap.xml` is here because it was not, and the omission was invisible:
 * the route exists, it builds, it was rewritten in phase 23 to describe
 * whichever surface is deployed, and a unit suite checks every path it would
 * emit. None of that could catch the file itself being refused by this
 * allowlist and rewritten to the not-found page, which is what a crawler
 * fetching it on the public domain got. `robots.txt` advertises it once
 * indexing is enabled, so the public site would have pointed every crawler at
 * a 404.
 */
const PUBLIC_EXACT = new Set([
  '/',
  '/robots.txt',
  '/sitemap.xml',
  '/icon.png',
  '/apple-icon.png',
]);

/**
 * Whether the public surface serves this path.
 *
 * Next's own assets and common image types never reach this check — the proxy's
 * matcher excludes them — so this decides pages and the few other files the
 * holding experience needs.
 */
export function isPublicSurfacePath(pathname: string): boolean {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  if (PUBLIC_EXACT.has(path)) return true;
  if (/^\/guides\/[a-z0-9-]+$/.test(path)) return true;
  // Compound research profiles. The route itself refuses any slug that is not
  // on the exposure list, so widening the allowlist here does not publish the
  // library — it only lets the gate be reached.
  if (/^\/compounds\/[a-z0-9-]+$/.test(path)) return true;
  /*
   * Combination records. Like the compound profiles above, the route carries
   * its own gate: a slug the register does not hold, or one whose compounds are
   * not on the exposure list, answers 404 whatever this allowlist says. The
   * entry only lets the gate be reached.
   */
  if (/^\/combinations\/[a-z0-9-]+$/.test(path)) return true;
  // The source register, and a record in it. No exposure list stands in front
  // of these: `public_v_sources` already decides what is public, and it carries
  // no filename, path, hash or extracted text. A citation that cannot be
  // followed is most of the way to no citation at all.
  if (path === '/research/sources') return true;
  /*
   * Search. It reads only `public_v_*` and asks for only the kinds of record
   * this surface serves, so there is no exposure list to put in front of it:
   * a result it cannot open says so on the page rather than being hidden.
   */
  if (path === '/research/search') return true;
  /*
   * The protocol explorer. Its reader is given this surface's exposure list,
   * so an unreleased compound is absent from the records and from every count
   * the page prints.
   */
  if (path === '/research/protocols') return true;
  /*
   * Foundations. Generic science, no compound and no amount, so no editorial
   * exposure list applies: a topic is public exactly when it is published.
   */
  if (path === '/research/learn') return true;
  /*
   * Quality and testing. What an analytical test establishes about a peptide
   * preparation: no compound, no amount, nobody's regimen, so the editorial
   * exposure list has nothing to say about it either. A topic is public
   * exactly when it is published, and the five that hold no statement are
   * reachable on purpose, because each records what is missing.
   */
  if (path === '/research/quality') return true;
  if (/^\/research\/quality\/[a-z0-9-]+$/.test(path)) return true;
  /*
   * What the index says about itself: how a statement gets published, what it
   * will and will not say, and where it has been wrong. No record, no
   * compound, no amount. These were readable only in the research
   * application, which meant the public surface asserted a great deal about
   * evidence and nothing about the standards behind it.
   */
  if (path === '/research/methodology') return true;
  if (path === '/research/editorial-policy') return true;
  if (path === '/research/corrections') return true;
  /*
   * The compound index. It lists every published record, exposed or not, with
   * counts that are true either way, and links only the exposed ones; the
   * profile route's own gate decides which slug resolves.
   */
  if (path === '/compounds') return true;
  /*
   * The research pulse. It names every registered trial and every recorded
   * open question, across compounds, and links only to records this surface
   * serves. It carries no amount in either reading depth.
   */
  if (path === '/research/pulse') return true;
  if (/^\/research\/learn\/[a-z0-9-]+$/.test(path)) return true;
  // At least one alphanumeric, so a key made only of dots cannot be formed.
  if (/^\/research\/sources\/[A-Za-z0-9._-]*[A-Za-z0-9][A-Za-z0-9._-]*$/.test(path)) return true;
  // A guide's own artwork files (images pass the matcher already; a PDF would not).
  if (/^\/guides\/[a-z0-9-]+\.(png|jpe?g|webp|avif|pdf)$/i.test(path)) return true;
  // The hero's own assets: its geometry file and stills. The proxy's matcher
  // lets common image types through already; `.bin` and friends come here.
  return /^\/hero\/[a-z0-9-]+\.[a-z0-9]+$/.test(path);
}
