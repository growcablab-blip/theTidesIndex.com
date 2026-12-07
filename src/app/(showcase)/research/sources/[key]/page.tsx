import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getSource, getSourceFunding } from '@/server/public/queries';
import { SourceRecord } from '@/components/showcase/research/source-record';

/**
 * A source record on the public surface.
 *
 * Citations used to name a work and stop there. They resolve here.
 *
 * There is no exposure list in front of this page, and there should not be: a
 * source is public exactly when the database says it is. `public_v_sources`
 * already excludes demonstration records and anything marked `exclude`, and it
 * carries no filename, path, hash or extracted text, so there is nothing here
 * that an editorial gate would be protecting.
 *
 * It lives under /research/sources rather than /sources because the research
 * application still serves its own /sources on the other surface, in the older
 * chrome. When that one is retired this path is the one that stays.
 */
export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ key: string }>;
}): Promise<Metadata> {
  const { key } = await params;
  const source = await getSource(key);
  if (source === null) return { title: 'Not in the index' };
  return {
    title: `${source.title} — source record`,
    description: source.primaryRole ?? `What The Tides Index holds of ${source.title}.`,
  };
}

export default async function SourceRoute({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  const source = await getSource(key);
  if (source === null) notFound();

  const funding = await getSourceFunding(key);
  return <SourceRecord source={source} funding={funding} />;
}
