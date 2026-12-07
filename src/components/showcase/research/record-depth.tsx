import Link from 'next/link';
import type {
  CompoundForm,
  CompoundIdentityClaim,
  Disagreement,
  PeptidePage,
  PkObservation,
  ReplicationAssessment,
} from '@/server/public/queries';
import type { ClinicalTrialRecord } from '@/server/public/trials';

/**
 * The parts of a compound record the showcase page was not yet showing.
 *
 * The research surface already rendered all of this. The showcase profile
 * rendered claims, protocols, gaps, routes and regulatory status, and stopped
 * — which meant the public page was missing precisely the material that makes
 * this index different from a list of peptides: the registered trials behind a
 * record, the places its sources disagree, what has actually been measured in
 * people, how far a finding has been repeated, and what is in the vial the
 * name on the page refers to.
 *
 * Nothing here computes anything new. Each section reads a relation
 * `getPeptidePage` already returns and renders it in the showcase's own
 * language, with the same suppressions the query applies: in simple mode the
 * dose-bearing fields arrive as null and the sections render without them
 * rather than blanking a space where a number used to be.
 */

const LANE_TONE: Readonly<Record<string, string>> = {
  human: 'var(--sx-cyan-soft)',
  preclinical: 'var(--sx-soft)',
  reference_opinion: 'var(--sx-soft)',
};

function Panel({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-[var(--sx-line)] bg-[var(--sx-panel)] p-6 sm:p-7">
      {children}
    </div>
  );
}

function Label({ children }: { children: React.ReactNode }) {
  return (
    <span className="sx-mono block text-[0.625rem] tracking-[0.13em] text-[var(--sx-faint)] uppercase">
      {children}
    </span>
  );
}

function Field({ label, value }: { label: string; value: string | null }) {
  if (value === null || value.trim().length === 0) return null;
  return (
    <div>
      <Label>{label}</Label>
      <p className="mt-1.5 text-sm leading-relaxed text-[var(--sx-text)]">{value}</p>
    </div>
  );
}

function SourceLink({ sourceKey, title }: { sourceKey: string; title: string }) {
  return (
    <Link
      href={`/research/sources/${sourceKey}`}
      className="text-[var(--sx-soft)] underline decoration-[var(--sx-line-strong)] underline-offset-4 transition-colors hover:text-[var(--sx-cyan-soft)]"
    >
      {title}
    </Link>
  );
}

function SectionHead({
  kicker,
  id,
  title,
  lede,
}: {
  kicker: string;
  id: string;
  title: React.ReactNode;
  lede: string;
}) {
  return (
    <>
      <p className="sx-kicker">{kicker}</p>
      <h2 id={id} className="sx-h2 mt-5">
        {title}
      </h2>
      <p className="sx-lede mt-6 max-w-[58ch]">{lede}</p>
    </>
  );
}

// ---------------------------------------------------------------------------
// Replication
// ---------------------------------------------------------------------------

const REPLICATION_LABEL: Readonly<Record<string, string>> = {
  independently_replicated: 'Independently replicated',
  replicated_same_group: 'Repeated by the same group',
  single_study: 'One study only',
  conflicting_replication: 'Replications conflict',
  failed_replication: 'Failed to replicate',
  not_assessed: 'Not assessed',
};

/**
 * How far each finding has been repeated.
 *
 * A state rather than a count, because forty papers from one laboratory is a
 * weaker position than two from two, and a page that printed only the number
 * would say the opposite.
 */
export function Replication({ assessments }: { assessments: readonly ReplicationAssessment[] }) {
  if (assessments.length === 0) return null;
  return (
    <section className="sx-section" aria-labelledby="replication-title">
      <div className="sx-wrap">
        <SectionHead
          kicker="Repeatability"
          id="replication-title"
          title={
            <>
              Whether anyone else <span className="sx-glow-text">found the same thing.</span>
            </>
          }
          lede="A result that has been reproduced by a second group in a second place is a different kind of fact from a result that exists once. Each finding below carries the state it has reached and the basis for saying so."
        />
        <div className="mt-10 grid gap-5 lg:grid-cols-2">
          {assessments.map((a) => (
            <Panel key={a.id}>
              <Label>{REPLICATION_LABEL[a.state] ?? a.state}</Label>
              <p className="mt-3 text-base leading-snug text-[var(--sx-text)]">{a.finding}</p>
              <p className="mt-3 text-sm leading-relaxed text-[var(--sx-soft)]">{a.basis}</p>
              <dl className="mt-5 flex flex-wrap gap-x-7 gap-y-3">
                {a.studyCount === null ? null : (
                  <div>
                    <Label>Studies</Label>
                    <dd className="mt-1 text-sm text-[var(--sx-text)]">{a.studyCount}</dd>
                  </div>
                )}
                {a.groupCount === null ? null : (
                  <div>
                    <Label>Groups</Label>
                    <dd className="mt-1 text-sm text-[var(--sx-text)]">{a.groupCount}</dd>
                  </div>
                )}
                {a.countryCount === null ? null : (
                  <div>
                    <Label>Countries</Label>
                    <dd className="mt-1 text-sm text-[var(--sx-text)]">{a.countryCount}</dd>
                  </div>
                )}
                <div>
                  <Label>In people</Label>
                  <dd className="mt-1 text-sm text-[var(--sx-text)]">
                    {a.humanConfirmed ? 'Confirmed' : 'Not confirmed'}
                  </dd>
                </div>
              </dl>
              {a.models === null ? null : (
                <p className="mt-5 text-sm leading-relaxed text-[var(--sx-faint)]">{a.models}</p>
              )}
              {a.limitations === null ? null : (
                <p className="mt-3 text-sm leading-relaxed text-[var(--sx-soft)]">
                  {a.limitations}
                </p>
              )}
            </Panel>
          ))}
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Registered trials
// ---------------------------------------------------------------------------

function trialDates(trial: ClinicalTrialRecord): string {
  const parts: string[] = [];
  if (trial.startDate !== null) parts.push(`started ${trial.startDate}`);
  if (trial.completionDate !== null) parts.push(`completion ${trial.completionDate}`);
  if (trial.resultsPostedDate !== null) parts.push(`results posted ${trial.resultsPostedDate}`);
  return parts.join(' · ');
}

/**
 * The registered trials behind the record.
 *
 * Registration is its own fact, separate from publication: a trial can be
 * registered and never report, and the gap between the two is one of the more
 * useful things a reader can see. Each card therefore states the registry
 * status and the date the registry was last checked, not only the design.
 */
export function RegisteredTrials({
  trials,
  compound,
}: {
  trials: readonly ClinicalTrialRecord[];
  compound: string;
}) {
  if (trials.length === 0) return null;
  const withResults = trials.filter((t) => t.resultsPostedDate !== null).length;
  return (
    <section className="sx-section" aria-labelledby="trials-title">
      <div className="sx-wrap">
        <SectionHead
          kicker="Registered trials"
          id="trials-title"
          title={
            <>
              The trials on the <span className="sx-glow-text">public register.</span>
            </>
          }
          lede={`${String(trials.length)} ${trials.length === 1 ? 'trial is' : 'trials are'} registered for ${compound}, and ${withResults === 0 ? 'none has' : `${String(withResults)} ${withResults === 1 ? 'has' : 'have'}`} posted results. A registration is a commitment to run a study, not evidence that it reported one.`}
        />
        <div className="mt-10 space-y-5">
          {trials.map((t) => (
            <Panel key={t.trialKey}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
                <Label>
                  {t.registryName} {t.registryId}
                  {t.acronym === null ? '' : ` · ${t.acronym}`}
                </Label>
                <Label>
                  {t.phase} · {t.registryStatus}
                </Label>
              </div>
              <p className="mt-3.5 text-base leading-snug text-[var(--sx-text)]">
                {t.officialTitle}
              </p>
              <div className="mt-6 grid gap-5 sm:grid-cols-2">
                <Field label="Design" value={t.design} />
                <Field label="Population" value={t.population} />
                <Field label="Comparator" value={t.comparator} />
                <Field label="Enrolment" value={t.enrolmentText} />
                <Field label="Duration" value={t.durationText} />
                <Field label="Primary outcome" value={t.primaryOutcome} />
                {/* Null in simple mode, withheld by the query rather than here. */}
                <Field label="Dose arms" value={t.doseArmsText} />
                <Field label="Sponsor" value={t.sponsor} />
                <Field label="Countries" value={t.countries} />
              </div>
              <p className="mt-6 text-sm leading-relaxed text-[var(--sx-faint)]">
                {trialDates(t)}
                {trialDates(t) === '' ? '' : ' · '}
                registry checked {t.registryCheckedAt}
              </p>
              {t.notes === null ? null : (
                <p className="mt-3 text-sm leading-relaxed text-[var(--sx-soft)]">{t.notes}</p>
              )}
            </Panel>
          ))}
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Disagreement
// ---------------------------------------------------------------------------

const RESOLUTION_LABEL: Readonly<Record<string, string>> = {
  unresolved: 'Unresolved',
  resolved_by_evidence: 'Settled by evidence',
  resolved_by_definition: 'Settled by definition',
  explained_by_conditions: 'Explained by the conditions',
  explained_by_form: 'Explained by the chemical form',
  not_a_disagreement: 'Not a real disagreement',
};

/**
 * Where the sources differ, and whether that difference has been settled.
 *
 * The section exists so the page can say "these two values differ because they
 * were measured under different conditions" instead of printing two numbers
 * and leaving the reader to decide which one is a mistake.
 */
export function Disagreements({ disagreements }: { disagreements: readonly Disagreement[] }) {
  if (disagreements.length === 0) return null;
  const open = disagreements.filter((d) => d.resolution === 'unresolved').length;
  return (
    <section className="sx-section" aria-labelledby="disagreement-title">
      <div className="sx-wrap">
        <SectionHead
          kicker="Disagreement"
          id="disagreement-title"
          title={
            <>
              Where the sources <span className="sx-glow-text">do not agree.</span>
            </>
          }
          lede={`${String(disagreements.length)} recorded ${disagreements.length === 1 ? 'disagreement' : 'disagreements'}, ${open === 0 ? 'all of them accounted for' : `${String(open)} still open`}. A difference between two sources is a fact about the evidence, and it is kept rather than averaged away.`}
        />
        <div className="mt-10 space-y-6">
          {disagreements.map((d) => (
            <Panel key={d.id}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
                <Label>{d.candidateExplanation}</Label>
                <Label>{RESOLUTION_LABEL[d.resolution] ?? d.resolution}</Label>
              </div>
              <p className="mt-3.5 text-base leading-snug text-[var(--sx-text)]">{d.topic}</p>
              {d.plainLanguageText === null ? null : (
                <p className="mt-3 text-sm leading-relaxed text-[var(--sx-soft)]">
                  {d.plainLanguageText}
                </p>
              )}
              {/*
               * Simple reading again, and the same rule: say what is withheld
               * rather than show a list with the content missing from it. A
               * disagreement about an amount states amounts in its positions,
               * so in simple mode every position arrives without its text and
               * the list would read as a column of source names.
               */}
              {d.positions.length > 0 && d.positions.every((p) => p.positionText === null) ? (
                <p className="mt-5 text-sm leading-relaxed text-[var(--sx-soft)]">
                  {d.positions.length === 1
                    ? 'One source takes a position here.'
                    : `${String(d.positions.length)} sources take different positions here.`}{' '}
                  What each one states is an amount, so it is shown at practitioner depth rather
                  than on this page. The disagreement itself is recorded either way.
                </p>
              ) : null}
              {d.positions.length === 0 || d.positions.every((p) => p.positionText === null) ? null : (
                <ul className="mt-6 space-y-4 border-t border-[var(--sx-line)] pt-5">
                  {d.positions.map((p) => (
                    <li key={p.id}>
                      <span
                        className="sx-mono block text-[0.625rem] tracking-[0.13em] uppercase"
                        style={{ color: LANE_TONE[p.evidenceClass] ?? 'var(--sx-faint)' }}
                      >
                        {p.evidenceTypeLabel}
                      </span>
                      {/* Null in simple mode: a disagreement about a dose states
                          doses in its positions, so the text is suppressed the
                          same way protocol dosing is. The reader still learns
                          that the sources differ and what kind each is. */}
                      {p.positionText === null ? null : (
                        <p className="mt-1.5 text-sm leading-relaxed text-[var(--sx-text)]">
                          {p.positionText}
                        </p>
                      )}
                      <p className="mt-1.5 text-sm text-[var(--sx-faint)]">
                        <SourceLink
                          sourceKey={p.citation.sourceKey}
                          title={p.citation.sourceTitle}
                        />
                      </p>
                    </li>
                  ))}
                </ul>
              )}
              {d.resolutionBasis === null ? null : (
                <p className="mt-5 text-sm leading-relaxed text-[var(--sx-soft)]">
                  {d.resolutionBasis}
                </p>
              )}
              {d.resolutionRequirement === null ? null : (
                <p className="mt-3 text-sm leading-relaxed text-[var(--sx-faint)]">
                  What would settle it: {d.resolutionRequirement}
                </p>
              )}
            </Panel>
          ))}
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Pharmacokinetics
// ---------------------------------------------------------------------------

/**
 * What has been measured in a body, and under what conditions.
 *
 * The conditions are the content. A reader who learns that one figure came
 * from a single injection and another from fourteen days of them has learned
 * the thing that matters, and can learn it without learning a dose.
 */
export function Measured({ observations }: { observations: readonly PkObservation[] }) {
  if (observations.length === 0) return null;
  const human = observations.filter((o) => o.evidenceClass === 'human').length;
  return (
    <section className="sx-section" aria-labelledby="measured-title">
      <div className="sx-wrap">
        <SectionHead
          kicker="Measurement"
          id="measured-title"
          title={
            <>
              What has actually been <span className="sx-glow-text">measured.</span>
            </>
          }
          lede={`${String(observations.length)} recorded ${observations.length === 1 ? 'observation' : 'observations'}, ${human === 0 ? 'none of them in people' : `${String(human)} of them in people`}. Every figure is shown with the conditions that produced it, because a number without them is not a measurement.`}
        />
        <div className="mt-10 overflow-x-auto">
          <table className="w-full min-w-[46rem] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--sx-line-strong)]">
                {['Parameter', 'Value', 'Conditions', 'Population', 'Source'].map((h) => (
                  <th
                    key={h}
                    scope="col"
                    className="sx-mono pb-3 text-[0.625rem] font-normal tracking-[0.13em] text-[var(--sx-faint)] uppercase"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {observations.map((o) => (
                <tr key={o.id} className="border-b border-[var(--sx-line)] align-top">
                  <td className="py-4 pr-5 text-[var(--sx-text)]">{o.parameter}</td>
                  <td className="py-4 pr-5 text-[var(--sx-text)]">{o.valueText}</td>
                  <td className="py-4 pr-5 leading-relaxed text-[var(--sx-soft)]">
                    {o.administration}
                    {o.routeName === null ? '' : ` · ${o.routeName}`}
                    {/* Null in simple mode. */}
                    {o.doseContext === null ? '' : ` · ${o.doseContext}`}
                  </td>
                  <td className="py-4 pr-5 leading-relaxed text-[var(--sx-soft)]">
                    {o.population}
                    {o.studyCondition === null ? '' : ` · ${o.studyCondition}`}
                  </td>
                  <td className="py-4 leading-relaxed text-[var(--sx-faint)]">
                    {o.citation === null ? (
                      o.evidenceTypeLabel
                    ) : (
                      <SourceLink
                        sourceKey={o.citation.sourceKey}
                        title={o.citation.sourceTitle}
                      />
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Identity
// ---------------------------------------------------------------------------

const VERIFICATION_LABEL: Readonly<Record<string, string>> = {
  verified: 'Verified against a source',
  asserted: 'Asserted, not verified',
  contradicted: 'Contradicted by a source',
  unknown: 'Not established',
};

/**
 * What the name on this page refers to.
 *
 * In this field a name is not an identifier. The same word is sold as more
 * than one molecule, the same molecule is sold under more than one word, and a
 * molecular weight means a different quantity depending on whether it is
 * expressed as free base or as a salt. A page that prints a name and no
 * identity leaves a reader unable to tell whether two sources are even talking
 * about the same substance.
 */
export function Identity({
  identities,
  forms,
  aliases,
  sequence,
  molecularDescription,
}: {
  identities: readonly CompoundIdentityClaim[];
  forms: readonly CompoundForm[];
  aliases: readonly PeptidePage['aliases'][number][];
  sequence: string | null;
  molecularDescription: string | null;
}) {
  const distinct = aliases.filter((a) => a.aliasType === 'related_but_distinct');
  const misnomers = aliases.filter((a) => a.aliasType === 'common_misnomer');
  const plain = aliases.filter(
    (a) => a.aliasType !== 'related_but_distinct' && a.aliasType !== 'common_misnomer',
  );
  if (
    identities.length === 0 &&
    forms.length === 0 &&
    aliases.length === 0 &&
    sequence === null &&
    molecularDescription === null
  ) {
    return null;
  }
  return (
    <section className="sx-section" aria-labelledby="identity-title">
      <div className="sx-wrap">
        <SectionHead
          kicker="Identity"
          id="identity-title"
          title={
            <>
              What this name <span className="sx-glow-text">refers to.</span>
            </>
          }
          lede="The same word is sold as more than one molecule in this field, and the same molecule under more than one word. This section says which substance the record is about, and which names are not it."
        />

        {sequence === null && molecularDescription === null ? null : (
          <div className="mt-10 grid gap-6 lg:grid-cols-2">
            {sequence === null ? null : (
              <Panel>
                <Label>Sequence</Label>
                <p className="sx-mono mt-3 text-sm leading-relaxed break-all text-[var(--sx-text)]">
                  {sequence}
                </p>
              </Panel>
            )}
            {molecularDescription === null ? null : (
              <Panel>
                <Label>Molecule</Label>
                <p className="mt-3 text-sm leading-relaxed text-[var(--sx-text)]">
                  {molecularDescription}
                </p>
              </Panel>
            )}
          </div>
        )}

        {forms.length === 0 ? null : (
          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            {forms.map((f) => (
              <Panel key={f.id}>
                <Label>Chemical form</Label>
                <p className="mt-3 text-base leading-snug text-[var(--sx-text)]">
                  {f.chemicalForm}
                </p>
                <div className="mt-5 grid gap-5 sm:grid-cols-2">
                  <Field label="Formula" value={f.molecularFormula} />
                  <Field label="Molecular weight" value={f.molecularWeight} />
                  {/* The basis is not decoration: the same molecule weighs a
                      different amount as a free base and as a salt, and a
                      weight without its basis cannot be compared. */}
                  <Field label="Weight basis" value={f.weightBasis} />
                </div>
                <p className="mt-5 text-sm leading-relaxed text-[var(--sx-faint)]">
                  {f.formStatedBySource
                    ? 'The form is stated by the source.'
                    : 'The source does not state the form. It is inferred, and the inference is recorded as one.'}
                </p>
                {f.notes === null ? null : (
                  <p className="mt-3 text-sm leading-relaxed text-[var(--sx-soft)]">{f.notes}</p>
                )}
              </Panel>
            ))}
          </div>
        )}

        {identities.length === 0 ? null : (
          <div className="mt-6 space-y-5">
            {identities.map((i) => (
              <Panel key={i.id}>
                <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
                  <Label>{i.nameUsed}</Label>
                  <Label>{VERIFICATION_LABEL[i.verification] ?? i.verification}</Label>
                </div>
                <div className="mt-5 grid gap-5 sm:grid-cols-2">
                  <Field label="Used for" value={i.usageContext} />
                  <Field label="Chemical form" value={i.chemicalForm} />
                  <Field
                    label="Residues"
                    value={i.residueCount === null ? null : String(i.residueCount)}
                  />
                  <Field label="Molecular weight" value={i.molecularWeight} />
                </div>
                {i.sequence === null ? null : (
                  <p className="sx-mono mt-5 text-xs leading-relaxed break-all text-[var(--sx-faint)]">
                    {i.sequence}
                  </p>
                )}
                {i.notes === null ? null : (
                  <p className="mt-4 text-sm leading-relaxed text-[var(--sx-soft)]">{i.notes}</p>
                )}
                {i.citation === null ? null : (
                  <p className="mt-4 text-sm text-[var(--sx-faint)]">
                    <SourceLink
                      sourceKey={i.citation.sourceKey}
                      title={i.citation.sourceTitle}
                    />
                  </p>
                )}
              </Panel>
            ))}
          </div>
        )}

        {aliases.length === 0 ? null : (
          <div className="mt-10 grid gap-8 lg:grid-cols-3">
            {plain.length === 0 ? null : (
              <div>
                <Label>Also called</Label>
                <ul className="mt-4 space-y-2 text-sm leading-relaxed text-[var(--sx-soft)]">
                  {plain.map((a) => (
                    <li key={a.alias}>{a.alias}</li>
                  ))}
                </ul>
              </div>
            )}
            {misnomers.length === 0 ? null : (
              <div>
                <Label>Called this, wrongly</Label>
                <ul className="mt-4 space-y-2 text-sm leading-relaxed text-[var(--sx-soft)]">
                  {misnomers.map((a) => (
                    <li key={a.alias}>{a.alias}</li>
                  ))}
                </ul>
              </div>
            )}
            {distinct.length === 0 ? null : (
              <div>
                <Label>A different substance</Label>
                <ul className="mt-4 space-y-2 text-sm leading-relaxed text-[var(--sx-soft)]">
                  {distinct.map((a) => (
                    <li key={a.alias}>{a.alias}</li>
                  ))}
                </ul>
                <p className="mt-4 text-sm leading-relaxed text-[var(--sx-faint)]">
                  Held as its own record. Evidence does not cross between them.
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
