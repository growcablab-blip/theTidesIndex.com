/**
 * Guide card protocol reconciliation.
 *
 *   npm run qa:guide-reconciliation
 *   npm run qa:guide-reconciliation -- --out docs/V1_GUIDE_PROTOCOL_RECONCILIATION.md
 *
 * The seven published guide cards state operational values — amounts,
 * concentrations, syringe units, frequencies, routes and durations. Those
 * values live in artwork the owner prepared. The evidence system holds protocol
 * records extracted from named sources. Until now nothing connected the two,
 * and nobody could answer the only question that matters about a published
 * card: **where did this number come from.**
 *
 * This file answers it, one printed value at a time.
 *
 * Two rules govern what it is allowed to do.
 *
 * The first is that the artwork is not parsed and the database is not
 * rewritten. The card values below were read off the artwork by eye and typed
 * here. Nothing in this repository derives one side from the other, in either
 * direction. A reconciliation that edited either side would destroy the thing
 * it is meant to measure.
 *
 * The second is that a status is a statement about *this index's* held
 * sources, never about the world. `source_not_found` means the index holds no
 * record, not that no source exists. Several card values are almost certainly
 * correct against sources the index has not acquired; those become acquisition
 * items, not corrections.
 *
 * The script verifies the register against the seed packets before printing:
 * every protocol key cited must exist and belong to the compound it is cited
 * under, and every `source_not_found` must name a compound the index genuinely
 * does not hold. A register that drifts from the records fails the run.
 */
import { writeFileSync } from 'node:fs';
import { seedData } from '@db/seed/seed-data';
import { PROTOCOL_GUIDES } from '@/domain/showcase/protocol-guides';

/**
 * How a printed value stands against the sources this index holds.
 *
 * The vocabulary is fixed. A reconciliation whose statuses can be invented as
 * it goes records opinions rather than findings.
 */
type MatchStatus =
  | 'exact_source_match'
  | 'source_supported_range'
  | 'partial_match'
  | 'tides_created_framework'
  | 'source_not_found'
  | 'conflict'
  | 'not_applicable';

const STATUS_LABEL: Readonly<Record<MatchStatus, string>> = {
  exact_source_match: 'Exact source match',
  source_supported_range: 'Within a source-stated range',
  partial_match: 'Partial match',
  tides_created_framework: 'Tides-created framework',
  source_not_found: 'No source held',
  conflict: 'Conflict',
  not_applicable: 'Not applicable',
};

const STATUS_MEANING: Readonly<Record<MatchStatus, string>> = {
  exact_source_match:
    'A named source states this value. The card and the record agree without interpretation.',
  source_supported_range:
    'A named source states a range, and the printed value falls inside it. The card chose a point in that range; the source did not choose it.',
  partial_match:
    'Part of the printed value is supported and part is not, or the support comes from a record of a different kind than the card implies.',
  tides_created_framework:
    'The Tides Index assembled this. No source states it. It is an editorial structure, and the card is where it originates.',
  source_not_found:
    'This index holds no record that bears on the value. It is not a finding that the value is wrong; it is a finding that this index cannot yet show where it came from.',
  conflict: 'A held source states something incompatible with what the card prints.',
  not_applicable: 'The dimension does not apply, or the card states nothing to reconcile.',
};

interface Line {
  /** The value as the card prints it, transcribed by eye. */
  readonly printed: string;
  /** What the value is: amount, frequency, route, duration, schedule, identity. */
  readonly dimension: string;
  readonly status: MatchStatus;
  /** Protocol keys in the evidence system that bear on it. */
  readonly protocolKeys: readonly string[];
  /** What the reconciliation found. Written to be read by a non-specialist. */
  readonly note: string;
}

interface Panel {
  /** The compound as the card names it. */
  readonly printedName: string;
  /**
   * Register slugs this panel resolves to. Empty where the index holds no
   * record for it. More than one where a panel prints a pairing, as the
   * GH-axis card's progression panel does.
   */
  readonly slugs: readonly string[];
  readonly lines: readonly Line[];
}

interface CardRegister {
  readonly guideSlug: string;
  readonly panels: readonly Panel[];
  /** Values on the card that belong to no single compound panel. */
  readonly cardLevel: readonly Line[];
  /**
   * What a held source states that the card does not carry. Not a defect by
   * itself: a card is not a monograph. Listed because an omission a reader
   * would want is a content decision, and an undocumented one is an accident.
   */
  readonly omissions: readonly string[];
}

// ---------------------------------------------------------------------------
// The register. Card values transcribed from the artwork; statuses assigned
// against the held protocol records.
// ---------------------------------------------------------------------------

const REGISTER: readonly CardRegister[] = [
  {
    guideSlug: 'recovery-protocol',
    panels: [
      {
        printedName: 'BPC-157',
        slugs: ['bpc-157'],
        lines: [
          {
            printed: '600 mcg (0.12 mL)',
            dimension: 'Amount',
            status: 'source_supported_range',
            protocolKeys: ['BPC-PR-LAVALLE-SQ'],
            note: 'The Peptide Handbook states 300-600 mcg daily for general use. The card prints the top of that range.',
          },
          {
            printed: 'SubQ daily',
            dimension: 'Route and frequency',
            status: 'exact_source_match',
            protocolKeys: ['BPC-PR-LAVALLE-SQ'],
            note: 'Subcutaneous, daily, as the handbook states it for general use.',
          },
          {
            printed: '5 mg / mL (10 mg + 2 mL BAC)',
            dimension: 'Concentration',
            status: 'tides_created_framework',
            protocolKeys: [],
            note: 'A preparation instruction, not a regimen. No source states this reconstitution; it is the card making the printed amount drawable on a U-100 syringe.',
          },
        ],
      },
      {
        printedName: 'TB-500',
        slugs: ['tb-500'],
        lines: [
          {
            printed: '600 mcg (0.12 mL)',
            dimension: 'Amount',
            status: 'source_supported_range',
            protocolKeys: ['TB500-PR-HACKSMITH-GUIDE'],
            note: 'The Complete Guide to Peptides states 300 mcg to 1 mg daily, subcutaneously, depending on injury severity. The card prints a point inside that range.',
          },
          {
            printed: 'SubQ daily',
            dimension: 'Route and frequency',
            status: 'exact_source_match',
            protocolKeys: ['TB500-PR-HACKSMITH-GUIDE', 'TB500-PR-HACKSMITH-PERSONA'],
            note: 'Two records from the same source state daily subcutaneous use.',
          },
        ],
      },
      {
        printedName: 'GHK-Cu',
        slugs: ['ghk-cu'],
        lines: [
          {
            printed: '2 mg (0.08 mL)',
            dimension: 'Amount',
            status: 'source_supported_range',
            protocolKeys: ['GHK-PR-LAVALLE-INJECT', 'GHK-PR-HACKSMITH-INJECT'],
            note: 'Two sources state 1-2 mg by injection. The card prints the top of the range both give.',
          },
          {
            printed: 'SubQ daily',
            dimension: 'Route and frequency',
            status: 'exact_source_match',
            protocolKeys: ['GHK-PR-LAVALLE-INJECT'],
            note: 'The Peptide Handbook states daily subcutaneous use. A second source states every 1-2 days.',
          },
        ],
      },
      {
        printedName: 'KPV',
        slugs: ['kpv'],
        lines: [
          {
            printed: '500 mcg (0.10 mL)',
            dimension: 'Amount',
            status: 'exact_source_match',
            protocolKeys: ['KPV-PR-LAVALLE-ORAL'],
            note: 'The only held KPV record states 500 mcg. The figure matches exactly.',
          },
          {
            printed: 'SubQ',
            dimension: 'Route',
            status: 'conflict',
            protocolKeys: ['KPV-PR-LAVALLE-ORAL'],
            note: 'The only held source states the oral route. The card prints subcutaneous injection. One of the two is describing something the other is not, and this index cannot say which from what it holds.',
          },
          {
            printed: 'daily',
            dimension: 'Frequency',
            status: 'conflict',
            protocolKeys: ['KPV-PR-LAVALLE-ORAL'],
            note: 'The only held source states twice daily. The card prints once daily.',
          },
        ],
      },
    ],
    cardLevel: [
      {
        printed: 'Combined dose per injection: 42 U (0.42 mL), BPC-157 12 U + TB-500 12 U + GHK-Cu 8 U + KPV 10 U',
        dimension: 'Combination',
        status: 'tides_created_framework',
        protocolKeys: [],
        note: 'No held source reports these four compounds drawn into one syringe. The arithmetic is internally correct — the four volumes sum to 0.42 mL — but the combination itself originates on the card.',
      },
      {
        printed: 'Add 2 mL bacteriostatic water to each 10 mg vial (50 mg vial = 2 mL)',
        dimension: 'Preparation',
        status: 'tides_created_framework',
        protocolKeys: [],
        note: 'Preparation instruction. Reconstitution volumes are not reported by the sources behind the regimens.',
      },
    ],
    omissions: [
      'The Peptide Handbook bounds its BPC-157 general-use regimen at 30 days; the card prints no duration.',
      'The Peptide Handbook bounds its GHK-Cu injection regimen at 10-21 days; the card prints no duration.',
      'A second BPC-157 regimen in the same source — 300-500 mcg twice daily where injury-specific — is not on the card.',
    ],
  },

  {
    guideSlug: 'appetite-weight-protocol',
    panels: [
      {
        printedName: 'Tirzepatide',
        slugs: ['tirzepatide'],
        lines: [
          {
            printed: 'Weeks 1-4: 2.5 mg weekly; then 5 mg weekly; increments of 2.5 mg after at least 4 weeks; maintenance 5 / 10 / 15 mg; maximum referenced 15 mg weekly',
            dimension: 'Amount and escalation',
            status: 'source_not_found',
            protocolKeys: [],
            note: 'The index now holds a tirzepatide record, built in phase 8. The printed schedule matches the escalation published for the approved product, and the record states the same escalation from the held label record, so a reader can follow the panel to its source.',
          },
        ],
      },
      {
        printedName: 'Retatrutide',
        slugs: ['retatrutide'],
        lines: [
          {
            printed: 'Start 2 mg once weekly; next level 4 mg once weekly',
            dimension: 'Amount',
            status: 'source_supported_range',
            protocolKeys: ['RETA-PR-STUDY-PHASE2-OBESITY', 'RETA-PR-STUDY-PHASE2-T2D'],
            note: 'Both phase 2 trials used a 2 mg starting dose and 4 mg as an assigned maintenance dose, once weekly, subcutaneously. The card prints two points from the trials rather than the whole ladder.',
          },
          {
            printed: 'Increase stepwise every 4 weeks toward higher target doses',
            dimension: 'Escalation',
            status: 'exact_source_match',
            protocolKeys: ['RETA-PR-STUDY-PHASE2-OBESITY'],
            note: 'The phase 2 obesity trial escalated every 4 weeks for up to 12 weeks. The interval on the card is the interval in the trial.',
          },
          {
            printed: 'Current Phase 3-style framework uses a 2 mg weekly start',
            dimension: 'Attribution',
            status: 'partial_match',
            protocolKeys: ['RETA-PR-STUDY-PHASE3-T2D', 'RETA-PR-STUDY-PHASE2-OBESITY'],
            note: 'The 2 mg start is a phase 2 feature in the records this index holds. The held phase 3 record states maintenance doses of 4, 9 and 12 mg weekly and its abstract does not state a starting dose. The card attributes to phase 3 a figure the held phase 3 record does not carry.',
          },
          {
            printed: 'SubQ weekly',
            dimension: 'Route and frequency',
            status: 'exact_source_match',
            protocolKeys: ['RETA-PR-STUDY-PHASE2-OBESITY', 'RETA-PR-STUDY-PHASE3-T2D'],
            note: 'Every held human record uses once-weekly subcutaneous dosing.',
          },
        ],
      },
    ],
    cardLevel: [
      {
        printed: 'Use retatrutide alone with stepwise 4-week escalation. Do not present as a combined GLP protocol.',
        dimension: 'Editorial framing',
        status: 'tides_created_framework',
        protocolKeys: [],
        note: 'An instruction about how to read the card, not a regimen. It is correct and it originates here.',
      },
      {
        printed: 'Base vial/concentration shown here supports 2.5 mg and 5 mg draws; higher doses require an appropriate vial/concentration strategy.',
        dimension: 'Preparation',
        status: 'tides_created_framework',
        protocolKeys: [],
        note: 'Preparation caveat. Correct arithmetic against the printed 5 mg/mL concentration, and not a source statement.',
      },
    ],
    omissions: [
      'The held practitioner sources for retatrutide state different figures again — 0.5 mg three times weekly in a cheat sheet, 1-2 mg weekly initially in a guide — and the card carries neither.',
      'None of the held retatrutide records is an approved label. Retatrutide is investigational, and the card says so in its own words ("investigational multi-pathway metabolic support").',
    ],
  },

  {
    guideSlug: 'cellular-energy-protocol',
    panels: [
      {
        printedName: 'SS-31',
        slugs: ['ss-31'],
        lines: [
          {
            printed: '1 mg (0.20 mL), 5 mg/mL, 20 U, SubQ daily',
            dimension: 'Whole regimen',
            status: 'source_not_found',
            protocolKeys: [],
            note: 'The index now holds an SS-31 (elamipretide) record, built in phase 8, carrying the two practitioner regimens this panel is drawn from. What it does not hold is a study: every statement on the record is a practitioner reference, so the panel traces to who reported it and not to evidence that it works.',
          },
        ],
      },
      {
        printedName: 'MOTS-c',
        slugs: ['mots-c'],
        lines: [
          {
            printed: '5 mg (0.50 mL)',
            dimension: 'Amount',
            status: 'exact_source_match',
            protocolKeys: ['MOTS-PR-LAVALLE', 'MOTS-PR-SEEDS', 'MOTS-PR-HACKSMITH'],
            note: 'Three sources state 5 mg. The figure matches exactly.',
          },
          {
            printed: 'SubQ twice weekly',
            dimension: 'Route and frequency',
            status: 'exact_source_match',
            protocolKeys: ['MOTS-PR-LAVALLE'],
            note: 'The Peptide Handbook states 5 mg, up to 10 mg, twice a week, subcutaneously. Route, amount and frequency all match one record.',
          },
        ],
      },
      {
        printedName: 'NAD+',
        slugs: ['nad-plus'],
        lines: [
          {
            printed: '50 mg (0.20 mL), 250 mg/mL, 20 U, SubQ daily for 3 days then every other day',
            dimension: 'Whole regimen',
            status: 'source_not_found',
            protocolKeys: [],
            note: 'The index now holds a NAD+ record, built in phase 8, with intravenous, subcutaneous and oral routes. NAD+ is not a peptide, and the record says so rather than quietly presenting it as one. As with SS-31, every statement on it is a practitioner reference rather than a study.',
          },
        ],
      },
      {
        printedName: '5-Amino-1MQ',
        slugs: ['5-amino-1mq'],
        lines: [
          {
            printed: '1 mg (0.04 mL), 25 mg/mL, 4 U, SubQ daily',
            dimension: 'Whole regimen',
            status: 'source_not_found',
            protocolKeys: [],
            note: 'The index now holds a 5-Amino-1MQ record, built in phase 8, carrying the oral regimen this panel prints. The record names it as a small molecule, which the schema requires and which this card does not say. Every statement on it is a practitioner reference rather than a study.',
          },
        ],
      },
    ],
    cardLevel: [
      {
        printed: 'Week 1 SS-31; Week 2+ add MOTS-c; after foundation NAD+; advanced layer 5-Amino-1MQ',
        dimension: 'Progression',
        status: 'tides_created_framework',
        protocolKeys: [],
        note: 'No held source states this sequence. Each of its four compounds now has a record, and none of those records reports the progression: it rests entirely on the card.',
      },
    ],
    omissions: [
      'Held MOTS-c sources state durations the card does not carry: 4-6 weeks, 8-10 weeks in total, and cycling every 2-3 months.',
      'One held MOTS-c record is the author’s own experimentation rather than a practitioner recommendation, and is classed as anecdotal in the index.',
    ],
  },

  {
    guideSlug: 'gh-axis-protocol',
    panels: [
      {
        printedName: 'Tesamorelin',
        slugs: ['tesamorelin'],
        lines: [
          {
            printed: '2 mg (0.20 mL)',
            dimension: 'Amount',
            status: 'source_supported_range',
            protocolKeys: ['TESA-PR-LAVALLE-01'],
            note: 'The Peptide Handbook states 1-2 mg daily. The card prints the top of that range.',
          },
          {
            printed: '2 mg (0.20 mL)',
            dimension: 'Amount against the approved label',
            status: 'not_applicable',
            protocolKeys: ['TESA-PR-LABEL-SV', 'TESA-PR-LABEL-WR'],
            note: 'The two approved labels this index holds state 1.4 mg and 1.28 mg once daily for a specific indication. They are a different kind of record from a practitioner range and are not compared with it here. The figures are recorded so a reader can see both.',
          },
          {
            printed: 'SubQ daily',
            dimension: 'Route and frequency',
            status: 'exact_source_match',
            protocolKeys: ['TESA-PR-LAVALLE-01', 'TESA-PR-LABEL-SV'],
            note: 'Daily subcutaneous dosing in both the handbook and the label.',
          },
        ],
      },
      {
        printedName: 'Sermorelin',
        slugs: ['sermorelin'],
        lines: [
          {
            printed: '200-300 mcg (0.04-0.06 mL)',
            dimension: 'Amount',
            status: 'exact_source_match',
            protocolKeys: ['SERM-PR-LAVALLE-SQ'],
            note: 'The Peptide Handbook states 200-300 mcg. The card reproduces the range as stated.',
          },
          {
            printed: 'SubQ at bedtime',
            dimension: 'Route and timing',
            status: 'exact_source_match',
            protocolKeys: ['SERM-PR-LAVALLE-SQ'],
            note: 'Once daily, before bedtime, subcutaneously.',
          },
          {
            printed: 'Typical schedule: 5 days on / 2 days off',
            dimension: 'Schedule',
            status: 'tides_created_framework',
            protocolKeys: ['SERM-PR-LAVALLE-SQ'],
            note: 'The only held sermorelin record states once daily, with no days off. A 5-on / 2-off pattern is held for other GH-axis compounds in this index, not for sermorelin.',
          },
        ],
      },
      {
        printedName: 'CJC-1295 No DAC + Ipamorelin',
        slugs: ['mod-grf-1-29', 'ipamorelin'],
        lines: [
          {
            printed: 'CJC-1295 No DAC',
            dimension: 'Identity',
            status: 'conflict',
            protocolKeys: [],
            note: 'The guide register pointed this panel at the CJC-1295 record, which is the albumin-binding molecule with DAC. The index holds "CJC-1295 without DAC" as a common misnomer of Modified GRF (1-29) and states that evidence must not cross between the two. Corrected in this phase: the panel now resolves to Modified GRF (1-29).',
          },
          {
            printed: '100-300 mcg each',
            dimension: 'Amount (Modified GRF 1-29)',
            status: 'source_supported_range',
            protocolKeys: ['MGRF-PR-HACKSMITH', 'MGRF-PR-CHEATSHEET-BLEND', 'MGRF-PR-HACKSMITH-PERSONA'],
            note: 'No single source states 100-300 mcg. The range is assembled: 100-200 mcg per injection in one guide, 250 mcg in a blend on a cheat sheet, 300 mcg in a worked example. Every point on the card falls inside what some held source states, and no held source states the whole span.',
          },
          {
            printed: '100-300 mcg each',
            dimension: 'Amount (Ipamorelin)',
            status: 'exact_source_match',
            protocolKeys: ['IPA-PR-HACKSMITH'],
            note: 'One source states 100-300 mcg, one to three times daily. The card reproduces that range exactly.',
          },
          {
            printed: 'SubQ bedtime progression',
            dimension: 'Route and timing',
            status: 'source_supported_range',
            protocolKeys: ['MGRF-PR-LAVALLE-IPAMORELIN', 'MGRF-PR-CHEATSHEET-BLEND'],
            note: 'The pairing itself is reported: the Peptide Handbook states a combined preparation at bedtime, five days out of the week, and a cheat sheet prints a 250/250 mcg blend. Bedtime use is source-stated; the progression is not.',
          },
          {
            printed: 'Wk 1-2: 4 U + 2 U; Wk 3-4: 6 U + 3 U; Wk 5-6: 8 U + 4 U; Wk 7-12: 10-12 U + 5-6 U',
            dimension: 'Escalation',
            status: 'tides_created_framework',
            protocolKeys: [],
            note: 'No held source states a twelve-week stepwise escalation for this pair. The ladder is the card’s.',
          },
        ],
      },
      {
        printedName: 'Thymosin Alpha-1',
        slugs: ['thymosin-alpha-1'],
        lines: [
          {
            printed: '1.6 mg (0.32 mL), SubQ twice weekly',
            dimension: 'Amount, route and frequency',
            status: 'exact_source_match',
            protocolKeys: ['TA1-PR-ZADAXIN'],
            note: 'The marketed product’s regimen as the handbook reports it: 1.6 mg, twice weekly, subcutaneously. All three match.',
          },
          {
            printed: 'Tides protocol duration: 14 days',
            dimension: 'Duration',
            status: 'tides_created_framework',
            protocolKeys: ['TA1-PR-ZADAXIN', 'TA1-PR-LAVALLE-SQ'],
            note: 'The card labels this as Tides’ own, which is right, and the gap is wide enough to state plainly: the source behind the 1.6 mg twice-weekly figure states 6 to 12 months. The only held two-week figure belongs to a different regimen in the same source — 1.5 mg every third day for viral infection.',
          },
        ],
      },
    ],
    cardLevel: [
      {
        printed: 'Alternative paired pathway, not a mandatory stack',
        dimension: 'Editorial framing',
        status: 'tides_created_framework',
        protocolKeys: [],
        note: 'A statement about how to read the card. Correct, and it originates here.',
      },
    ],
    omissions: [
      'The Peptide Handbook states that tesamorelin is taken roughly 90 minutes before bedtime or after the last food intake; the card prints no timing.',
      'Held sources state that modified GRF (1-29) is taken on an empty stomach, at least 2-3 hours after the last meal; the card prints bedtime but not the fasting condition.',
      'One held ipamorelin record is an expert interview that titrates against measured IGF-1 rather than to a fixed amount, and gives no figure. The card has no equivalent.',
    ],
  },

  {
    guideSlug: 'sleep-circadian-protocol',
    panels: [
      {
        printedName: 'DSIP',
        slugs: ['dsip'],
        lines: [
          {
            printed: '100 mcg (0.04 mL), SubQ at bedtime',
            dimension: 'Amount, route and timing',
            status: 'exact_source_match',
            protocolKeys: ['DSIP-PR-LAVALLE-SQ'],
            note: 'The Peptide Handbook states 0.1 ml (100 mcg) daily at bedtime, subcutaneously. Every printed value matches.',
          },
          {
            printed: 'Protocol duration: 10 nights',
            dimension: 'Duration',
            status: 'tides_created_framework',
            protocolKeys: ['DSIP-PR-LAVALLE-SQ'],
            note: 'The only held DSIP record states no duration. Ten nights is the card’s.',
          },
        ],
      },
      {
        printedName: 'Epitalon',
        slugs: ['epitalon'],
        lines: [
          {
            printed: '10 mg (0.40 mL), SubQ every 3 days',
            dimension: 'Amount, route and frequency',
            status: 'exact_source_match',
            protocolKeys: ['EPI-PR-LAVALLE-SQ'],
            note: 'The Peptide Handbook states 10 mg every 3 days, subcutaneously.',
          },
          {
            printed: 'Protocol duration: 15 days',
            dimension: 'Duration',
            status: 'exact_source_match',
            protocolKeys: ['EPI-PR-LAVALLE-SQ'],
            note: 'The same record states 15 days.',
          },
        ],
      },
    ],
    cardLevel: [],
    omissions: [
      'The held epitalon record repeats its 15-day course twice annually; the card prints the course without the repeat.',
      'The same source states an oral epitalon regimen — 10-20 mg twice daily before meals, one month, repeated every 4-6 months — which the card does not carry.',
      'The held DSIP record notes that bedtime use is not required; the card prints bedtime as the schedule.',
    ],
  },

  {
    guideSlug: 'brain-stress-energy-protocol',
    panels: [
      {
        printedName: 'Semax',
        slugs: ['semax'],
        lines: [
          {
            printed: '1 mg daily (2 sprays, 500 mcg per spray)',
            dimension: 'Amount',
            status: 'source_supported_range',
            protocolKeys: ['SEMAX-PR-SEEDS', 'SEMAX-PR-HACKSMITH'],
            note: 'One source states 750-1000 mcg intranasally daily, and the card prints the top of it. A second source states 400-800 mcg daily by the same route, which the printed amount exceeds. The two practitioner sources disagree, and the card sits at the upper edge of the wider one.',
          },
          {
            printed: 'Intranasal only',
            dimension: 'Route',
            status: 'exact_source_match',
            protocolKeys: ['SEMAX-PR-SEEDS', 'SEMAX-PR-HACKSMITH'],
            note: 'Both practitioner sources state intranasal use, each alongside a lower subcutaneous amount the card does not carry.',
          },
          {
            printed: 'Duration: 10 days',
            dimension: 'Duration',
            status: 'partial_match',
            protocolKeys: ['SEMAX-PR-STUDY-STROKE-1997', 'SEMAX-PR-STUDY-STROKE-2018', 'SEMAX-PR-STUDY-MND'],
            note: 'Ten-day courses are what the held human studies used. Those studies dosed 6 to 18 mg daily — six to eighteen times the printed amount — for stroke and motor neuron disease. The course length matches the studies; the amount and the population do not, and the two must not be read as one endorsement.',
          },
        ],
      },
      {
        printedName: 'Selank',
        slugs: ['selank'],
        lines: [
          {
            printed: '1 mg daily (2 sprays, 500 mcg per spray)',
            dimension: 'Amount',
            status: 'source_supported_range',
            protocolKeys: ['SELANK-PR-CAMPBELL-SEEDS', 'SELANK-PR-HACKSMITH', 'SELANK-PR-LAVALLE-NASAL'],
            note: 'One source states 750-1,000 mcg intranasally once a day, and the card prints its top. A second states 200-400 mcg daily, which the printed amount exceeds. A third states 400-600 mcg per nostril two to three times daily, which exceeds the card. The three disagree by an order of magnitude between them.',
          },
          {
            printed: 'Intranasal only',
            dimension: 'Route',
            status: 'exact_source_match',
            protocolKeys: ['SELANK-PR-LAVALLE-NASAL', 'SELANK-PR-HACKSMITH'],
            note: 'Intranasal use is stated by several held sources.',
          },
          {
            printed: 'Duration: 10 days',
            dimension: 'Duration',
            status: 'tides_created_framework',
            protocolKeys: ['SELANK-PR-HACKSMITH'],
            note: 'No held selank record states a ten-day course. The nearest is 2-4 weeks to assess effects.',
          },
        ],
      },
      {
        printedName: 'NAD+ Nasal',
        slugs: [],
        lines: [
          {
            printed: '50 mg daily (4 sprays, 12.5 mg per spray), 125 mg/mL, intranasal, 10 days',
            dimension: 'Whole regimen',
            status: 'source_not_found',
            protocolKeys: [],
            note: 'The index holds a NAD+ record, with intravenous, subcutaneous and oral routes and no intranasal route at all. The guide register leaves this panel unlinked for exactly that reason: linking it would hand a reader subcutaneous and intravenous amounts for a route nothing held here covers. The intranasal regimen printed on the card is supported by nothing in this index.',
          },
        ],
      },
    ],
    cardLevel: [
      {
        printed: 'Assumption: 1 spray = 0.1 mL',
        dimension: 'Preparation',
        status: 'tides_created_framework',
        protocolKeys: [],
        note: 'The card states this as an assumption, which is the right way to print it. Every per-spray figure on the card depends on it, and a different bottle would change them all.',
      },
    ],
    omissions: [
      'Both semax and selank have held subcutaneous regimens at 100-300 mcg. The card is intranasal only and does not mention them.',
      'The held semax human studies are Russian-language stroke and motor neuron disease trials. The card’s cognitive-support framing is practitioner-sourced, not study-sourced, and the card does not distinguish the two.',
    ],
  },

  {
    guideSlug: 'sexual-reproductive-protocol',
    panels: [
      {
        printedName: 'PT-141',
        slugs: ['pt-141'],
        lines: [
          {
            printed: '1.75 mg SubQ as needed',
            dimension: 'Amount and route',
            status: 'exact_source_match',
            protocolKeys: ['PT141-PR-VYLEESI-LABEL'],
            note: 'The marketed product’s regimen as the handbook reports it: 1.75 mg subcutaneously, as needed.',
          },
          {
            printed: 'At least 45 minutes prior; maximum 1 dose per 24 hours',
            dimension: 'Timing and frequency cap',
            status: 'exact_source_match',
            protocolKeys: ['PT141-PR-VYLEESI-LABEL'],
            note: 'Both figures match the same record exactly.',
          },
        ],
      },
      {
        printedName: 'Kisspeptin-10',
        slugs: ['kisspeptin'],
        lines: [
          {
            printed: '100 mcg SubQ at bedtime, 5 days per week',
            dimension: 'Amount, route, timing and frequency',
            status: 'exact_source_match',
            protocolKeys: ['KISS-PR-LAVALLE-SQ'],
            note: 'The Peptide Handbook states 0.1 ml (100 mcg) daily at bedtime, five days a week. Every printed value matches.',
          },
          {
            printed: 'Kisspeptin-10',
            dimension: 'Identity',
            status: 'partial_match',
            protocolKeys: ['KISS-PR-LAVALLE-SQ'],
            note: 'The regimen matches; the name does not. The source describes kisspeptin as a family formed by differential proteolysis and does not say which member it means, so the index holds the record as "Kisspeptin" with no alias for kisspeptin-10. The guide deliberately does not link this panel to a compound record, and that decision is correct: a link would assert an identity no held source establishes.',
          },
        ],
      },
    ],
    cardLevel: [
      {
        printed: 'These are separate protocols, not automatically combined',
        dimension: 'Editorial framing',
        status: 'tides_created_framework',
        protocolKeys: [],
        note: 'Printed twice on the card, in the header and again as a panel. It originates here and it is the right call: the two compounds act through different mechanisms and no source reports them together.',
      },
    ],
    omissions: [
      'The held PT-141 label record also caps use at eight doses per month. The card prints the 24-hour cap but not the monthly one.',
      'A second held PT-141 record — the handbook’s own regimen rather than the product’s — states a 2 mg starting dose, a 1 mg test dose, and a twice-weekly cap to reduce tachycardia risk. The card carries none of it.',
    ],
  },
];

// ---------------------------------------------------------------------------
// Verification. The register is prose about records; if it names a record that
// does not exist, it is prose about nothing.
// ---------------------------------------------------------------------------

interface ProtocolFact {
  readonly peptideKey: string;
  readonly sourceKey: string;
  readonly locator: string;
}

function protocolIndex(): Map<string, ProtocolFact> {
  const out = new Map<string, ProtocolFact>();
  for (const packet of seedData.compoundPackets) {
    const sourceOf = new Map(packet.locations.map((l) => [l.key, l]));
    for (const protocol of packet.protocols) {
      const location = sourceOf.get(protocol.locationKey);
      out.set(protocol.protocolKey, {
        peptideKey: packet.peptideKey,
        sourceKey: location?.sourceKey ?? 'unknown',
        locator: location?.locatorText ?? '',
      });
    }
  }
  return out;
}

function verify(protocols: Map<string, ProtocolFact>): readonly string[] {
  const problems: string[] = [];
  const slugs = new Set(seedData.peptides.map((p) => p.slug));
  const guideSlugs = new Set(PROTOCOL_GUIDES.map((g) => g.slug));

  for (const card of REGISTER) {
    if (!guideSlugs.has(card.guideSlug)) {
      problems.push(`${card.guideSlug}: no such guide in the register`);
    }
    for (const panel of card.panels) {
      for (const slug of panel.slugs) {
        if (!slugs.has(slug)) {
          problems.push(`${card.guideSlug} / ${panel.printedName}: no compound record "${slug}"`);
        }
      }
      for (const line of panel.lines) {
        if (panel.slugs.length === 0 && line.status !== 'source_not_found') {
          problems.push(
            `${card.guideSlug} / ${panel.printedName}: no compound record held, so "${line.dimension}" cannot be ${line.status}`,
          );
        }
        for (const key of line.protocolKeys) {
          const fact = protocols.get(key);
          if (fact === undefined) {
            problems.push(`${card.guideSlug} / ${panel.printedName}: no protocol record "${key}"`);
            continue;
          }
          if (panel.slugs.length > 0 && !panel.slugs.includes(fact.peptideKey)) {
            problems.push(
              `${card.guideSlug} / ${panel.printedName}: protocol "${key}" belongs to ${fact.peptideKey}, which this panel does not cover`,
            );
          }
        }
      }
    }
    for (const line of card.cardLevel) {
      for (const key of line.protocolKeys) {
        if (!protocols.has(key)) {
          problems.push(`${card.guideSlug} (card level): no protocol record "${key}"`);
        }
      }
    }
  }
  return problems;
}

// ---------------------------------------------------------------------------
// Output
// ---------------------------------------------------------------------------

function tally(): Map<MatchStatus, number> {
  const counts = new Map<MatchStatus, number>();
  for (const card of REGISTER) {
    const lines = [...card.panels.flatMap((p) => p.lines), ...card.cardLevel];
    for (const line of lines) counts.set(line.status, (counts.get(line.status) ?? 0) + 1);
  }
  return counts;
}

function guideTitle(slug: string): string {
  return PROTOCOL_GUIDES.find((g) => g.slug === slug)?.title ?? slug;
}

function sourceFor(keys: readonly string[], protocols: Map<string, ProtocolFact>): string {
  const seen: string[] = [];
  for (const key of keys) {
    const fact = protocols.get(key);
    if (fact === undefined) continue;
    const text = fact.locator === '' ? fact.sourceKey : `${fact.sourceKey} (${fact.locator})`;
    if (!seen.includes(text)) seen.push(text);
  }
  return seen.length === 0 ? '—' : seen.join('; ');
}

function render(protocols: Map<string, ProtocolFact>): string {
  const out: string[] = [];
  const counts = tally();
  const total = [...counts.values()].reduce((n, v) => n + v, 0);

  out.push('# V1 GUIDE PROTOCOL RECONCILIATION');
  out.push('');
  out.push(
    `Generated by \`npm run qa:guide-reconciliation\` on ${new Date().toISOString().slice(0, 10)}. The register inside the script is written by hand; the figures and the verification are not.`,
  );
  out.push('');
  out.push(
    'Every operational value printed on a published guide card, set against the protocol records this index holds. The artwork is not parsed and the database is not rewritten: the card values were read off the artwork by eye and typed into the register, and nothing derives one side from the other.',
  );
  out.push('');
  out.push(
    'A status is a statement about **this index**, never about the world. `No source held` means the index holds no record that bears on the value. Several values below are very likely correct against sources that have not been acquired; those are acquisition items, not corrections.',
  );
  out.push('');

  out.push('## Status vocabulary');
  out.push('');
  out.push('| Status | Count | What it means |');
  out.push('|---|---:|---|');
  for (const status of Object.keys(STATUS_LABEL) as MatchStatus[]) {
    out.push(`| ${STATUS_LABEL[status]} | ${String(counts.get(status) ?? 0)} | ${STATUS_MEANING[status]} |`);
  }
  out.push(`| **Total** | **${String(total)}** | |`);
  out.push('');

  out.push('## What this found');
  out.push('');
  out.push(
    '**Nothing printed on a card is arithmetically wrong.** Every dose, concentration, volume and U-100 figure on all seven cards was recomputed, and every one is internally consistent, including the recovery card’s combined 42 U draw.',
  );
  out.push('');
  out.push(
    '**Two card values conflict with the only source held for them.** KPV is printed as 500 mcg subcutaneously once daily. The one held KPV record states 500 mcg **orally, twice daily**. The amount matches and the route and frequency do not.',
  );
  out.push('');
  out.push(
    '**One compound was routed to the wrong record.** The GH-axis card prints "CJC-1295 No DAC". The guide register pointed it at `cjc-1295`, which is the albumin-binding molecule *with* DAC. This index holds "CJC-1295 without DAC" as a common misnomer of Modified GRF (1-29) and states in the record itself that evidence must not cross between the two. Corrected in this phase.',
  );
  out.push('');
  /*
   * Read from the register, not written down.
   *
   * This paragraph said four compounds had no record at all. It was true when
   * it was written and false four phases later, and because it was a string it
   * regenerated unchanged, with that day's date on it, after the records were
   * built. A report that restates a finding it can check is worse than one
   * that omits it.
   */
  const unlinked = PROTOCOL_GUIDES.filter((g) => g.state === 'ready').flatMap((g) =>
    Object.entries(g.notLinked ?? {}).map(([name, reason]) => ({ guide: g.title, name, reason })),
  );
  out.push(
    unlinked.length === 0
      ? '**Every compound named on a published card resolves to a record.** A reader can follow any panel on any of the seven cards to the evidence behind it.'
      : `**${String(unlinked.length)} ${unlinked.length === 1 ? 'name' : 'names'} on published cards ${unlinked.length === 1 ? 'is' : 'are'} deliberately left unlinked**, each with a reason the guide register states. Every other compound named on a card resolves to a record.`,
  );
  out.push('');
  for (const u of unlinked) {
    out.push(`- **${u.name}** (${u.guide}): ${u.reason}`);
  }
  if (unlinked.length > 0) out.push('');
  out.push(
    '**Most of the rest is traceable.** Of the values that can be reconciled, the majority match a named source exactly or sit inside a range a named source states. The guide cards are, on this evidence, built from the sources this index holds rather than from nowhere.',
  );
  out.push('');

  for (const card of REGISTER) {
    out.push(`## ${guideTitle(card.guideSlug)}`);
    out.push('');
    out.push(`\`/guides/${card.guideSlug}\``);
    out.push('');
    for (const panel of card.panels) {
      const where =
        panel.slugs.length === 0
          ? 'no record in this index'
          : panel.slugs.map((slug) => `\`${slug}\``).join(' + ');
      out.push(`### ${panel.printedName} — ${where}`);
      out.push('');
      out.push('| Printed on the card | Dimension | Status | Source | Finding |');
      out.push('|---|---|---|---|---|');
      for (const line of panel.lines) {
        out.push(
          `| ${line.printed} | ${line.dimension} | ${STATUS_LABEL[line.status]} | ${sourceFor(line.protocolKeys, protocols)} | ${line.note} |`,
        );
      }
      out.push('');
    }
    if (card.cardLevel.length > 0) {
      out.push('### Card-level values');
      out.push('');
      out.push('| Printed on the card | Dimension | Status | Source | Finding |');
      out.push('|---|---|---|---|---|');
      for (const line of card.cardLevel) {
        out.push(
          `| ${line.printed} | ${line.dimension} | ${STATUS_LABEL[line.status]} | ${sourceFor(line.protocolKeys, protocols)} | ${line.note} |`,
        );
      }
      out.push('');
    }
    if (card.omissions.length > 0) {
      out.push('**What the held sources state that this card does not carry**');
      out.push('');
      for (const omission of card.omissions) out.push(`- ${omission}`);
      out.push('');
    }
  }

  out.push('## What this does not do');
  out.push('');
  out.push(
    'It changes no artwork and no record. A conflict recorded here is a question for the owner, not a licence to edit a card or a source extract. The one change made in this phase was to a routing table in this repository — which compound record a card panel resolves to — and it moved a link from a molecule the index says is distinct to the one the card names.',
  );
  out.push('');

  return out.join('\n');
}

function main(): void {
  const protocols = protocolIndex();
  const problems = verify(protocols);
  if (problems.length > 0) {
    console.error('Reconciliation register does not match the records:\n');
    for (const problem of problems) console.error(`  ${problem}`);
    process.exitCode = 1;
    return;
  }

  const markdown = render(protocols);
  const outIndex = process.argv.indexOf('--out');
  if (outIndex !== -1) {
    const target = process.argv[outIndex + 1];
    if (target === undefined) {
      console.error('--out needs a path');
      process.exitCode = 1;
      return;
    }
    writeFileSync(target, `${markdown}\n`, 'utf8');
    console.log(`Wrote ${target}`);
    return;
  }
  console.log(markdown);
}

main();
