/**
 * Accessibility properties of the public surface that a page cannot hold on
 * its own, and that nothing else in the suite looks at.
 *
 * Each of these was found by measuring the running site rather than by reading
 * the source, which is why they are worth pinning: none of them is visible in
 * a diff.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ABOUT_LINKS, SHOWCASE_NAV } from '@/components/showcase/showcase-chrome';
import { isPublicSurfacePath } from '@/domain/publishing/surface';

const css = readFileSync('src/app/(showcase)/showcase.css', 'utf8');
const chip = readFileSync('src/components/showcase/research/filter-chip.tsx', 'utf8');
const chrome = readFileSync('src/components/showcase/showcase-chrome.tsx', 'utf8');

describe('the public surface', () => {
  /*
   * A facet row is thirty chips on a phone. At `py-1.5` they measured 22
   * pixels tall, under the 24 by 24 minimum in WCAG 2.2 target size, which is
   * the difference between narrowing a list and mis-tapping it.
   */
  it('gives a filter chip a target a thumb can hit', () => {
    // The class list only: the comment above it names the padding it replaced.
    const classes = /className=\{`([^`]*)`/.exec(chip)?.[1] ?? '';
    expect(classes).not.toBe('');
    expect(classes).toMatch(/min-h-\[1\.75rem\]/);
    expect(classes, 'py-1.5 measured 22px tall on a phone').not.toMatch(/py-1\.5/);
  });

  /*
   * `sr-only` and `focus:not-sr-only` set the same properties, so which wins
   * on focus depends on the order they land in the generated stylesheet. The
   * skip link is the first thing a keyboard user reaches; it does not get to
   * depend on that.
   */
  it('shows the skip link when it is focused', () => {
    expect(css).toMatch(/\.sx-skip\b/);
    const focusRule = /\.sx-skip:focus-visible,\s*\.sx-skip:focus\s*\{([^}]*)\}/.exec(css)?.[1] ?? '';
    expect(focusRule).toMatch(/width:\s*auto/);
    expect(focusRule).toMatch(/height:\s*auto/);
    expect(focusRule).toMatch(/clip-path:\s*none/);
    expect(focusRule).toMatch(/position:\s*fixed/);
  });

  /*
   * Every item in the chrome is a page this surface serves. Three were added
   * one phase at a time, and a navigation entry the path allowlist refuses is
   * a link straight to the refusal page.
   */
  it('links nothing from the navigation that the surface refuses', () => {
    for (const item of SHOWCASE_NAV) {
      const path = item.href.split('#')[0] ?? '';
      if (path === '' || path === '/') continue;
      expect(isPublicSurfacePath(path), `${item.label} → ${item.href}`).toBe(true);
    }
  });

  it('offers the whole product in the navigation, not one page of it', () => {
    const labels = SHOWCASE_NAV.map((i) => i.label);
    for (const expected of [
      'Compounds',
      'Protocols',
      'Quality',
      'Foundations',
      'Sources',
      'Search',
    ]) {
      expect(labels, expected).toContain(expected);
    }
  });

  /*
   * The three pages that describe the index itself. They are in the footer
   * rather than the navigation, which is the right place for something a
   * reader looks for once, and also the place nobody checks — so the list is
   * asserted here, and asserted to be served, since a footer link to the
   * refusal page is worse than no footer link.
   */
  it('offers what the index says about itself', () => {
    const labels = ABOUT_LINKS.map(([, label]) => label);
    expect(labels).toEqual(['Methodology', 'Editorial policy', 'Corrections']);
    for (const [href, label] of ABOUT_LINKS) {
      expect(isPublicSurfacePath(href), `${label} → ${href}`).toBe(true);
    }
  });

  /*
   * And the footer actually renders them. The list being right and unused is
   * exactly the failure the list was introduced to prevent.
   */
  it('renders the about links in the footer', () => {
    expect(chrome).toMatch(/ABOUT_LINKS\.map/);
  });
});
