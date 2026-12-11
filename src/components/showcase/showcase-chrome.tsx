import Image from 'next/image';
import Link from 'next/link';

/**
 * Chrome for the public site.
 *
 * Four destinations, all within the experience itself. The research
 * application's routes are intact and reachable directly, but they are not the
 * public journey yet, so the header does not lead there.
 *
 * The phone menu is a native <details> disclosure: it works before hydration,
 * needs no script, and has no hover dependency.
 */

/*
 * Every item was an anchor on the home page until phase 13. Search and the
 * source register are pages, and a page a reader cannot reach from the chrome
 * is a page that exists for whoever already knows its address. Phase 16 takes
 * the whole navigation properly; these two are here because the work of phases
 * 12 and 13 is otherwise unreachable.
 */
/*
 * What the index says about itself. Kept beside the navigation it is not part
 * of, so that a page added to one and forgotten in the other is visible in a
 * single file rather than in two.
 */
export const ABOUT_LINKS = [
  ['/research/methodology', 'Methodology'],
  ['/research/editorial-policy', 'Editorial policy'],
  ['/research/corrections', 'Corrections'],
] as const;

export const SHOWCASE_NAV = [
  { href: '/compounds', label: 'Compounds' },
  { href: '/research/protocols', label: 'Protocols' },
  { href: '/research/quality', label: 'Quality' },
  { href: '/research/learn', label: 'Foundations' },
  { href: '/research/pulse', label: 'Pulse' },
  { href: '/research/sources', label: 'Sources' },
  { href: '/research/search', label: 'Search' },
] as const;

/**
 * The brand logo — the supplied artwork, reversed for the dark chrome. Its
 * accessible name is the organisation's name. Height is fixed and width
 * follows the artwork's proportions (1200 × 437).
 */
function Logo({ size = 'header' }: { size?: 'header' | 'footer' }) {
  const header = size === 'header';
  return (
    <Link href="/" className="inline-flex shrink-0 items-center" aria-label="The Tides Index — home">
      <Image
        src="/brand/tides-index-logo-reversed.png"
        alt="The Tides Index"
        width={1200}
        height={437}
        priority={header}
        sizes={header ? '(min-width: 768px) 176px, 132px' : '264px'}
        className={header ? 'h-12 w-auto md:h-16' : 'h-20 w-auto sm:h-24'}
      />
    </Link>
  );
}

export function ShowcaseHeader() {
  return (
    <>
      <a
        href="#main"
        className="sx-skip"
      >
        Skip to content
      </a>
      <header className="sx-header">
        <div className="sx-wrap flex h-[4.5rem] items-center justify-between md:h-20">
          <Logo />

          <nav aria-label="Primary" className="hidden md:block">
            <ul className="flex items-center gap-10">
              {SHOWCASE_NAV.map((item, i) => (
                <li key={item.href}>
                  {/* Protocols is the one thing to do today; it is marked, not boxed. */}
                  <a href={item.href} className="sx-navlink" data-primary={i === 0 ? '' : undefined}>
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>


          <details className="sx-menu relative md:hidden">
            <summary
              aria-label="Menu"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--sx-line-strong)] bg-[rgb(6_20_30/0.6)]"
            >
              <svg className="sx-menu-icon-open" width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
                <path d="M2 5h14M2 9h14M2 13h9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
              <svg className="sx-menu-icon-close" width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
                <path d="M4 4l10 10M14 4L4 14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </summary>
            <nav
              aria-label="Primary"
              className="absolute right-0 top-[calc(100%+0.75rem)] w-[min(18rem,calc(100vw-2.5rem))] rounded-2xl border border-[var(--sx-line-strong)] bg-[rgb(4_16_25/0.96)] p-2 shadow-2xl backdrop-blur-xl"
            >
              <ul>
                {SHOWCASE_NAV.map((item) => (
                  <li key={item.href}>
                    <a
                      href={item.href}
                      className="flex items-center justify-between rounded-xl px-4 py-3.5 text-[0.95rem] text-[var(--sx-text)] hover:bg-[rgb(34_211_238/0.08)]"
                    >
                      {item.label}
                      <span aria-hidden="true" className="text-[var(--sx-cyan)]">→</span>
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          </details>
        </div>
      </header>
    </>
  );
}

const POSITIONING = [
  ['Independent', 'Editorially independent, with nothing to sell.'],
  ['Source-linked', 'Every statement traces back to a named source.'],
  ['Research-focused', 'Human, preclinical and practitioner evidence kept apart.'],
  ['Vendor-neutral', 'No products, rankings or affiliate links.'],
] as const;

export function ShowcaseFooter() {
  return (
    <footer id="about" className="relative border-t border-[var(--sx-line)] bg-[var(--sx-bg)]">
      <div className="sx-wrap py-16 sm:py-20">
        <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] lg:gap-20">
          <div data-reveal>
            <Logo size="footer" />
            <p className="sx-lede mt-6 max-w-[34ch] !text-base">
              Independent peptide science, made understandable — for practitioners and for the people they
              care for.
            </p>
          </div>

          <div data-reveal style={{ '--delay': '0.1s' } as React.CSSProperties}>
            <p className="sx-kicker">About The Tides Index</p>
            <dl className="mt-6 grid gap-x-10 gap-y-7 sm:grid-cols-2">
              {POSITIONING.map(([title, body]) => (
                <div key={title} className="border-l border-[var(--sx-line-strong)] pl-4">
                  <dt className="font-medium text-[var(--sx-text)]">{title}</dt>
                  <dd className="mt-1 text-sm leading-relaxed text-[var(--sx-soft)]">{body}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        <div className="sx-divider mt-16" />

        {/*
         * The three pages that describe the index itself. In the footer rather
         * than the navigation because a reader looks for them once, when
         * deciding whether to trust any of this, and because a ten-item top
         * nav is how a nav stops being read. They were reachable only in the
         * research application until now, so the public surface asserted a
         * great deal about evidence and nothing about the standards behind it.
         */}
        <nav aria-label="About this index" className="mt-8">
          <ul className="flex flex-wrap gap-x-7 gap-y-3">
            {ABOUT_LINKS.map(([href, label]) => (
              <li key={href}>
                <Link
                  href={href}
                  className="sx-mono text-[0.68rem] tracking-[0.14em] text-[var(--sx-faint)] uppercase transition-colors hover:text-[var(--sx-cyan-soft)]"
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="mt-8 flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
          <p className="max-w-[78ch] text-xs leading-relaxed text-[var(--sx-faint)]">
            The Tides Index is an independent, educational peptide research reference. It sells nothing and
            recommends no treatment.
          </p>
          <p className="sx-mono shrink-0 text-[0.68rem] tracking-[0.18em] text-[var(--sx-faint)]">
            THETIDESINDEX.COM · © {new Date().getFullYear()}
          </p>
        </div>
      </div>
    </footer>
  );
}
