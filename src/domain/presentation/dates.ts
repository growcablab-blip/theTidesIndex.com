/**
 * A date, as a reader reads it.
 *
 * This was a function in the research application's presentation primitives,
 * which is where it belonged while that surface was the only one printing a
 * date. The showcase needed it for the corrections record, and importing a
 * component module from the other surface to get a pure string function is the
 * kind of dependency that makes a surface hard to retire.
 *
 * UTC on purpose. The dates here are editorial facts — when a correction was
 * published, when a regulatory position was checked — and rendering one in the
 * reader's zone would move it by a day either side of midnight, so two readers
 * would see the index disagree with itself about a date that is not a moment.
 *
 * "Not recorded" rather than an empty string or a dash: the absence of a date
 * is itself a fact about the record, and the pages here say so everywhere else.
 */
export function formatDate(value: string | null): string {
  if (!value) return 'Not recorded';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Not recorded';
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}
