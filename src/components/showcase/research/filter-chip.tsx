import Link from 'next/link';

/**
 * A filter chip: one narrowing choice, as a link.
 *
 * A link rather than a control, so a narrowed reading has an address a reader
 * can share, bookmark or reload, and so the pages that use it need no client
 * JavaScript to filter.
 *
 * The vertical padding is not decoration. At `py-1.5` the chip measured 22
 * pixels tall on a phone, under the 24 by 24 minimum in WCAG 2.2 target size,
 * which on a facet row of thirty chips is the difference between narrowing a
 * list and mis-tapping it. It is one component rather than two because it was
 * two, written twice, and the second copy would not have been corrected.
 */
export function FilterChip({
  href,
  active,
  children,
}: {
  href: string;
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? 'true' : undefined}
      className={`sx-mono inline-flex min-h-[1.75rem] items-center rounded-full border px-4 py-2 text-[0.6875rem] tracking-[0.1em] uppercase transition-colors ${
        active
          ? 'border-[var(--sx-cyan-soft)] text-[var(--sx-text)]'
          : 'border-[var(--sx-line-strong)] text-[var(--sx-faint)] hover:text-[var(--sx-soft)]'
      }`}
    >
      {children}
    </Link>
  );
}
