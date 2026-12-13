# V1 EXECUTION STATE

The canonical implementation ledger for The Tides Index V1 build. If a session
ends, the next agent continues from this file plus `docs/TIDES_UNIFICATION_AUDIT.md`.

Update this file after every meaningful phase. Newest status at the top of each
section; do not rewrite history, append to it.

---

## 1 · CURRENT POSITION

| | |
|---|---|
| Last updated | 10 December 2026 |
| Development trunk | `main`, now pushed to `origin/main` |
| Trunk commit at last update | `66796bb`, with phase 22 on top |
| Public release branch | `public-holding-experience` (deploys thetidesindex.com) |
| Research release branch | `phase-a-foundation` (deploys the Railway research service) |
| Archive tag | `archive/phase-a-foundation-2026-09-29` at `23c1f19` |
| Phases done | 0 to 24, except the deployment half of 23 |
| Phase in progress | Phase 25 — production release |
| Next exact action | Ian's: the release itself. Production secrets, `db:publish-library` against the production database, and the decision on the research service. Nothing further can be built for it here |

### Branching rule for this build

**All V1 work lands on `main`. Nothing is pushed to `public-holding-experience`
until a release.**

Railway deploys the live public site from `public-holding-experience`. A push to
that branch is a production deploy of thetidesindex.com. The branch is therefore
treated as a release branch for the duration of this build, and `main` is the
trunk. A release is a fast-forward of `public-holding-experience` to a `main`
commit that has passed the Phase 25 checklist.

`phase-a-foundation` is kept alive because the research service deploys from it.
It is also tagged, so it survives any later branch cleanup.

Verified before consolidation, 7 December 2026:

```
public-holding-experience..phase-a-foundation   0 commits   (strict superset confirmed)
public-holding-experience..main                 0 commits
phase-a-foundation..public-holding-experience  12 commits
```

---

## 2 · DEPLOYMENTS

| | Public production | Research / editorial |
|---|---|---|
| Railway service | `tides-public` | `theTidesIndex.com` (service name, not the domain) |
| Branch | `public-holding-experience` | `phase-a-foundation` |
| Domain | https://thetidesindex.com (live, verified 7 Dec 2026) | Railway preview domain (URL not recorded in the repository) |
| `TIDES_SURFACE` | `public` | unset |
| Database | shared Railway Postgres | same |
| Indexing | `noindex, nofollow`; robots disallows all | same |
| Healthcheck | `/`, which reads four counts with a 2.5 s deadline and fails closed | same |

Verified live on 7 December 2026: the home page serves with a live telemetry
band reading 28 compounds, 220 research sources, 924 evidence records, 113
reported protocols. `/compounds/bpc-157` serves the research profile.
`/guides/recovery-protocol` serves artwork plus live per-compound counts.

**Not verified from here:** research-service URL and liveness, Cloudflare proxy
mode, database role permissions for the public service, backup schedule. Logged
as open questions in the audit, section 13.

---

## 3 · LOCAL ENVIRONMENT

| | |
|---|---|
| Node | v24.19.0 |
| npm | 11.9.0 |
| Next.js | 16.3.4 |
| Local database | PGlite under `.pglite/`, started by `npm run tides` |
| `.env.local` keys present | `NEXT_PUBLIC_SITE_URL`, `DATABASE_URL` (localhost), `DATABASE_POOL_MAX`, `TIDES_PREVIEW_UNPUBLISHED` |
| Supabase keys locally | absent, so admin surfaces will not render locally |

---

## 4 · PHASE CHECKLIST

| Phase | Name | State |
|---|---|---|
| 0 | Preflight and safety | **done** |
| 1 | Document and stabilise the current product | **done** |
| 2 | Fix public-site defects | **done** |
| 3 | Guide card scientific reconciliation | **done** |
| 4 | Complete the canonical compound page | **done** |
| 5 | Simple versus practitioner depth | **done** |
| 6 | Full protocol comparison | **done** |
| 7 | Practitioner quick reference | **done** |
| 8 | Content completeness across the index | **done** |
| 9 | LaValle / Campbell / Tremblay coverage | **done** |
| 10 | Combinations and stacks | **done** |
| 11 | Quality | **done** |
| 12 | Sources | **done** |
| 13 | Search and discovery | **done** |
| 14 | Protocol explorer | **done** |
| 15 | Learning / simple entry point | **done** |
| 16 | Navigation | **done** |
| 17 | Home page, building to built | **done** |
| 18 | Research pulse | **done** |
| 19 | Mobile, performance, accessibility | **done** |
| 20 | QA and scientific integrity | **done** |
| 21 | Full content QA | **done** |
| 22 | Public exposure | **done**: 31 of 32 records served, 1 held with its reason |
| 23 | Old experience retirement | **done**, except the deployment itself |
| 24 | SEO and indexability preparation | **done** |
| 25 | Production release | not started |

---

## 5 · COMPLETED WORK

### Phase 0 — preflight (7 December 2026)

- Branch topology verified; strict-superset finding from the audit still holds.
- `archive/phase-a-foundation-2026-09-29` tag created at `23c1f19`.
- `main` fast-forwarded to `098cd81`; trunk switched to `main`.
- 39 stray `.log` files removed from the repository root. None was tracked;
  `*.log` was already in `.gitignore`.
- Untracked assets identified: `Documents and Presentations/English Cards/`
  (6 PNG masters, 14 MB) and `Spanish Cards/` (7 PNG masters, 17 MB). The
  English set corresponds to the seven published guides whose WebP derivatives
  are in `public/guides/`. The Spanish set has no product home.
- Baseline suite started: lint, typecheck, unit.
- Live site captured at 1440 and 375; home, guide and compound profile all serve.

### Phase 1 — document and stabilise (7 December 2026)

- `docs/TIDES_UNIFICATION_AUDIT.md` corrected against the repository in
  section 16, after four of its figures were found wrong on re-check.
- `docs/PUBLIC_DEPLOYMENT.md` rewritten around the trunk and release-branch
  model, with the verified-live table for 7 December 2026.
- `scripts/qa/v1-coverage.ts` (`npm run qa:v1-coverage`) generates
  `docs/V1_CONTENT_COVERAGE.md` from the seed packets, with no database.
- `scripts/sources/acquisition-queue.ts` (`npm run sources:queue`) generates
  `docs/V1_SOURCE_ACQUISITION.md` from `SOURCE_MANIFEST.json`.

### Phase 2 — public-site defects (7 December 2026)

- Hero first paint: the four-second black frame was runtime optimisation of
  2.4 MB JPEGs. Replaced with committed WebP derivatives at two widths each,
  plus an inline LQIP per breakpoint. `scripts/showcase/optimise-artwork.ts`
  (`npm run showcase:optimise`) regenerates both, and the guide artwork blur
  placeholders with them.
- Public source links: `/research/sources` and `/research/sources/<key>` now
  serve on the public surface, in the showcase's own language. The path
  allowlist admits those two shapes and nothing else under `/research`.
- Page-level references: every compound page now ends with the whole list of
  sources it rests on, collected by
  `src/domain/presentation/page-references.ts`, grouped by source type, each
  source listed once with what the page uses it for. Statements and reported
  protocols are counted apart, never summed.

### Phase 3 — guide card reconciliation (7 December 2026)

- `scripts/qa/guide-reconciliation.ts` (`npm run qa:guide-reconciliation`)
  holds the hand-written register of every operational value printed on the
  seven published cards, verifies it against the seed packets, and generates
  `docs/V1_GUIDE_PROTOCOL_RECONCILIATION.md`. Neither side is derived from the
  other: the card values were read off the artwork by eye.
- 56 printed values reconciled: 21 exact source matches, 9 inside a
  source-stated range, 3 partial, 14 Tides-created frameworks, 5 with no source
  held, 3 conflicts, 1 not applicable.
- Every dose, concentration, volume and U-100 figure on all seven cards
  recomputed. All internally consistent, the recovery card's combined 42 U draw
  included.
- **Conflict found:** the KPV panel prints 500 mcg subcutaneously once daily;
  the only held KPV record states 500 mcg orally, twice daily.
- **Defect found and fixed:** the GH-axis card's "CJC-1295 (no DAC)" panel was
  routed to `cjc-1295`, the molecule with DAC. The register holds that name as
  a common misnomer of Modified GRF (1-29) and states on both records that
  evidence must not cross between them. Now routed to `mod-grf-1-29`, with a
  test that holds the line, and a second test recording why the
  Kisspeptin-10 panel is deliberately not linked at all.
- **Four card compounds have no record:** tirzepatide, SS-31, NAD+ (injectable
  and nasal) and 5-Amino-1MQ. Two are not peptides. Added to the gaps below.

### Phase 4 — complete the canonical compound page (7 December 2026)

The showcase profile rendered claims, protocols, gaps, routes and regulatory
status, and stopped. Five relations `getPeptidePage` already returned were
never shown, and they are the ones that make this index different from a list
of peptides. Added in `src/components/showcase/research/record-depth.tsx`:

- **Repeatability.** Each finding's replication state, leading with the state
  rather than the study count, with the basis and the limitations.
- **Registered trials.** Design, population, comparator, enrolment, duration,
  primary outcome, sponsor, registry status and the date the registry was last
  checked. The lede counts registrations and results posted separately.
- **What has been measured.** Every pharmacokinetic observation with the
  conditions that produced it, and how many were made in people.
- **Where the sources disagree.** Each position with its source and the kind of
  record it is, the candidate explanation, and whether it is settled.
- **Identity.** Sequence, molecule, chemical forms with the basis each weight
  is expressed on, identity claims with their verification state, and the
  aliases split three ways: also called, called this wrongly, and a different
  substance.

Every dose-bearing field in these sections is suppressed by the query in simple
mode. The components render around the nulls rather than blanking a space, and
tests hold that: withheld dose arms, withheld dose context and withheld
disagreement positions each leave no trace while the rest of the section still
reads.

### Phase 5 — simple versus practitioner depth (7 December 2026)

Simple reading is a boundary, not a subset with holes in it. Three places
where it read as a hole are now stated boundaries:

- **Reported protocols.** Every protocol in this library carries
  `patient_visibility = false`, so the simple query returns nothing while the
  practitioner count is nine. The section printed one sentence pointing at the
  other depth. It now states how many source-reported regimens are held, that
  each is attributed and compared rather than merged, and why the amounts are
  not on this page.
- **Opening figures.** The regimen count is shown at both depths. How many
  sources report a regimen is a fact about the record, not a regimen.
- **Disagreement positions.** In simple mode every position arrives without its
  text, so the list read as a column of source names. It now says how many
  sources take different positions and why the positions themselves are at
  practitioner depth.

A test holds the display-side half of the dose guarantee: a simple-mode render
prints no amount even when handed a practitioner protocol, which the query
should never do.

**Open decision for the owner.** `docs/OWNER_DECISIONS.md` §4 records that a
patient should see "that named sources describe regimens, what those regimens
were aiming at, in whom, and by which route", and asks Ian to confirm if he
meant something stronger. The seed sets `patient_visibility = false` on every
protocol with a hard-coded literal, so the stronger reading is what ships. Not
changed here: it is an editorial decision about what patients see, and the
repository records it as an open question rather than a settled one.

### Phase 6 — full protocol comparison (7 December 2026)

The research surface's comparison is now on the public page, with the logic
untouched: `compareProtocols` for the prose summary, `compareProtocolFields`
for the matrix, and the tests behind both unchanged. Only the type, the colour
and the shape on screen are new.

- `src/domain/presentation/protocol-fields.ts` now holds the wording both
  surfaces use — the kind of record a regimen is, and the label and detail line
  for a field's state. It was inside the research component, which meant the
  showcase would have had to copy it, and a regimen described as "Human trial
  regimen" on one page and "Randomised human trial" on another is one record
  read as two. The research component re-exports from it, so nothing that
  imported those helpers changed.
- `src/components/showcase/research/protocol-comparison.tsx` renders the
  grouped summary (agreed / differ / unstated, each point labelled with the
  kind of record it is about) and the field matrix, with a legend that states
  the rules rather than assuming them.
- Tests hold the two rules across the move: a trial regimen and a handbook
  regimen never pool into one statement, columns carry no rank, a wording
  letter is an index and not a score, nothing is converted, and silence is not
  disagreement. A ninth test holds that simple depth compares no dose-bearing
  field even if it is ever reached.

Also fixed: the guide library asked `next/image` for quality 82, which is not
in `images.qualities`, so Next refused it and logged a warning on every render.
These are text-dense cards; they now ask for 90, the configured step above.

### Phase 7 — practitioner quick reference (7 December 2026)

The quick reference already existed in print: each compound in the Protocol
Quick Reference PDF opens with a one-page overview built by
`@/domain/protocols/compound-overview`. The web page had the regimens and the
full comparison and nothing in front of them, so a clinician arriving with a
question had to read nine cards to learn that two of them disagree on route.

`src/components/showcase/research/quick-reference.tsx` renders that overview at
the head of the protocols section: sources and the kinds of record each
contributes, routes, then what the regimens differ on, agree on, vary on within
one source, what only one source reports, which key fields some leave unstated,
and which fields nobody reports. The builder selects and counts; it draws no
range and singles out no regimen.

The print fitting rule is kept rather than relaxed. A quick reference that
prints everything is not quick, so the caps apply and whatever a cap leaves out
is still named — "and 3 more: Timing · Titration · Cycle" — with the detail in
the comparison immediately below.

Verified against BPC-157: 9 regimens from 7 sources, 5 routes, 10 fields
differing between sources.

### Phase 8 — content completeness across the index (8 December 2026)

The index now holds a structurally complete record for every compound any ready
guide card names, and every printed name on those cards either links or is
recorded as deliberately unlinked with the reason.

**Thymosin alpha-1 was the one incomplete record.** It was missing safety
context. The held LaValle copy carries a Warnings and Cautions block for the
compound on printed pp. 148-149, which was not registered as a location. It now
is, and two claims rest on it: the tolerability report with its four uncited
superscript references, and the cautions, including the one unqualified
prohibition the monograph prints. Both protocols on the record carry the
monograph's monitoring and contraindication text. Nothing was invented: the
block was read from the held source before anything was written.

**Four compounds printed on ready cards had no record at all.** They now have
one each, built only from held sources:

- **Tirzepatide** (`tirzepatide`) — Campbell pp. 75, 77-80, 228-229, Hack Smith
  file pp. 117-119 and 176-178, cheat sheet file p. 2. Four regimens, a
  recorded frequency disagreement, a Mounjaro product record, and a critical
  claim that holds the sources' Phase 3 assertions and the fact that no trial is
  held in the same statement, so the figures cannot travel without their
  provenance.
- **SS-31** (`ss-31`) — Hack Smith file pp. 107-108, cheat sheet file p. 4.
  Three regimens whose weekly totals are 2.5 mg, 10-20 mg and 28 mg; two of the
  three are printed in the same paragraph of the same source. Recorded as a
  disagreement, not averaged. Elamipretide, Bendavia and MTP-131 are registered
  as names a reader will meet, and the identity is recorded as unconfirmed
  because no held source prints a sequence.
- **5-Amino-1MQ** (`5-amino-1mq`) — Campbell pp. 84-87 and 163, Hack Smith file
  p. 178. Classed as a **small molecule**, which Campbell states himself while
  carrying it in a peptide handbook. One oral regimen, printed immediately after
  the author's own statement that no established dose exists; that statement is
  its own critical claim so it cannot be separated from the figure. Four
  mutually inconsistent cycle statements recorded as a claim rather than
  flattened into one field.
- **NAD+** (`nad-plus`) — Hack Smith file pp. 91-93 and 176, cheat sheet file
  p. 4. Classed as a **small molecule**. Three routes, a recorded disagreement
  on where a subcutaneous course starts, and the precursors nicotinamide
  riboside, nicotinamide mononucleotide and NMN registered as
  `related_but_distinct` so search can never treat a precursor dose as an NAD+
  dose. The held source gives precursor oral doses inside its NAD+ dosage
  block; that is recorded as a critical identity claim.

**A real arithmetic error was found in a held source and recorded, not fixed.**
The cheat sheet's NAD+ row gives a 500 mg vial in 3 ml, a 100 mg dose and 100
units on a U-100 syringe. 500 mg in 3 ml is 166.7 mg/ml, so 100 mg is 0.6 ml,
which is 60 units. A reader drawing the printed 100 units would take about 167
mg, roughly 1.7 times the stated dose. Which of the four figures is wrong cannot
be determined from the source, so the index records the inconsistency with the
arithmetic shown and corrects nothing. This is the only row in that table whose
units figure does not follow from its own stated strength and volume; every
other row checked here does.

**Two card names are now recorded as deliberately unlinked**, which the coverage
report prints separately from names with no record, because the two are
different facts:

- *Kisspeptin-10* — the register holds `kisspeptin`, the parent peptide, and
  Hack Smith's monograph is headed Kisspeptin, not Kisspeptin-10. Linking would
  hand a reader the parent's material for a fragment.
- *NAD+ (nasal)* — the register holds `nad-plus` and no held source describes an
  intranasal route. The gap is recorded on the NAD+ record.

**"CJC-1295 (no DAC)" now resolves.** The card's exact parenthetical wording is
registered as a second `common_misnomer` alias of `mod-grf-1-29`, alongside the
existing "CJC-1295 without DAC", so the orphan detector no longer reports a name
the register already covers in a different spelling.

The register is 32 compounds. Every one reaches COMPLETE structurally. Four of
the five new or amended records are COMPLETE — LIMITED EVIDENCE, which is the
honest label: structure is finished, weight of evidence is not, and the two are
reported separately on purpose.

**Two of phase 9's findings closed as a side effect.** That phase reported two
practitioner sources contributing regimens and no statements at all, which on a
page reads as a source that gives a dose and explains nothing. The Complete
Guide to Peptides now carries 13 statements and the Peptide Cheat Sheet 4, both
from this work. Registered-but-unused locations fell as well: Campbell went from
10 of 24 to 17 of 35, Hack Smith from 14 of 18 to 18 of 24.

**The patient boundary caught this work twice, as designed.** The amounts were
first written into claim text, where `compound-library-integrity` refused them:
a claim renders at both reading depths, so an amount in one goes round the dose
suppression that protects simple mode. Every figure now sits on a protocol
record, on a citation's interpretation, on a disagreement's positions or in the
practitioner summary, which are the fields simple mode does not serve. The
prose above those fields describes the amounts qualitatively and says where the
figures are. No exception was added to the rule to let this through.

---

### Phase 9 — practitioner source coverage (7 December 2026)

`scripts/qa/practitioner-coverage.ts` (`npm run qa:practitioner-coverage`)
generates `docs/V1_PRACTITIONER_SOURCE_COVERAGE.md` from the seed packets and
the source manifest. It counts extraction, not quality: a source with few
citations is one this index has not finished reading.

What it found:

- **LaValle carries most of the practice.** The Peptide Handbook is cited on 25
  of 28 records, behind 128 statements and 40 regimens, over pp. 19-164 of its
  281 pages. No other practitioner source is close. A reader meeting several of
  these records in a row is largely meeting one book.
- **Two sources contribute regimens and no statements at all:** The Complete
  Guide to Peptides (15 regimens, 0 statements, 10 records) and the Peptide
  Cheat Sheet (14 regimens, 0 statements, 9 records). Their dosing has been
  extracted and what they say about the compounds has not, which on a page
  reads as a source that reports a regimen and explains nothing about it.
- **Campbell is thin:** Optimize Your Health is cited on 8 records with 2
  statements and 11 regimens, from 10 of 24 registered locations.
- **Tremblay is three interviews deep.** Of 20 registered Tremblay interviews,
  3 are cited at all, carrying 19 statements and 2 regimens across 5 records.
  The rest are mostly marked QC pending.
- **Six sources have locations registered that nothing rests on** — reading
  done and not yet turned into a statement, which is the cheapest gap to close.
- **21 of 29 registered practitioner sources support nothing.**

---

### Phase 10 — combinations and stacks (9 December 2026)

The index held one combination page, for BPC-157 + TB-500, against seven
published guide cards. A reader who followed a card to a compound and wanted to
know what it is reported alongside had nowhere to go.

**Six more now exist, and not one of them was invented.** Thirty-eight protocol
records across the library carry the source's own words about what it reports
the regimen alongside. Grouping them gave six pairings a held source actually
states: the recovery card's four compounds, the releasing-hormone-analogue and
secretagogue pairing, tesamorelin with ipamorelin, Semax with Selank, the
metabolic group one source lists together, and the three-compound blend another
tabulates in a single vial.

Two of those are worth naming for what the page has to carry:

- **Semax + Selank is an alternation, not a combination.** Both held sources
  say to alternate them. The page says so in its own summary rather than
  letting the headline imply otherwise.
- **The metabolic group offers two of its five as alternatives to each other.**
  The source writes "or". The page says the source writes "or".

**The register lost its licence to say anything of its own.** The subtitle rule
was previously enforced against a list of record objectives typed into the test
by hand — correct for one page, and a copy that would have drifted at the
second. `tests/unit/stack-register.test.ts` now derives that corpus from the
seed packets using the same attribution functions the page itself uses, for
every combination. A subtitle word of four letters or more that no record on
that page says fails the suite, with six words of page vocabulary allowed and
listed. A combination with no held report of its own members together fails too,
which is the case that stops a pairing being added because it sounds plausible.

**The public surface gets combination records, gated at the reading.** A new
`/combinations/[slug]` route renders in the showcase's own register, and the
exposure list is passed into `readStackPage` rather than applied to its result.
That matters: attribution is built from the member list, so a compound the
editorial gate has not released cannot reach the page through its own report or
through another record naming it. Below two released members the route 404s, on
the ground that one compound beside a list of names it is reported with is a
teaser for records that are not public. `EXPOSED_COMPOUNDS` is still one
compound, so nothing is reachable yet and a unit case asserts exactly that — it
will fail when the list widens, which is the right moment to look.

**A compound page now says what it is reported alongside**, linking only to
combinations the same gate would open.

**The integration run found a defect four days of green unit tests had not.**
`tests/integration/every-combination-renders.test.ts` seeds the library and
renders every combination in both depths. It failed on the first run — not on a
combination, but on a database check constraint: two of the phase 8 packets
carried an evidence gap with an opportunity type and no research question, which
the schema comment said was enforced and the Zod schema did not check. Those
packets had never been seeded. Both gaps now carry a question, and
`packetGapSchema` validates the pairing on parse, so the failure arrives when a
packet is written instead of when it is seeded.

---

### Phase 11 — quality (9 December 2026)

Twenty-one quality topics; eight held no source-linked statement. The page
already handled that honestly, and it handled all eight identically, with one
sentence written into the component: that several references are held as
partial copies awaiting replacement.

That sentence was true of some of those topics and false of the rest, and the
direction of the error flattered the index. Three situations were being merged:
a reference held as a defective copy that nothing may rest on, a document
published openly that nobody has acquired, and a pharmacopoeial monograph this
index has no lawful copy of. Only the first is awaiting replacement.

**Three of the eight now carry records, built only on sources held in full and
marked usable.**

- **Mass spectrometry**, from the one analytical methods reference this index
  holds whole. Seven statements, including the chapter's own blunt one: that
  homogeneity cannot be proven directly, and is only ever demonstrated by a
  failure to demonstrate heterogeneity under conditions where it would show.
  That sentence is what makes every purity figure a statement about what was
  looked for. The chapter also calls mass spectrometry the best and most
  informative method available and warns against using it alone; both are
  recorded, unresolved, because the tension is the useful part.
- **GMP / cGMP**, from ICH Q7. Seven statements, and the two a reader needs
  most are the ones about scope: the guide applies where a material is
  classified as an active pharmaceutical ingredient in the region where it is
  made or used, and it covers sterile ingredients only up to the point
  immediately before they are sterilised. The guide itself treats GMP and cGMP
  as equivalent terms, which disposes of the idea that one is a higher grade.
- **Administration / delivery**, from the formulation chapter of a held
  textbook. Six statements, and the one that matters to this index's own
  compound records: formulation is highly dependent on the specific protein and
  one solution does not fit all. A route is a property of a preparation, not of
  a compound, which is why a source reporting an oral or nasal peptide
  establishes nothing about the same route for a different one.

**The other five say why they are empty, on the record rather than in the
component.** Migration 0033 puts two columns on a quality topic: what is
missing, and what would close it. A database constraint requires both or
neither, because an absence with no named route out of it is an excuse and a
route with nothing it closes is an orphan. The five are residual solvents, pH,
water content, heavy metals and global manufacturing; two of those name openly
published ICH guidelines that simply have not been acquired, two name
pharmacopoeial chapters, and the fifth says plainly that nothing held
establishes where this material is made, and that the manufacturing guidance
this index holds audits nobody.

`npm run qa:v1-coverage` now reports the quality area alongside the compounds:
16 of 21 topics carry statements, 5 record why they carry none, and none does
neither. `tests/unit/quality-coverage.test.ts` holds that, and also holds the
converse — a reason left on a topic that has since gained statements is a stale
note nobody reads, and fails.

---

### Phase 12 — sources (9 December 2026)

A citation on this site already resolved to a record, and the record was
already honest about the copy: a defective one said so, a work registered and
never obtained said so. Two things were wrong with the register itself.

**It did not say what it holds.** Of 220 registered works, 97 are held, 95 are
abstracts, 20 are publicly available and not yet fetched, and 8 are behind a
paywall or have no known route to a copy. That is recorded in `access_status`
and already drives `npm run sources:queue`, and it had never reached the public
view: the page showed 220 titles with nothing to separate a book somebody read
from a work known only by its summary. A reader scanning that list would take
the register for a library. Migration 0034 publishes the field, which is a
statement about this index and carries no filename, path, hash or extracted
text — the three things `public_v_sources` exists to exclude, and an existing
integration case still proves none of them is there.

**And it could not be worked through.** 220 rows grouped by type, no search.
The register now narrows by text, by kind of source and by what is held, over a
list the server sends whole, so the page stays one request and the figures above
the list are counted from the rows below it rather than written down.

**One vocabulary, in `src/domain/sources/access.ts`.** The same five states were
being described in three places and three wordings. They now have one, drawing
the two distinctions a reader needs rather than one: whether this index has read
the work, and whether anybody could. Those are different, and collapsing them
would turn a paywall into a to-do item. Nothing in this index is obtained by
bypassing a paywall, so a paywalled work is marked as an absence this index
cannot close, and a unit case fails if that ever flips.

A fixture defect surfaced on the way: `createSource` left `access_status` at the
table default, so any test source reached the public register saying nothing was
recorded about it. Fixtures now default to held, and the two demonstration
sources deliberately do not — there is no truthful hold state for a work that
does not exist, and inventing one would make a fabricated row read like a real
absence.

---

### Phases 13 and 14 — search, and the protocol explorer (9 December 2026)

Both already existed on the reference surface and neither was reachable from
the public one. Rebuilding them would have meant two implementations of the
same reading, so both are the existing readers, called with this surface's
gate, rendered in its register.

**Search** reuses `src/server/search/search-service.ts` whole: full-text and
trigram matching, so a near miss is found and an abbreviation or a research
code reaches the record a reader means. The decision worth recording is what
happens to a result the surface cannot open. Dropping it tells a reader
searching for a compound this index holds that it holds nothing, which is both
unhelpful and false. Linking it produces a refusal from the path allowlist. So
the result stays, unlinked, and says the record is held in the index and not
published yet — a statement about this index rather than about the compound,
which `tests/unit/search-destinations.test.ts` holds it to.

The same rule decides what is searched at all: compounds, the statements and
reported protocols read on a compound's record, and the source register.
Quality topics are indexed, finished, and not on this surface. A search result
that could not open one would be the clearest possible signal that there are
two Tides experiences, so the search does not ask for them. That is a scoping
decision, not an oversight, and it is the item phase 22 inherits.

**The protocol explorer** is `readProtocolLibrary` with one new option. The
reader already enforced the three rules that matter — simple mode selects no
dosing column rather than selecting one and declining to render it, nothing is
ranked, nothing is merged — and it read the whole register. It now takes the
compounds a surface may show and applies them in the query. In the query, not
to its result: a page that printed "48 reported protocols" above a list of
three would be stating what the index holds while appearing to describe what it
shows. Records, per-compound summaries, every facet and every total now come
from the same restricted read, and a filter a reader types cannot widen it.

Both are reachable from the chrome, with the source register, which had also
been a page only a reader who knew its address could find.

Paths: `/research/search` and `/research/protocols`, beside `/research/sources`.
The reference application still serves `/search` and `/protocols` in its own
chrome; these are the paths that stay when it is retired.

---

### Phase 15 — the entry point (9 December 2026)

The index assumes a reader who knows what a peptide is, what a receptor does,
and why almost everything here is injected. Most arrivals do not, and a
compound record read without that is a wall of qualified statements.

Ten topics answering it already existed, finished, on the reference surface:
166 cited statements, syntheses that name the statements they rest on, and 29
recorded open questions. They are now read on the public surface in its own
register, at `/research/learn`, called "Foundations" in the navigation.

The page keeps the three editorial states visibly apart, which is the reason
this is not an explainer. Source statements are what sources say, at a page. A
synthesis is this index's own reading, under a heading that says so, with its
working and its limits shown rather than folded away. An open question is what
the sources do not establish, which is not a source establishing the opposite.
A reader who cannot tell those three apart has no way to judge any of it.

No exposure list applies: these topics are about the science, not about any one
compound, so a topic is public exactly when it is published.

The index page claims that no amount appears anywhere in this area. That was
true of all 166 statements when checked, and `tests/unit/foundations-coverage`
now holds it, along with the other two promises the pages make: every statement
cited to a location, every synthesis resting on at least two statements that
exist and saying what it does not conclude. A pharmacology topic is exactly
where a figure from a study arrives unnoticed, and this is the one area a
reader meets before they can weigh anything, so it also holds that nothing here
recommends anything.

---

### Phases 16 and 17 — the index a reader can find, and a home page that says so (9 December 2026)

**There was no compound index.** A reader could reach a record only from a
guide, a search result, or a link somebody sent them, which left no way to see
what this index holds — the first thing anybody wants to know and the first
thing the home page promises. `/compounds` now lists all 28 published records
in alphabetical order, with what is held for each.

Three rules on that page. Ordered by name, because there is no best compound
here and any other order would read as a ranking. Every published record
listed, with its real counts, whether or not this surface serves a profile for
it yet: the counts are true either way, and a list that quietly omitted the
other 27 would tell a reader who came looking for a compound this index holds
that nothing is held. And the counts say what they count — "statements resting
on evidence from people" is not "statements", which is the whole subject.

**The navigation was six anchors to the home page.** It is now the product:
Compounds, Protocols, Foundations, Sources, Search. Phases 12 to 15 had each
added a page that only a reader who knew its address could reach.

**And the home page was a holding page.** It said a research platform was
taking shape, in front of a research application nobody could get to. Both are
one site now, so it says what a reader can open and links to it: the first
action in the hero is into the compound index rather than a scroll, the
research section is "the research platform is open" over four links, and "what
Tides is building" is "how the index is put together".

What is still to come was four items, three of which had just been delivered;
saying they were arriving would have been false. It is now three real ones:
more compound records as each is reviewed, the quality area on this site, and
mechanism maps.

Two defects surfaced from looking at the running site rather than at the tests.

The foundations pages labelled a definition from a peer-reviewed review or a
government glossary "Practitioner", because `reference_opinion` means "a
reference work or an expert's opinion, not a study" and the compound pages
shorten that to the honest short name for *their* references, which are
handbooks. In the foundations area those references are textbooks, and the
label misdescribed the most solid material in the index in the one place a
reader has least ability to tell. The lane name is now a property of where it
is read: "Reference work" there, "Practitioner" on a compound record.

And all six editorial syntheses are `unpublished`. See the blockers.

---

### Phase 18 — the research pulse, and a registry read again (9 December 2026)

Two things this index knew and had nowhere to say.

**Every registered trial, across compounds.** Eighteen records with phase,
registered population, enrolment, sites and where each has got to. The most
informative row on the page is a completed trial with nothing posted, and there
are four of them.

**And every recorded open question**, 162 of them, grouped by the kind of work
that would answer it. These are not a wish list: each was written against a
specific absence in a specific record, and each says what would close it. They
describe work somebody could do, never anything a reader could take, which the
suite holds.

The cross-compound reading deliberately carries less than the per-compound one:
no dose arms in either reading depth, no documents, no comparisons. A schedule
belongs on a record where a reader has the context to weigh it, and a list
across compounds is the wrong place for one.

**Before that, the retatrutide registry was read again**, because the pulse
would otherwise have shown a compound's research as five trials when the
registry lists fourteen. See its own commit: nine named TRIUMPH trials, 8,757
registered participants, four completed, and two new gaps recording what four
completed phase 3 obesity trials have not reported. The task that asked for the
refresh named five TRIUMPH trials; there are nine, and nine are recorded.

**One defect this page introduced and the suite now prevents.** The rows said
"no publication of it is held here", inferred from the absence of a registry
results date. That is false for TRANSCEND-T2D-1, whose article this index holds
at abstract level: a registry with no posted results says nothing whatever
about whether a journal published the trial. Publications held are now counted
in the query, and an integration case fails unless some trial has a held
publication and no posted results — without one, a count cannot be
distinguished from the inference it replaced.

---

### Phase 19 — measured on the running site (9 December 2026)

Checked by driving the site at 375 by 812 and reading the rendered document,
not by reading the source. Nothing in this phase is visible in a diff, which is
why the findings are now pinned by `tests/unit/showcase-accessibility`.

**Layout.** No horizontal overflow on any of the seven new pages at phone
width, and no element wider than the viewport. Readouts stack two across, the
reading-depth control and the facet rows wrap, and the type holds.

**Contrast.** Every distinct colour, size and weight combination on the pages,
measured against its own resolved background rather than against the token.
Zero failures at AA. The one apparent failure was `.sx-glow-text`, whose
`color` is transparent because the text is painted by a gradient; its four
stops measure 19, 10.9, 5.4 and 5.9 to 1, so it passes as both large and normal
text.

**Structure.** One h1 per page, no heading-level skips, no image without alt,
no link without an accessible name, no input without a label.

**Two real defects, both fixed.**

A facet chip measured 22 pixels tall, under the 24 by 24 minimum in WCAG 2.2
target size. On a row of thirty chips that is the difference between narrowing
a list and mis-tapping it. The chip was also written twice, once per page, so
the second copy would not have been corrected: it is now one component.

And the skip link was `sr-only focus:not-sr-only`. Those utilities set the same
four properties, so which wins while the link is focused depends on the order
they land in a generated stylesheet that no file here controls. For the first
thing a keyboard user reaches that is the wrong dependency to carry: when it
loses, the link stays one pixel square and a sighted keyboard user tabs into
something invisible. It is now two explicit rules in one block, with
`:focus-visible` beside `:focus`.

**One left as it is.** A compound name inside a protocol card's heading is a 22
pixel target. Forcing it taller would distort the type for a case the inline
exception plausibly covers, and the same compound is reachable on the same page
from a 36 pixel facet chip and from a full-width row in the compound index.

**Production readiness** was run against the local database and blocks it, as
it should: the development fixture seeds a demonstration reviewer whose
approvals satisfy the publish gates. That check has to be run against the
database that will serve the public, which is phase 25's.

---

### Phases 20 and 21 — the checks, and what running them found (9 December 2026)

Every harness in the repository was run against the local database, and the
four generated reports were regenerated rather than read.

**Publication-surface integrity.** 1035 rows across 14 publishable relations,
936 published, and a deterministic re-seed preserves every one.

**Patient dose scan.** No dose-shaped string in any patient payload, across 32
compound pages and 7 combination pages.

**Evidence locators.** 247 resolved, 0 failed. The 416 skipped are the records
held as an abstract, as a registry snapshot or as an interview transcript,
which have no page for a locator to resolve against.

**The register's hold states are honest.** 106 sources say `held` and only 33
name a file in `sources/`. The other 73 are registry snapshots, regulatory
labels pulled live from openFDA, and open-access full text retrieved from
Europe PMC and pinned by identifier, date and hash. Each is held; none is held
as a PDF.

**A generated report had gone stale, and regenerated stale.** The guide
reconciliation said four compounds named on published cards had no record at
all. That was true when it was written and false four phases later, and because
it was a hard-coded paragraph it reprinted unchanged with that day's date on
it. Three per-panel notes said the same thing. The paragraph is now read from
the live guide register, so it reports the two names that register deliberately
leaves unlinked, with the reasons it gives, and it cannot outlive what it
describes. The three notes now say what the records hold.

**Four complete records were never published.** Tirzepatide, SS-31, NAD+ and
5-Amino-1MQ were built in phase 8 to close B-5, and left at the default
publication state: structurally complete, counted as complete by the coverage
report, and absent from the public views. `npm run db:publish-library` put them
and 84 other records through the real gates. Nothing was forced: each row was
an ordinary write, every trigger ran, and the five refusals are the five empty
quality topics, refused for the reason they should be refused, that a quality
topic needs both what it proves and what it does not prove.

That is a per-database operation, not a seed value. **It has not been run
against production**, and phase 25 must run it there.

**One word on the compound index was wrong.** It counted the records a reader
can open and labelled them "profiles published", while the database calls all
32 published. The page now says profiles you can open.

**Content coverage.** 32 compound records, 32 structurally complete, 0
incomplete, 20 linked from a published guide. 124 source-reported protocols
across the index.

---

### Phases 23 and 24 — one experience, and a sitemap that describes it (9 December 2026)

**The sitemap described the wrong site.** It was built from the research
application's routes whatever the deployment was: `/peptides/<slug>`,
`/learn/<slug>`, `/quality/<slug>`, `/sources/<key>`, `/protocols/stacks/<slug>`
and fourteen fixed pages. On the public service the path allowlist refuses
every one of those and rewrites it to `/not-in-index`. Of roughly two hundred
URLs it would have submitted on the day indexing was opened, exactly one — the
home page — would have resolved.

That is the worst thing a sitemap can be, because it is read by something that
will not look at the page first: the result is not a wrong page but a crawler's
report of soft 404s, found out after the URLs are submitted.

It now branches on the same surface value the proxy reads, and the public
branch lists what the public surface serves: the compound index, the protocol
explorer, Foundations, the source register, the pulse, search, the finished
guides, the released compound profiles, the combination records whose members
are released, every foundations topic and every source record. Every derived
path is filtered through `isPublicSurfacePath` before it reaches the file, so a
refused path cannot be listed even if a slug arrives in an unexpected shape.

**Nothing on the public surface links off it.** Every internal link in the
showcase tree, including the ones built from a template literal, was read out
and checked against the same predicate. All pass. This is a shared-component
hazard rather than a hypothetical one: a link written while thinking about the
research service renders perfectly in development and lands a member of the
public on "not in the index", with nothing failing anywhere.

**The indexing switch was already right** and needed nothing. Indexing stays
off until `TIDES_ALLOW_INDEXING=1` *and* a public https origin are both set,
`robots.txt` disallows everything while it is off, and it advertises no sitemap
while disallowing — the mixed signal it would otherwise send.

**What phase 23 cannot finish here.** Retiring the old experience as a
*deployment* is Ian's: the research application runs as its own Railway service
and the decision to retire, restrict or keep it is an account action, not a
code change. What this phase could do — make the public surface whole, stop it
pointing at the other one, and stop the sitemap advertising it — is done.

---

### Phase 22 — public exposure (10 December 2026)

The library had been published for a day and served for one compound. Thirty-two
records existed, every one structurally complete, every one reachable in the
research application, and thirty-one of them answered 404 on the public domain.
`/compounds` listed all of them with true counts and told a reader of each that
it was "published once reviewed" — a sentence that was accurate when the list
was everything and had become the reason the site read as a shop window.

The owner's instruction closed B-8: the index is to work as a research database.
So the list widened to thirty-one, and the thing worth recording is the one that
did not.

**KPV is held, and the hold has a reason of its own.** The Recovery card prints
500 mcg subcutaneously once daily; the single source this index holds for KPV
states 500 mcg orally, twice daily. The amount agrees and the route and the
frequency do not, and nothing held here settles which describes what. That is
B-1, and it was a reconciliation finding while the record was invisible. Serving
the record makes it something else: the card is already public, so a reader
following KPV from the guide would arrive at a different route and a different
frequency for the same compound, with the page unable to say why. One of the two
is wrong and this index cannot say which, which is the mandate's own stop
condition rather than a judgement call.

**The hold had to carry its reason, not inherit the library's.** `HELD_COMPOUNDS`
is a map rather than a set, a reason is required, and a case refuses a reason
that says only "awaiting review" — true of all thirty-two records and therefore
not a reason to hold one of them while serving the rest. `/compounds` prints
the record's own reason where it used to print the general sentence.

**The list is still written out by hand.** Deriving it from the library would
mean a record built next month becomes public because it was built, and exposure
is the one thing on this surface that should not happen as a side effect. The
cost of a hand-written list is that it falls behind silently, so
`tests/unit/compound-exposure.test.ts` holds the set and the held map against
the library and fails if any record is unaccounted for in either direction.

**Three existing cases failed, which was the point of writing them.** Each had
recorded the state under one exposed compound and said in its own comment that
widening the list would fail it and that the failure was the moment to look at
what the widening published. The combination suite asserted no combination was
reachable; the search suite asserted only `bpc-157` linked; the guide suite
asserted the Recovery guide alone carried a research block. All three now assert
the property instead of the snapshot: every combination offered stands on two
served members, every served compound links and every held one does not, and the
guides that show a research block are exactly the seven finished guides.

**What the surface serves now.** Thirty-one compound profiles, the combination
records whose members are served, and a research block on every finished guide,
so a card that names a compound leads to the record behind it. What it still
does not claim is a scientific review: no record carries one, and every reading
says so.

---

### Phase 22c — what the index says about itself (11 December 2026)

Three pages existed only in the research application: how a statement gets
published, what this index will and will not say, and where it has been wrong.
The public surface therefore asserted a great deal about evidence and nothing
about the standards behind it, which is the one thing a clinician deciding
whether to trust any of this would look for first.

`/research/methodology`, `/research/editorial-policy` and
`/research/corrections`, in the footer rather than the navigation: a reader
looks for them once, and a ten-item top nav is how a nav stops being read.
`ABOUT_LINKS` sits beside `SHOWCASE_NAV` so a page added to one and forgotten
in the other is visible in one file, and two cases hold the list against the
allowlist and against the footer actually rendering it.

**Written for this surface rather than shared with the other one.** The prose in
the research application is accurate and was not ported as prose: every internal
link in those three pages pointed at `/corrections`, `/evidence`, `/coverage`
and `/sources`, all of which answer 404 on the public surface. Four of the five
have no counterpart here at all. So the divergence between the two copies is
mostly the links, which is precisely what a shared content module would have had
to carry per-surface, and the research copies are scheduled for retirement. Two
copies, recorded here, resolving when the old surface goes.

**What could not be ported, and is not claimed.** The methodology page links to
an evidence browser and the policy page to a coverage page; neither exists on
this surface. Rather than link to them, the vocabulary they would have explained
is stated inline — a statement's lane is named in the sentence that mentions it.
Nothing on these three pages asserts a count: they describe the index, and the
figures belong on the pages that read them.

`formatDate` moved from the research application's presentation primitives to
`src/domain/presentation/dates.ts`. The corrections record is the first page on
this surface to print a date, and reaching across to a component module of the
other surface for a pure string function is the kind of dependency that makes a
surface hard to retire. Twenty-four files import it from the old path, so that
path re-exports it.

`.sx-link` was added for the same reason: these are the first pages here with
links inside sentences, and in a paragraph of soft grey a colour change alone is
not enough, so the underline is always drawn.

**Checked by crawling.** From the home page, with `TIDES_SURFACE=public` and the
library published locally, 320 distinct internal paths were reached and every
one answered 200. Nothing the sitemap advertises is unreachable by navigation,
and the nine paths reached that the sitemap does not list are the guide artwork
and the two icons.

---

### Phase 22b — the quality area reaches the public surface (11 December 2026)

Phase 11 built twenty-one quality topics and brought sixteen of them to the
point of carrying source-linked statements. Every one of them was reachable in
the research application and nowhere else. So the public face of an index whose
argument is "what a test establishes, and what it does not" could say what a
compound is reported to do and nothing at all about whether the vial contains
it. That is the largest single thing the two experiences did not share, and the
content for it was already written and published.

**What was built.** `/research/quality` and `/research/quality/[slug]` in the
showcase chrome, a Quality entry in the navigation, the area in the sitemap and
in search, and the reading map moved out of the research route folder into
`src/domain/quality/dimensions.ts` so both surfaces read one copy. The two
functions that report a topic's state were typed against the register row the
research application reads; narrowing them to the four fields they look at is
what let the module stop importing the server layer at all.

**Three things the page got wrong first, each found by looking at it.**

The reading map is twelve dimensions over ten topics and the register holds
twenty-one. The first version showed the map and nothing else, so eleven topics
were absent from a page whose own readout counted them — including every one of
the five that hold no statement, since none of those is a mapped dimension. A
closing section now lists the rest of the register in its own order.

A topic that records its own absence had no page to open. Migration 0033 gave a
topic two sentences — what is missing, and what would close it — and put them on
`public_v_quality_topics`, which serves published topics only. A topic in that
state cannot be published: the gate wants what it proves and what it does not,
and a topic with no source has neither. So the feature built to say "this index
holds nothing on this" was readable to nobody, and the first version of the row
told a reader the topic recorded it, which would have sent them to a 404.
Migration 0035 carries the two columns on `public_v_quality_register` instead,
which already serves every non-demonstration topic whether published or not.
The sentences are now stated on the row. The publication gate was not touched;
lowering it to surface a sentence would have traded what the gate protects for
the thing it is in the way of.

**And `/sitemap.xml` was refused on the public surface.** The route exists,
builds, was rewritten in phase 23 to describe whichever surface is deployed, and
has a unit suite over every path it emits. None of that reaches the question of
whether the file itself is on the allowlist, and it was not: a crawler fetching
it on the public domain got the not-found page, while `robots.txt` advertises it
as soon as indexing is enabled. `tests/unit/deployment-surface.test.ts` had
`/sitemap.xml` in its list of refused paths, asserted, which is how the omission
survived two phases of sitemap work. A test holds a defect exactly as firmly as
it holds a decision.

**Checked by fetching, not by reasoning.** With `TIDES_SURFACE=public` and the
full library published locally, all 308 URLs the public sitemap advertises were
fetched: every one answered 200. The old paths (`/quality`, `/peptides`,
`/search`) answer 404 on that surface, `/compounds/kpv` answers 404, and
`/research/quality/ph` answers 404 while its absence is stated on the index.

---

## 6 · BASELINE TEST RESULTS

| Run | Date | Result |
|---|---|---|
| lint, typecheck, unit | 7 Dec 2026 | see section 10, recorded on completion |
| lint, typecheck, unit | 9 Dec 2026 | clean; 658 unit tests across 47 files |
| lint, typecheck, unit, combination + seed integration | 9 Dec 2026 | clean; 695 unit tests across 48 files; every combination renders both depths |
| lint, typecheck, unit, migration + quality integration | 9 Dec 2026 | clean; 703 unit tests across 49 files; migration 0033 applies, schema parity holds, quality area seeds and renders |
| lint, typecheck, unit, surface + source integration | 9 Dec 2026 | clean; 709 unit tests across 50 files; migration 0034 applies, no private column reaches a public relation |
| lint, typecheck, unit, protocol library integration, production build | 9 Dec 2026 | clean; 718 unit tests across 51 files; the gated library reads nothing outside its list and no amount at simple depth; both new routes build |
| lint, typecheck, unit, production build | 9 Dec 2026 | clean; 726 unit tests across 52 files; no amount in any of the 166 foundation statements; both foundations routes build |
| lint, typecheck, unit, build, read on the running site | 9 Dec 2026 | clean; 726 unit tests; `/compounds` lists 28 records with 1 profile published, the explorer shows 9 protocols under the gate, search returns 18 records of which 16 open, foundations reads 166 statements |
| lint, typecheck, unit, pulse + packet + record integration, build | 9 Dec 2026 | clean; 728 unit tests across 52 files; 18 trials read across compounds, no amount in any field, publications counted rather than inferred; 162 open questions all stated as research |

Reference figures from the last recorded full run (`UX_REVAMP_PHASE_1_REPORT.md`,
29 September 2026): 455 unit tests across 33 files, 435 integration tests across
37 files in 32 minutes, `qa:publication-integrity` 938 rows with 924 published.

---

## 7 · CONTENT GAPS

Tracked in detail in `docs/V1_CONTENT_COVERAGE.md`. Headline figures at the start
of the build:

- 28 compound records at the start of the build; **32 after phase 8**, and every
  one structurally complete. 10 of the original 28 carried six or fewer claims.
- 220 registered sources; 97 held in full, 95 abstract only, 20 not retrieved,
  4 subscription required, 4 unavailable.
- 19 quality topics recognised, 4 written.
- 1 combination definition for 7 published guides.
- `EXPOSED_COMPOUNDS` contained one slug, `bpc-157`, until phase 22; **31 of 32 now**, with KPV held on B-1.
- Every compound named on a ready guide card now either links to a record or is
  recorded as deliberately unlinked with the reason, in
  `docs/V1_CONTENT_COVERAGE.md`.

### What the research application still holds that the public surface does not

The two experiences share one codebase and one database, and every compound
record, protocol, source, foundation topic, combination and quality topic now
has a route on both. These are the pages that exist only in the research
application. None of them is a record: each is either a page about the index
itself or a second way of reading records that are already public. Listed so the
seam is written down rather than discovered.

| Research path | What it is | Public counterpart |
|---|---|---|
| `/coverage` | What the index holds and does not | partly, in each area's own readouts |
| `/evidence` | Every statement, browsable by evidence class | partly, through search and the compound records |
| `/reference` | Practitioner quick reference across compounds | the per-compound quick reference, from phase 7 |
| `/routes` | Routes of administration compared | the routes section on each compound record |
| `/research` | An overview of the research engine | the home page |
| `/learn/figures`, `/learn/publications` | Figures and publications indexes | none |
| `/quality/sequence-to-vial`, `/quality/certificate-of-analysis` | Two long-form readings of the quality register | the register and its topics |

Methodology, the editorial policy and the corrections record were on this list
and were the three a reader judging whether to trust the index would look for.
They were built on the public surface on 11 December and are in the footer. What
is left is second readings of records that are already reachable, plus
`/coverage` and the two indexes under `/learn`.

---

## 8 · SOURCES

Acquisition queue in `docs/V1_SOURCE_ACQUISITION.md`. The pre-existing queue in
`docs/OWNER_SOURCE_ACQUISITION_QUEUE.md` is its ancestor and is not deleted.

---

## 9 · KNOWN BLOCKERS

| # | Blocker | Owner action needed | Workaround in use |
|---|---|---|---|
| B-1 | KPV card panel conflicts with the only held KPV source on route and frequency | Decide whether the card is wrong, the extract is wrong, or a second source exists | Recorded in `docs/V1_GUIDE_PROTOCOL_RECONCILIATION.md`; neither side changed. Since phase 22 it is also the one reason a record is held back: `HELD_COMPOUNDS` carries the conflict as the KPV record's stated reason, and `/compounds` prints it |
| ~~B-5~~ | **Closed 8 December 2026.** All four now hold a record built from held sources, and the two non-peptides are classed `small_molecule` on their own records, which say so in plain words | None | — |
| B-6 | `patient_visibility` is false on every protocol, so simple mode shows no regimen at all | Confirm or reverse, as `docs/OWNER_DECISIONS.md` §4 asks | Simple mode states the count and the boundary instead of showing an empty section |
| B-2 | No human scientific review has been recorded on any compound | Decide whether owner-authorised publication remains the only route | Records are published and labelled "Human review: not yet", as the 24 September amendment permits |
| B-3 | Research-service URL and liveness unknown | Supply the Railway preview URL | Work proceeds against the local PGlite database |
| B-7 | All 6 editorial syntheses are `unpublished`, so the foundations pages show none | Review and publish them, or say they stay internal. These are the only statements anywhere on the site written in this index's own voice rather than a source's, which is why publishing them is not a build decision | The sections are hidden when empty and the readouts say "none published", rather than claiming the area is complete |
| ~~B-8~~ | **Closed 10 December 2026**, on the owner's instruction that the index is to work as a full research database. 31 of the 32 records are served; the one held record is KPV, and the hold is B-1 rather than caution in general | None | — |
| B-4 | 95 sources at abstract level | Purchase decision, already answered in principle (D-05): sources are obtained when named specifically | Claims are limited to what the abstract supports, and say so |

None of these blocks the build.

---

## 10 · RUN LOG

Append one line per meaningful action. Newest at the bottom.

| Date | Action | Result |
|---|---|---|
| 2026-12-07 | Audit delivered (`docs/TIDES_UNIFICATION_AUDIT.md`) | One application, two surfaces, migration mechanism already live |
| 2026-12-08 | Phase 8: thymosin alpha-1 safety extracted from the held LaValle copy, pp. 148-149 | Record reaches COMPLETE; nothing invented |
| 2026-12-08 | Phase 8: four new compound records built from held sources | Tirzepatide, SS-31, 5-Amino-1MQ, NAD+; blocker B-5 closed |
| 2026-12-09 | Phase 8: amounts moved out of claim text after the patient-boundary test refused them | 658 unit tests pass; `qa:v1-coverage` shows every record COMPLETE and no unexplained orphan |
| 2026-12-09 | Phase 10: six combination records registered, subtitle rule derived from the packets | 7 combinations, each resting on a held report of its own members |
| 2026-12-09 | Phase 10: `/combinations/[slug]` on the public surface, exposure passed into the reading | Nothing reachable at the current exposure, asserted; 695 unit tests pass |
| 2026-12-09 | Phase 10: integration run caught two unseedable phase 8 gaps | Both completed; `packetGapSchema` now checks the pairing on parse |
| 2026-12-09 | Phase 11: mass spectrometry, GMP and administration topics built from held usable sources | 16 of 21 quality topics carry statements, up from 13 |
| 2026-12-09 | Phase 11: migration 0033, a quality topic records its own absence | The other 5 name what is missing and what would close it; none is unexplained |
| 2026-12-09 | Phase 12: migration 0034 publishes what the index holds of each source | 97 held, 95 abstracts, 20 unfetched, 8 unobtainable, stated on every row |
| 2026-12-09 | Phase 12: the register narrows by text, kind and hold state | One vocabulary in `src/domain/sources/access.ts`; counts derived from the rows |
| 2026-12-09 | Phase 13: search on the public surface, over what it can serve | A result it cannot open stays and says why; quality topics deliberately out of scope until phase 22 |
| 2026-12-09 | Phase 14: the protocol explorer, gated in the query | Records, facets and totals all describe what the page can show |
| 2026-12-09 | Phase 15: foundations on the public surface, 10 topics | Source statement, synthesis and open question kept visibly apart |
| 2026-12-09 | Phase 16: a compound index, and a navigation that is the product | 28 records listed with true counts; 5 real pages in the chrome |
| 2026-12-09 | Phase 17: the home page says what is open, and links it | "Taking shape" gone; what is next is only what is genuinely next |
| 2026-12-09 | Retatrutide registry read again: nine TRIUMPH trials, 8,757 participants | 5 trials to 14; two new gaps on what four completed phase 3 trials have not reported |
| 2026-12-09 | Phase 18: the research pulse | 18 registered trials and 162 open questions, neither of which had anywhere to be read |
| 2026-12-09 | Phase 19: measured the running site at phone width | No overflow, no contrast failure, one h1 per page; chip target and skip link fixed |
| 2026-12-09 | Phases 20-21: ran every QA harness and regenerated every report | 247 locators resolved, 0 failed; a stale generated finding made self-deriving; 88 records published through the gates |
| 2026-12-09 | Phases 23-24: read the sitemap and every showcase link against the surface | The sitemap described the research application; on the public service all but one of its URLs were refusals |
| 2026-12-07 | Phase 0 preflight | Superset confirmed; trunk consolidated to `main`; debris removed |
| 2026-12-10 | Full suite run in five shards after the single-process run exhausted memory | 94 files, 1,189 tests, all passed; the fault is Windows WASM teardown, not the tests |
| 2026-12-10 | Phase 22: exposure widened to 31 of 32 records on the owner's instruction | KPV held on B-1, with its own stated reason; three snapshot cases rewritten as properties |
| 2026-12-11 | Phase 22b: the quality area built on the public surface, 21 topics | Reading map moved to the domain; the 11 topics the map does not reach now listed |
| 2026-12-11 | Migration 0035: the register states a recorded absence | The 5 topics holding no statement say what is missing and what would close it, without being published |
| 2026-12-11 | `/sitemap.xml` was refused by the public allowlist; a test asserted the refusal | Fixed; all 308 public URLs fetched and answering 200 |
| 2026-12-11 | Phase 22c: methodology, editorial policy and corrections built on the public surface | In the footer, links rewritten for this surface; `formatDate` moved to the domain |
| 2026-12-11 | Crawled the public surface from the home page | 320 internal paths reached, every one 200; nothing advertised is unreachable |
| 2026-12-12 | Fourteen `V1:` commits pushed to `origin/main` | `66796bb..65bb1f7`; the public exposure list now ships with the code |
| 2026-12-12 | Left a local public-surface service running for the owner to inspect | A corrupt `.next` cache had every route answering 500; cleared, 311 sitemap URLs serving again |

---

## 11 · LEFT RUNNING FOR THE OWNER

Two local services were left up on the build machine on 12 December so the owner
can read the public surface as a visitor sees it, without running anything.
They are development servers on loopback addresses. They hold no production
data, nothing reaches them from outside this machine, and either can be closed
at any time with no consequence.

| What | Address | Started by |
|---|---|---|
| Database, PGlite in process | `postgres://postgres:postgres@127.0.0.1:5433/postgres` | `npm run db:dev` |
| The public service | `http://localhost:3000` | `TIDES_SURFACE=public npm run dev` |

`TIDES_SURFACE=public` is the point. It is the surface a visitor would get, so
the three gates are all live: the path allowlist refuses the research
application, `EXPOSED_COMPOUNDS` decides which records exist, and the database
publish gates decide what is in them. The research application is not reachable
from this service, by design. To read it instead, stop this server and start one
without the variable.

### What is worth looking at

| Path | What it should show |
|---|---|
| `/compounds` | 31 of 32 profiles open, and a stated reason for the one that is not |
| `/compounds/kpv` | 404. Held under B-1. The reason prints on the index row above |
| `/compounds/tirzepatide` | A complete record: protocols by source, evidence, routes, quality, combinations |
| `/research/quality` | 21 topics, 16 carrying statements, and 5 that say what is missing |
| `/research/quality/ph` | 404 by design. That topic has no source, so it cannot be published. Its absence is stated on the index, not behind a link |
| `/research/protocols` | Every source-reported protocol, filterable, never averaged |
| `/research/search` | One field over compounds, statements, protocols, quality topics and sources |
| `/research/methodology` | How a statement reaches a page, and the four things kept apart |
| `/guides/recovery-protocol` | A guide card with the research records behind it |
| `/sitemap.xml` | 311 URLs. Every one answers 200 |
| `/quality`, `/peptides`, `/search` | 404. Old paths, refused on this surface |

### Five things to decide

Nothing below is a defect. Each is a judgement that belongs to the owner, and
each is visible to a reader right now. The first four are the open blockers in
section 9 that a visitor can see for themselves; the fifth is a source finding
recorded in the reconciliation report.

1. **B-7** Six editorial syntheses are unpublished. They are the only statements
   on the site written in this index's own voice. Everything a visitor currently
   reads is attributed to a source.
2. **B-2** No record carries a human scientific review. Every reading says
   "Human review: not yet", which is honest and is also what a clinician will
   look for first.
3. **B-1** KPV. The Recovery card prints 500 mcg subcutaneously once daily; the
   one source held says 500 mcg orally, twice daily. The amount agrees, the
   route and frequency do not. Either a second source settles it or the card is
   corrected; until then the record stays shut.
4. **B-6** `patient_visibility` is false on every protocol, so the simple
   reading shows no regimen at all. It states the count and the boundary
   instead of showing an empty section, which is honest but is not what the
   simple reading was for.
5. The Campbell cheat sheet's NAD+ row is internally inconsistent by about
   1.7 times. The sheet is a held source, not a published statement, so nothing
   on the site repeats the error, but the row cannot be read into a claim as it
   stands.

One more is not a decision but is waiting: TRIUMPH-4 posted registry results on
9 December. They are held and have not been read into any claim.

### If the service is not answering

Every route returning 500, including the paths that should 404, means the build
cache is corrupt rather than the code being wrong. The signature is
`Can't resolve '@vercel/turbopack-next/internal/font/google/font'`, which looks
like a failed font download and is not one. Stop the server, delete `.next`,
start it again. This happened once on 12 December after a long test run held the
machine at its memory limit, and clearing the cache was the whole fix.

