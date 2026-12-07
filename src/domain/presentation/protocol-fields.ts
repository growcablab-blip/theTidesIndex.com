import type { ProtocolFieldComparison } from '@/domain/protocols/protocol-comparison';

/**
 * The words a surface puts on a field comparison, and on the kind of record a
 * regimen is.
 *
 * Moved out of the research surface's comparison component when the showcase
 * grew its own. The wording is the thing that must not diverge: a regimen read
 * as "Human trial regimen" on one page and "Randomised human trial" on another
 * is one record described twice, and a reader comparing the two has no way to
 * know it is the same thing. Marks, colours and layout stay with each surface,
 * because those are a house style; these sentences are the product.
 *
 * Pure and deterministic. No React, no server imports.
 */

/**
 * What kind of regimen a record is, by evidence-type key.
 *
 * Not the source type. "Practitioner reference" is the taxonomy's word for a
 * kind of *source*; what a clinic needs beside a regimen is what kind of thing
 * the regimen is, which is a different sentence.
 */
const EVIDENCE_CONTEXT: Readonly<Record<string, string>> = {
  approved_label_evidence: 'Approved-label regimen',
  human_rct: 'Human trial regimen',
  human_controlled_nonrandomized: 'Human trial regimen',
  human_prospective_uncontrolled: 'Human study regimen',
  human_observational: 'Human observational',
  human_case_series: 'Human case series',
  human_case_report: 'Human case report',
  human_pk_pd: 'Human pharmacokinetic study',
  animal_in_vivo: 'Preclinical — animal',
  in_vitro: 'Preclinical — laboratory',
  practitioner_reference: 'Practitioner handbook',
  expert_commentary: 'Expert commentary',
  experiential_anecdotal: 'Experiential report',
  regulatory_reference: 'Regulatory reference',
  academic_reference: 'Academic reference',
};

/**
 * The taxonomy's public label mapped to an evidence-type key, for the records
 * that carry the display label and not the key.
 */
const BY_LABEL: Readonly<Record<string, string>> = {
  // The taxonomy's current public labels, exactly as evidence_types.json has
  // them. When the first human-study regimens arrived these were missing, so a
  // trial column in the comparison read "Randomised human trial" while the
  // same record's card read "Human trial regimen" — one regimen, two wordings.
  'Approved product labelling': 'approved_label_evidence',
  'Randomised human trial': 'human_rct',
  'Controlled human study, not randomised': 'human_controlled_nonrandomized',
  'Uncontrolled human study': 'human_prospective_uncontrolled',
  'Human observational study': 'human_observational',
  'Human case series': 'human_case_series',
  'Human case report': 'human_case_report',
  'Human pharmacokinetic study': 'human_pk_pd',
  'Animal study': 'animal_in_vivo',
  'Laboratory (in vitro) study': 'in_vitro',
  'Practitioner reference': 'practitioner_reference',
  'Expert commentary': 'expert_commentary',
  'Experiential report': 'experiential_anecdotal',
  'Academic reference': 'academic_reference',
  // Older wordings, kept so a stale label still maps.
  'Approved label': 'approved_label_evidence',
  'Approved-label evidence': 'approved_label_evidence',
  'Randomised controlled trial': 'human_rct',
  'Human pharmacokinetics': 'human_pk_pd',
};

export type ContextTone = 'approved' | 'human' | 'preclinical' | 'reported';

const TONE: Readonly<Record<string, ContextTone>> = {
  approved_label_evidence: 'approved',
  regulatory_reference: 'approved',
  human_rct: 'human',
  human_controlled_nonrandomized: 'human',
  human_prospective_uncontrolled: 'human',
  human_observational: 'human',
  human_case_series: 'human',
  human_case_report: 'human',
  human_pk_pd: 'human',
  animal_in_vivo: 'preclinical',
  in_vitro: 'preclinical',
};

function keyFor(evidenceTypeLabel: string, evidenceTypeKey?: string): string | null {
  const key = evidenceTypeKey ?? BY_LABEL[evidenceTypeLabel];
  return key !== undefined && key in EVIDENCE_CONTEXT ? key : null;
}

/** What kind of regimen this record is. Falls back to the label it was given. */
export function evidenceContextLabel(
  evidenceTypeLabel: string,
  evidenceTypeKey?: string,
): string {
  const key = keyFor(evidenceTypeLabel, evidenceTypeKey);
  return key === null ? evidenceTypeLabel : (EVIDENCE_CONTEXT[key] ?? evidenceTypeLabel);
}

/** Which family of record it belongs to, for a surface that tints by kind. */
export function evidenceContextTone(
  evidenceTypeLabel: string,
  evidenceTypeKey?: string,
): ContextTone {
  const key = keyFor(evidenceTypeLabel, evidenceTypeKey);
  return key === null ? 'reported' : (TONE[key] ?? 'reported');
}

/** The label for a field's state. The words carry the meaning; a mark repeats it. */
export function fieldStateLabel(
  comparison: Pick<ProtocolFieldComparison, 'state' | 'acrossSources'>,
): string {
  switch (comparison.state) {
    case 'difference':
      return 'Difference between sources';
    case 'variation':
      return 'Within-source variation';
    case 'agreement':
      return comparison.acrossSources
        ? 'Agreement between sources'
        : 'Agreement within one source’s records';
    case 'single':
      return 'Reported by one source only';
    default:
      return 'Not reported by any source';
  }
}

/** The line under a state label: counts only, never a value. */
export function fieldStateDetail(comparison: ProtocolFieldComparison): string | null {
  const { state, total, reportedCount, wordings, reportingSourceCount, sourcesWithVariation } =
    comparison;
  const of = `${String(reportedCount)} of ${String(total)}`;
  switch (state) {
    case 'difference':
      return [
        `${String(wordings.length)} distinct wordings from ${String(reportingSourceCount)} sources`,
        `reported by ${of}`,
        ...(sourcesWithVariation.length > 0
          ? [`also varies within ${sourcesWithVariation.join(', ')}`]
          : []),
      ].join(' · ');
    case 'variation':
      return `${String(wordings.length)} wordings, all from ${sourcesWithVariation[0] ?? 'one source'} · reported by ${of}`;
    case 'agreement':
      return `Reported alike by ${of}`;
    case 'single':
      return `Reported by 1 of ${String(total)} · nothing to compare it with`;
    default:
      return null;
  }
}
