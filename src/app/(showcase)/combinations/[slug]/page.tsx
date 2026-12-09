import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getReadingMode } from '@/server/public/reading-mode';
import { EXPOSED_COMPOUNDS, isExposedCompound } from '@/server/public/guide-research';
import { getStackPage, stackDefinition } from '@/server/public/stacks';
import { PROTOCOL_GUIDES, guideHref, isGuideReady } from '@/domain/showcase/protocol-guides';
import { CombinationProfile } from '@/components/showcase/research/combination-profile';

/**
 * A combination's record on the public surface.
 *
 * Three gates stand in front of this page.
 *
 * The register is the first: a slug that is not a combination the register
 * holds has no page, so a URL cannot assemble a pairing that nobody decided to
 * publish.
 *
 * The exposure list is the second, and it is passed into the reading rather
 * than applied after it. `EXPOSED_COMPOUNDS` narrows which members are read at
 * all, so an unreleased compound cannot reach this page through its own report
 * or through another record naming it. Fewer than two released members means
 * there is no combination to show and the page 404s — a single compound beside
 * a list of names it is reported with would be a teaser for records that are
 * not public yet.
 *
 * The database is the third: the reading touches only `public_v_*`, so an
 * unpublished record cannot be rendered here however the URL is typed.
 */

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const definition = stackDefinition(slug);
  if (definition === null) return { title: 'Not in the index' };
  if (definition.memberSlugs.filter(isExposedCompound).length < 2) {
    return { title: 'Not in the index' };
  }
  return { title: `${definition.title} — combination record`, description: definition.summary };
}

export default async function CombinationRoute({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const definition = stackDefinition(slug);
  if (definition === null) notFound();
  if (definition.memberSlugs.filter(isExposedCompound).length < 2) notFound();

  const mode = await getReadingMode();
  const stack = await getStackPage(slug, mode, { only: EXPOSED_COMPOUNDS });
  // Released but unpublished, or published and then withdrawn: the reading
  // decides, not the exposure list, and a page with one member is not a
  // combination page.
  if (stack === null) notFound();

  // The guide a reader most likely arrived from: the first finished guide that
  // names at least two of the compounds this page shows. Derived, so it cannot
  // name a guide that was unpublished, and the threshold matches the page's own:
  // a guide that names one of them did not send anyone to a combination.
  const shown = new Set(stack.members.map((m) => m.slug));
  const guide =
    PROTOCOL_GUIDES.filter(isGuideReady).find(
      (g) => g.compoundSlugs.filter((c) => shown.has(c)).length >= 2,
    ) ?? null;

  return (
    <CombinationProfile
      stack={stack}
      mode={mode}
      summary={definition.summary}
      backTo={guide === null ? null : { href: guideHref(guide), label: `Back to ${guide.title}` }}
    />
  );
}
