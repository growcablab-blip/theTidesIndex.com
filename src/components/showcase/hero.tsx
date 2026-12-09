import Link from 'next/link';
import { HeroStage } from './hero/hero-stage';
import { HERO_STILL_LQIP } from './hero/still-lqip';

/**
 * The opening: a human research system, entered through a peptide.
 *
 * The hero is a pinned stage inside a taller track (about 1.9 screens), so a
 * short scroll plays the sequence — peptide, receptors, signal, the body
 * responding — and then the page moves on to what is useful.
 *
 * Layers, back to front: the still (a frame rendered from the same 3D scene,
 * and the whole visual for reduced motion or no WebGL), the live WebGL canvas,
 * a legibility scrim, the copy, and the phase indicator. The copy is ordinary
 * DOM throughout and never part of a rendered frame.
 */

const PHASES = [
  { key: 'peptide', label: 'Peptide structure' },
  { key: 'receptor', label: 'Receptor signaling' },
  { key: 'system', label: 'System response' },
] as const;

/**
 * The still, and the thing that paints before it.
 *
 * Served as static files rather than through the image optimiser. This is the
 * page's largest contentful element, and producing it on demand meant the first
 * visitor after a deploy waited for a half-megabyte JPEG to be transcoded: about
 * four seconds of black screen on a cold mobile load. The WebP derivatives are
 * built by `npm run hero:optimise` and committed, so the first request is a file
 * read.
 *
 * Underneath sits a twenty-four-pixel placeholder inlined as a data URI, one per
 * breakpoint, so the very first paint is the picture's own colours. It costs a
 * few hundred bytes and is covered as soon as the still decodes.
 */
function HeroStill() {
  return (
    <div className="sx-hero-still">
      <div
        className="sx-hero-lqip sx-hero-lqip-desktop"
        style={{ backgroundImage: `url("${HERO_STILL_LQIP.desktop}")` }}
        aria-hidden="true"
      />
      <div
        className="sx-hero-lqip sx-hero-lqip-mobile"
        style={{ backgroundImage: `url("${HERO_STILL_LQIP.mobile}")` }}
        aria-hidden="true"
      />
      <picture>
        <source
          type="image/webp"
          media="(min-width: 820px)"
          sizes="100vw"
          srcSet="/hero/still-desktop-1600.webp 1600w, /hero/still-desktop.webp 2400w"
        />
        <source
          type="image/webp"
          media="(max-width: 819px)"
          sizes="100vw"
          srcSet="/hero/still-mobile-780.webp 780w, /hero/still-mobile.webp 1170w"
        />
        <source media="(min-width: 820px)" srcSet="/hero/still-desktop.jpg" />
        <img
          src="/hero/still-mobile.jpg"
          alt=""
          width={1170}
          height={2532}
          fetchPriority="high"
          decoding="async"
        />
      </picture>
    </div>
  );
}

export function Hero() {
  return (
    <section id="hero" className="sx-hero-track" aria-labelledby="hero-title" data-phase="peptide">
      <div className="sx-hero-stage">
        <HeroStill />
        <HeroStage trackId="hero" />
        <div className="sx-hero-scrim" aria-hidden="true" />

        <div className="sx-wrap sx-hero-copy relative z-[4]">
          <div className="max-w-[54rem]">
            <p className="sx-eyebrow sx-enter flex items-center gap-3" style={{ '--delay': '0.15s' } as React.CSSProperties}>
              <span className="inline-block h-px w-10 bg-[var(--sx-cyan)]" aria-hidden="true" />
              Independent peptide science
            </p>

            <h1 id="hero-title" className="sx-display mt-6 sm:mt-7">
              <span className="sx-enter block" style={{ '--delay': '0.3s' } as React.CSSProperties}>
                Peptide research,
              </span>
              <span className="sx-enter sx-glow-text block pb-2" style={{ '--delay': '0.45s' } as React.CSSProperties}>
                made understandable.
              </span>
            </h1>

            <p className="sx-lede sx-enter mt-5 max-w-[36ch] sm:mt-7" style={{ '--delay': '0.65s' } as React.CSSProperties}>
              Explore the science. Compare reported protocols. Understand what we know
              <span className="text-[var(--sx-text)]"> — and what we don&rsquo;t.</span>
            </p>

            <div className="sx-enter mt-8 flex flex-col gap-3 sm:mt-10 sm:flex-row sm:gap-4" style={{ '--delay': '0.85s' } as React.CSSProperties}>
              {/*
                * The first action is to enter the index, not to scroll. It was
                * an anchor while there was nothing to enter.
                */}
              <Link href="/compounds" className="sx-btn sx-btn-primary">
                Explore the compounds <span className="sx-arrow" aria-hidden="true">&rarr;</span>
              </Link>
              <a href="#protocols" className="sx-btn sx-btn-ghost">
                Protocol guides
              </a>
            </div>
          </div>
        </div>

        <ol className="sx-hero-phases sx-enter" aria-hidden="true" style={{ '--delay': '1.2s' } as React.CSSProperties}>
          {PHASES.map((ph, i) => (
            <li key={ph.key} data-step={ph.key}>
              <span className="sx-mono">{String(i + 1).padStart(2, '0')}</span>
              <span>{ph.label}</span>
            </li>
          ))}
          <li className="sx-hero-progress" aria-hidden="true">
            <span />
          </li>
        </ol>

        <div className="sx-scroll-cue" aria-hidden="true" />
      </div>
    </section>
  );
}
