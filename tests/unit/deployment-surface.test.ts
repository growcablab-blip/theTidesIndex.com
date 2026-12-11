/**
 * The public deployment serves the holding experience and nothing else.
 *
 * The research application's routes exist in the same codebase; on the public
 * service they must answer 404 even by direct link, and on the research
 * service (the default) nothing changes.
 */
import { describe, expect, it } from 'vitest';
import { currentSurface, isPublicSurfacePath } from '@/domain/publishing/surface';

describe('currentSurface', () => {
  it('defaults to the research application', () => {
    expect(currentSurface({})).toBe('research');
    expect(currentSurface({ TIDES_SURFACE: '' })).toBe('research');
    expect(currentSurface({ TIDES_SURFACE: 'staging' })).toBe('research');
  });

  it('is public only when explicitly configured', () => {
    expect(currentSurface({ TIDES_SURFACE: 'public' })).toBe('public');
    expect(currentSurface({ TIDES_SURFACE: ' Public ' })).toBe('public');
  });
});

describe('isPublicSurfacePath', () => {
  it('serves the home page and guide pages', () => {
    for (const path of ['/', '/guides/recovery-protocol', '/guides/recovery-protocol/', '/robots.txt', '/hero/figure.bin', '/hero/still-desktop.jpg', '/hero/still-mobile-780.webp', '/guides/recovery-protocol.webp', '/guides/recovery-protocol.pdf']) {
      expect(isPublicSurfacePath(path), path).toBe(true);
    }
  });

  it('serves compound profiles, whose own gate decides which slug resolves', () => {
    for (const path of ['/compounds/bpc-157', '/compounds/not-a-compound']) {
      expect(isPublicSurfacePath(path), path).toBe(true);
    }
  });

  it('serves combination records, whose own gate decides which slug resolves', () => {
    for (const path of ['/combinations/bpc-157-tb-500', '/combinations/not-a-combination']) {
      expect(isPublicSurfacePath(path), path).toBe(true);
    }
  });

  /**
   * The source register. No exposure list stands in front of it, so the
   * allowlist is the whole gate and is tested as one: a citation must resolve,
   * and nothing shaped like a file may be reached through it.
   */
  it('serves the source register and its records', () => {
    for (const path of [
      '/research/sources',
      '/research/sources/',
      '/research/sources/SRC-002',
      '/research/sources/SRC-002/',
    ]) {
      expect(isPublicSurfacePath(path), path).toBe(true);
    }
  });

  /*
   * The readings the public surface serves in its own register. Each is the
   * path that stays when the reference application's older chrome is retired,
   * which is why the refusal list below still contains /search, /protocols
   * and /learn: those are that application's, in that chrome, and serving
   * them here is how a reader finds out there are two Tides experiences.
   */
  it('serves search, the protocol explorer and foundations', () => {
    for (const path of [
      '/research/search',
      '/research/search/',
      '/research/protocols',
      '/research/learn',
      '/research/learn/what-is-a-peptide',
      '/research/learn/routes-of-administration/',
      '/research/pulse',
      '/compounds',
    ]) {
      expect(isPublicSurfacePath(path), path).toBe(true);
    }
  });

  it('refuses anything else under /research', () => {
    for (const path of [
      '/research/sources/SRC-002/file.pdf',
      '/research/learn/a/b',
      '/research/learn/../../admin',
      '/research/protocols/stacks/x',
      '/research/search/q',
      '/research/pulse/x',
      '/research/sources/nested/key',
      '/research/sources/../../admin',
      '/research/sources/..',
      '/research/sources/...',
      '/research/trials',
      '/research/evidence',
    ]) {
      expect(isPublicSurfacePath(path), path).toBe(false);
    }
  });

  /*
   * `/sitemap.xml` was in the list below, asserted as refused, and that is how
   * the omission survived phases 23 and 24. The sitemap route was rewritten to
   * describe whichever surface is deployed, a suite was written over every
   * path it emits, and the file itself was being rewritten to the not-found
   * page on the public domain — while `robots.txt` advertises it as soon as
   * indexing is enabled. A test can hold a defect in place as firmly as it
   * holds a decision, and the only difference is whether anyone asks what the
   * assertion is for.
   */
  it('serves its own sitemap', () => {
    expect(isPublicSurfacePath('/sitemap.xml')).toBe(true);
  });

  it('refuses every research, search and admin route', () => {
    for (const path of [
      '/reference',
      '/peptides',
      '/peptides/bpc-157',
      '/protocols',
      '/protocols/stacks/bpc-157-tb-500',
      '/research',
      '/quality',
      '/quality/certificate-of-analysis',
      '/sources',
      '/sources/some-key',
      '/learn',
      '/search',
      '/coverage',
      '/admin',
      '/admin/sign-in',
      '/dev/review-packet/x',
      '/guides',
      '/guides/a/b',
      '/guides/../admin',
      '/hero',
      '/hero/',
      '/hero/../admin',
      '/hero/nested/file.bin',
      '/guides/recovery-protocol.exe',
      '/guides/nested/file.png',
      '/combinations',
      '/combinations/',
      '/combinations/a/b',
      '/combinations/../admin',
    ]) {
      expect(isPublicSurfacePath(path), path).toBe(false);
    }
  });
});
