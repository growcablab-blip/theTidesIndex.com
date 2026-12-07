import { GUIDE_ARTWORK_LQIP } from './guide-lqip';

/**
 * The blur placeholder for a guide's artwork, as props to spread onto `Image`.
 *
 * Returns nothing at all for a guide with no generated placeholder, rather than
 * an undefined `blurDataURL`: under `exactOptionalPropertyTypes` those are
 * different things, and a guide added to the register before
 * `npm run showcase:optimise` is re-run should simply render without one.
 */
export function artworkPlaceholder(
  slug: string,
): { readonly placeholder: 'blur'; readonly blurDataURL: string } | Record<string, never> {
  const uri = GUIDE_ARTWORK_LQIP[slug];
  if (uri === undefined || uri.length === 0) return {};
  return { placeholder: 'blur', blurDataURL: uri };
}
