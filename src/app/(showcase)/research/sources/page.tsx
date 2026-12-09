import type { Metadata } from 'next';
import { listSources } from '@/server/public/queries';
import { SourceRegister } from '@/components/showcase/research/source-register';

/**
 * The source register.
 *
 * Every work this index has registered, grouped by what kind of thing it is,
 * because that is the distinction a reader weighing a statement needs first: a
 * practitioner handbook and a randomised trial are not two opinions about the
 * same question. Each row also says what this index holds of the work, which
 * is the second distinction and the one the page used not to draw at all.
 *
 * The register is a list of records, never a library. No source file is served
 * from here and none ever will be. The reading comes from
 * `public_v_sources`, which carries no filename, path, hash or extracted text,
 * so that property is structural rather than a matter of care here.
 *
 * The whole list goes to the client in one request and is narrowed there. For
 * 220 rows of bibliographic text that is cheaper than a round trip per filter,
 * and it keeps the figures above the list counted from the rows below it.
 */
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Sources',
  description:
    'Every work The Tides Index has registered, what each can support, how far each has been checked, and which of them this index holds.',
};

export default async function SourcesRoute() {
  const sources = await listSources();
  return <SourceRegister sources={sources} />;
}
