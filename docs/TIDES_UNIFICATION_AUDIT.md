# TIDES UNIFICATION AUDIT AND MERGER ROADMAP

Date: 7 December 2026
Author: Solution Architect
Scope: read-only audit. No code was changed, no database was touched, no branch was merged, nothing was deployed.
Baseline inspected: `public-holding-experience` at `098cd81`, `phase-a-foundation` at `23c1f19`, and the live site at https://thetidesindex.com.

---

## 1. EXECUTIVE SUMMARY

### 1.1 The central finding

**There are not two products. There is one application with two faces, and the bridge between them is already built and already live.**

The brief describes a polished public site and a separate research platform that need to be merged. That is not what the repository contains. It contains:

- one Next.js application,
- one Drizzle schema over one Postgres,
- one query layer (`src/server/public/queries.ts`, 74 KB) that both faces read through,
- two route groups in the same `src/app` tree: `(showcase)` for the public experience and `(public)` for the research application,
- one environment variable, `TIDES_SURFACE`, and one path allowlist, `src/domain/publishing/surface.ts`, that decide which of the two a given deployment serves,
- two Railway services built from two branches of the same repository, pointed at the same database.

The merger question is therefore not "how do we combine two codebases". It is "how fast do we widen the gate, and what do we redesign on the way through".

### 1.2 The bridge already works

The live public site is serving a research page today. `https://thetidesindex.com/compounds/bpc-157` renders the BPC-157 record from the production database, in the showcase visual language, with:

- a Simple / Practitioner reading-depth switch,
- live counts of sources and human-evidence findings,
- an honest "Human review: Not yet / Source-linked, unreviewed" badge,
- a mechanism cascade whose every step carries the record key it was taken from,
- findings grouped by evidence class with collapsible source drawers,
- a protocols section that says protocols are shown in the practitioner view and never averaged,
- safety and open questions.

That page is gated by exactly one line:

```ts
// src/server/public/guide-research.ts
export const EXPOSED_COMPOUNDS: ReadonlySet<string> = new Set(['bpc-157']);
```

**The entire migration path is: add slugs to that set, as each compound earns it, and port the research surfaces the profile does not yet carry.** Everything else is presentation work, content work, and consolidation hygiene.

### 1.3 What is actually holding the product back

Not architecture. Three things, in order:

1. **Evidence depth.** Of 28 compounds, 10 carry six or fewer claims. Of 220 registered sources, 95 are held at abstract level only and 20 have not been retrieved at all. BPC-157, the one compound exposed publicly, has 19 claims and 9 protocols. The gap between it and Kisspeptin (3 claims, 1 protocol) is the real product gap.
2. **The best research surfaces are not on the public face.** The grouped protocol comparison (`src/domain/presentation/protocol-comparison.ts` plus a 763-line component), the combination/stack page, routes, quality and trials all exist, are tested, and are only reachable on the research service. The showcase compound profile is a leaner 587-line composition that does not yet use any of them.
3. **The newest work is undocumented.** The twelve commits that created the public surface produced one document, `PUBLIC_DEPLOYMENT.md`, and it is already out of date: it says the main domain is attached to neither service. The domain is live on the public service. Seventy-odd reports describe the research platform in detail; almost nothing describes the thing a visitor actually sees.

### 1.4 Recommended direction, in one paragraph

Collapse to one branch and one deployment configuration, keep `TIDES_SURFACE` as the exposure control rather than branch divergence, and treat `/compounds/<slug>` as the single canonical compound page for the whole product. Port the protocol comparison, the combination page and the quality explainers into the showcase language one surface at a time, each behind its own exposure gate. Retire the `(public)` route group's chrome and home page progressively as each of its surfaces is replaced, keeping `/admin` and the editorial surfaces exactly as they are. Spend the research effort on depth for the compounds named by the seven published guides, not on new compounds.

---

## 2. CURRENT STATE MAP

### 2.1 Branch and deployment topology

| | Public production | Research / editorial |
|---|---|---|
| Branch | `public-holding-experience` (69 commits) | `phase-a-foundation` (57 commits) |
| Relationship | strict superset: contains every `phase-a-foundation` commit plus 12 | ancestor; nothing on it is missing from public |
| `TIDES_SURFACE` | `public` | unset (`research`) |
| Domain | thetidesindex.com, live and verified | Railway preview domain |
| Serves | `/`, `/guides/<slug>`, `/compounds/<slug>`, robots, icons, hero assets | everything, including `/admin` |
| Database | shared Railway Postgres (read is enough) | same |
| Indexing | `noindex, nofollow`; robots disallows all | same |

`main` holds a single commit, the September handoff import. `origin/HEAD` still points at `phase-a-foundation`. Neither reflects reality.

Two untracked folders sit in the working tree: `Documents and Presentations/English Cards/` (6 PNGs) and `Spanish Cards/` (7 PNGs). The Spanish set has no counterpart anywhere in the codebase.

### 2.2 How the gate works

```
request → src/proxy.ts
            ├─ TIDES_SURFACE=public?
            │     ├─ isPublicSurfacePath(path)?  → serve
            │     └─ otherwise                   → rewrite to /not-in-index → branded 404
            └─ research: Supabase session refresh, /admin redirect if unauthenticated
```

`/compounds/<slug>` passes the path allowlist, then meets two further gates in the route itself: `isExposedCompound(slug)`, which is editorial, and `getPeptidePage(slug, mode)`, which reads only `public_v_*` views and therefore cannot return an unpublished record however the URL is typed. That is a sound design: the allowlist decides which shapes of URL exist, the exposure list decides which records are ready, and the database decides what is publishable at all.

### 2.3 Public Tides today, assessed

**Home page.** Three-stage WebGL hero (peptide structure, receptor signalling, system response) over a human figure, an "INDEPENDENT PEPTIDE SCIENCE" eyebrow, the headline "Peptide research, made understandable", two calls to action, then a live telemetry band reading 28 compounds, 220 research sources, 924 evidence records, 113 reported protocols straight from the database. Below: the guide library with one featured guide and six cards, a "What Tides is building" section, a research-platform teaser, a quality section with a drawn chromatogram, and a "what's next" block.

| Dimension | Assessment |
|---|---|
| Visual language | Strong. Premium biotech, dimensional, dark, no ocean clichés, no vendor or bodybuilding signals. On brief. |
| Information hierarchy | Good. Guides first, depth promised second, quality third. A visitor is never asked to understand the evidence model before seeing something useful. |
| Copy | Good. Plain, confident, qualified where it must be. The guide disclaimer is present and proportionate. |
| Mobile | Works. 375 px renders the hero correctly and the library stacks cleanly. |
| Performance | The one real defect. The hero is black for roughly four seconds on a cold mobile load before the figure resolves. First impression is an empty dark screen. |
| Brand identity | Consistent logo, type and palette throughout. The old research chrome's wavy rule is not present here. |
| Honesty | The telemetry band is read live and fails closed: if the database is unreachable the band is omitted and the page still answers 200. Good engineering. |

**Protocol library.** Seven guides, all `state: 'ready'`, each owner-supplied artwork at 3200x4141. The register (`src/domain/showcase/protocol-guides.ts`) deliberately carries no dose fields. Amounts live in the artwork as the owner prepared them and are never retyped. That is the right call and should be preserved verbatim.

**Guide page.** Artwork with view-full-size and save-image, then "The research behind this guide": one card per compound with live counts (`13 sources · 2 human-evidence findings · 9 reported protocols`) and a "View research →" link that appears only for exposed compounds. Compounds are matched by slug, never by printed name, specifically so that "TB-500" cannot resolve to Thymosin beta-4. This is the merger pattern working, and it is already good.

**Compound profile.** Described in 1.2. The strongest single page in the product.

### 2.4 Research Tides today, assessed

Twenty-four routes under `(public)`, twelve admin routes, three development review-packet routes.

| Surface | Route | State |
|---|---|---|
| Research home | `/reference` | Was the home page until the showcase took `/`. Still good, now orphaned. |
| Compound register | `/peptides` | 28 records, list view |
| Compound record | `/peptides/[slug]` | Two layouts behind `EXPERIENCE_SLUGS = {'bpc-157'}`: the research-first prototype for BPC-157, the original record layout for the other 27 |
| Combination | `/protocols/stacks/[slug]` | One definition, `bpc-157-tb-500`. Excellent, not public. |
| Protocol library | `/protocols` | Cross-compound protocol index |
| Evidence taxonomy | `/evidence` | How the evidence model works |
| Quality | `/quality`, `/quality/[slug]`, plus `certificate-of-analysis` and `sequence-to-vial` | 19 topics, 4 written |
| Sources | `/sources`, `/sources/[key]` | 220-record register with locators |
| Learn | `/learn`, `/learn/[slug]`, `/learn/figures`, `/learn/publications` | Patient journey |
| Search | `/search` | Postgres full-text plus trigram, filtered by entity type and evidence class |
| Method and transparency | `/methodology`, `/editorial-policy`, `/routes`, `/coverage`, `/corrections` | Complete |
| Admin | `/admin/**` | Sources, peptides, claims, protocols, quality topics, review queue, staff, sign-in |
| Reviewer packets | `/dev/review-packet/[slug]` and `/export`, `/bundle` | Development-only, double-gated |

**The diagnosis in the brief is correct but was already acted on.** `docs/UX_REVAMP_PHASE_1_REPORT.md` and `1D` record exactly the problem: pages that opened with review state and nomenclature, regulatory status as the first thing a reader met, and copy that described the index's own machinery ("held records", "identifiable sources", "this page never merges them"). Phase 1 reordered the compound page so regulatory status is thirteenth. Phase 1D rewrote the voice. Both were applied to one compound and one stack page and never rolled out.

So the "too regulatory" frontend is not a monolith to be discarded. It is:

- 27 compound pages still on the old record layout,
- the global `(public)` chrome, including a wavy rule under the wordmark that the Phase 1 report explicitly flagged for removal,
- everything else, which was redesigned and is good.

### 2.5 What is valuable backend versus outdated frontend

| Layer | Verdict |
|---|---|
| Schema, migrations, gates, triggers, views | Keep entirely. Best asset in the project. |
| Query layer (`src/server/public/*`) | Keep entirely. Already shared by both faces. |
| Domain logic (comparison, attribution, dose suppression, evidence counting) | Keep entirely. Tested, and the tests encode the editorial rules. |
| Showcase presentation (`src/components/showcase/*`) | Keep and extend. This is the target language. |
| Research-first prototypes (`compound-experience.tsx`, `stack-experience.tsx`, `protocol-comparison.tsx`) | Keep the logic and the section order. Re-skin the presentation. |
| Original record layout (the non-prototype branch of `/peptides/[slug]`) | Retire once every compound has a showcase profile. |
| `(public)` global chrome and `/reference` home | Retire progressively. |
| Admin and review surfaces | Keep as they are. They are internal, density is correct for them, and nothing about the public merger touches them. |

---

## 3. ASSET AND CAPABILITY INVENTORY

### 3.1 Code

| | Count |
|---|---|
| TypeScript / TSX lines in `src` and `db` | 63,153 |
| Migrations | 33 (`0000` to `0032`) |
| Tables | 47 |
| Public views (`public_v_*`) | 45 |
| Database functions | 48 |
| Triggers | 67 |
| Row-level security policies | 23 |
| Test files | 70 (34 unit, 36 integration) |
| Last recorded suite results | 455 unit tests, 435 integration tests, 32 minutes |

### 3.2 Content and evidence

| | Count |
|---|---|
| Compound records | 28 |
| Compound-level claims | 223 |
| Reported protocols | 113 |
| Evidence records (live telemetry) | 924 |
| Registered sources | 220 |
| Source PDFs held locally | 35 |
| Private source snapshots (text and XML) | 196 |
| Quality topics | 19 recognised, 4 written |
| Protocol guides published | 7 |
| Combination (stack) definitions | 1 |
| Books with written content | 2 of 5 (Peptide Quality, Understanding Peptides skeleton) |

### 3.3 Source register health

| Access status | Count | Share |
|---|---|---|
| `held` (full text in hand) | 97 | 44% |
| `abstract_held` | 95 | 43% |
| `public_not_yet_retrieved` | 20 | 9% |
| `subscription_required` | 4 | 2% |
| `unavailable` | 4 | 2% |

| QC status | Count |
|---|---|
| `usable` | 184 |
| `pending` | 28 |
| `replace` | 7 |
| `incomplete` | 1 |

| Source type | Count |
|---|---|
| Primary journal article | 96 |
| Systematic review / meta-analysis | 46 |
| Expert interview | 24 |
| Academic textbook | 11 |
| Clinical trial registry | 10 |
| Other | 8 |
| Compendial standard | 7 |
| Regulatory guidance | 7 |
| Practitioner handbook | 5 |
| Regulatory label | 2 |
| Academic methods reference | 2 |
| Conference presentation | 2 |

Only 39 of 220 sources have had their title page verified. 188 of 220 are bibliographically verified.

### 3.4 Compound record depth

Sorted thinnest first. Claims and protocols are compound-scoped seed records.

| Compound | Claims | Protocols |
|---|---|---|
| Kisspeptin | 3 | 1 |
| VIP | 3 | 1 |
| Thymosin alpha-1 | 3 | 2 |
| DSIP | 4 | 1 |
| Semaglutide | 4 | 2 |
| Sermorelin | 5 | 1 |
| Modified GRF (1-29) | 5 | 7 |
| KPV | 6 | 1 |
| PT-141 | 6 | 2 |
| TB-500 (Ac-LKKTETQ) | 6 | 4 |
| ARA-290 | 7 | 1 |
| MOTS-c | 7 | 8 |
| LL-37 | 8 | 2 |
| Larazotide | 8 | 2 |
| MGF | 8 | 3 |
| Selank | 8 | 7 |
| CJC-1295 | 8 | 7 |
| Semax | 8 | 8 |
| PNC-27 | 9 | 1 |
| Epitalon | 9 | 2 |
| Thymulin | 10 | 2 |
| AOD-9604 | 10 | 3 |
| Thymosin beta-4 | 10 | 7 |
| GHK-Cu | 10 | 10 |
| Ipamorelin | 11 | 10 |
| Tesamorelin | 13 | 3 |
| Retatrutide | 15 | 6 |
| BPC-157 | 19 | 9 |

`docs/LOCKED_DECISIONS.md` already records the owner position from 26 September: fifteen of the twenty-eight rest on a single source, and all fifteen rest on the same one. Generic compound expansion is paused. That decision is still correct and this audit does not propose reversing it.

### 3.5 Tooling already built

Worth knowing about before anything is proposed, because several roadmap items are already solved:

| Command | What it does |
|---|---|
| `npm run tides` | Starts PGlite Postgres, migrates, seeds, serves. Ten seconds after first run. |
| `npm run verify` | lint, typecheck, test, build |
| `npm run qa:production` | Refuses a database unfit to serve the public (demonstration records, fabricated approval, unearned review dates) |
| `npm run qa:publication-integrity` | Compares across a re-seed; exists because a routine seed once removed 275 published records |
| `npm run qa:doses` | Scans every patient payload for dose-shaped strings |
| `npm run evidence:locators` | Re-resolves every recorded locator against the held file |
| `npm run sheets` | Generates a practitioner reference sheet PDF per compound, from the database |
| `npm run pdf` | Builds the Peptide Quality publication, 12 pages, vector figures |
| `npm run sources:*` | Verify, audit, coverage, compound coverage, register official sources |
| `npm run shots:*`, `npm run review:owner` | Screenshot and owner-review harnesses |

**The practitioner quick reference described in the brief already exists as `npm run sheets`.** It reads the database through the preview path, prints the record's version and whether a person has reviewed it, and refuses to become a second place the content lives. It is a PDF, not a web surface. Turning it into a web surface is presentation work over an existing generator, not a new system.

---

## 4. DATA AND RESEARCH ARCHITECTURE REVIEW

### 4.1 Verdict

**This is the strongest part of the project by a wide margin, and it is materially more advanced than any visible surface suggests.** It should not be rebuilt, refactored for elegance, or simplified to make presentation easier.

### 4.2 The four dimensions, kept apart

The platform never collapses source type, evidence type, review state and regulatory status. This is enforced structurally, not by convention:

- `source_types` and `evidence_types` are reference tables, not enums, because evidence type carries an `evidence_class` used for human / preclinical / reference-opinion filtering.
- `review_state` (9 values) records how far a person has checked a record.
- `publication_state_value` (4 values) records whether it is public.
- These were one ladder until migration `0029` separated them, because "scientifically reviewed but unpublished" and "published but flagged for update" cannot both be expressed by one column.
- `regulatory_status_value` is a structured record with jurisdiction, authority, source and `checked_at`.

### 4.3 Enforcement is in the database

Not in prompts, not in components. Named gate functions per entity: `tides_claim_publish_gate`, `tides_protocol_publish_gate`, `tides_peptide_publish_gate`, `tides_peptide_route_publish_gate`, `tides_quality_topic_publish_gate`, `tides_regulatory_status_publish_gate`, `editorial_syntheses_publish_gate`. Provenance guards (`tides_guard_claim_provenance`, `tides_guard_protocol_provenance`) check at commit, so a two-statement insert cannot slip through. `tides_has_approved_review` requires `review_performer = 'human'`, which is how LOCKED_DECISIONS #20 survives contact with automation.

Patient-mode dose suppression is at the data boundary: `public_v_protocol_simple` returns nothing because every protocol carries `patient_visibility = false`. A component cannot leak what the query never returns. `npm run qa:doses` then scans the rendered payloads as a second line.

### 4.4 Modelling decisions that are unusually good

These are the things a competitor would not think to build, and they are the differentiation:

- **`primary_trace_state`** distinguishes "nobody has looked" from "read in full and the primary source does not support the claim". A boolean could not.
- **`disagreement_resolution`** is separate from `disagreement_explanation`. One names the axis the sources differ on, the other records whether anyone has since established why. Added after five apparent contradictions on the tesamorelin record turned out to be four non-contradictions.
- **`evidence_gap_type`** (15 values) makes absence queryable, and separates "no current reviewed evidence in this library" from any claim that something is absent from the world.
- **`alias_type: 'related_but_distinct'`** exists for the TB-500 / Thymosin beta-4 problem, and alias resolution in search refuses to treat it as a synonym.
- **`attributeNames()`** refuses to attribute a name owned by more than one compound, and carries the ambiguity to the reader instead. This caught a real error: the only human record on the combination page would otherwise have been attributed to the wrong compound.
- **`certificate_type`, `tested_material_scope`, `chain_linkage_state`, `certificate_authenticity_state`** encode that a COA is not one kind of document, that an API result is not a finished-vial result, and that a stated lot number is a claim by its issuer rather than a demonstrated chain. There is deliberately no state meaning "looks genuine".
- **`compareProtocols()`** compares within a kind of record and never across kinds, after an early version pooled three human studies with five practitioner handbooks and manufactured a disagreement nobody asserted.

### 4.5 Weaknesses

| Weakness | Severity | Note |
|---|---|---|
| `supabase/` contains only a README | Low | Auth is wired through `@supabase/ssr` in the proxy; the directory is vestigial |
| ~~No `evidence_gaps` rows in compound seed files~~ | **Corrected 7 Dec 2026** | Wrong when written. Every compound packet carries a `notYetSupported` array that the seeder writes to `evidence_gaps`, typed by `evidence_gap_type`, with a statement, a why, and what would resolve it. BPC-157 has 19. Every one of the 28 records has at least three. |
| `analytical_characterisation` classed as preclinical | Medium | D-03 in `OWNER_DECISIONS_REQUIRED.md`. A fourth evidence class would be more accurate and touches every filter. |
| Route taxonomy missing `intraperitoneal` and `ophthalmic` | Low | D-04. Rat IP dosing is currently recorded under `intramuscular`. Cheap to fix, visible on `/routes`. |
| Search indexes published records only | Medium | D-02. Correct rule. It means search looks empty while the exposure list holds one compound. |
| `main` branch is a fossil | Low | Hygiene, but it misleads anyone new to the repository. |

None of these is structural. All are decisions logged honestly and awaiting an owner answer.

---

## 5. UX AND PRODUCT REVIEW

### 5.1 The progressive-disclosure ladder that should exist

```
HOME                     what Tides is, and one thing worth clicking
  └─ PROTOCOL GUIDES     the visual cards, saved and shared
       └─ GUIDE PAGE     the artwork, plus the compounds it names
            └─ COMPOUND PROFILE   what it is, evidence, mechanism, findings, protocols, uncertainty
                 ├─ PROTOCOL COMPARISON   how named sources differ, field by field
                 ├─ COMBINATION PAGE      why these are discussed together, and what is not known
                 ├─ SOURCE RECORD         the exact locator, the study, the funding, the trace state
                 └─ QUALITY               what the material in the vial is, and what a certificate proves
       └─ SEARCH / EXPLORER    for people who did not arrive through a guide
```

Four of those eight surfaces exist in finished form today. Two exist on the research service only. Two (explorer, quality-in-showcase-language) do not exist.

### 5.2 The compound page: what it has and what it is missing

The showcase `CompoundProfile` has seven sections: what it is, the evidence, mechanism, findings, reported protocols, safety and open questions, context. Against the thirteen-step flow in the brief:

| Brief step | Present in showcase profile | Available elsewhere |
|---|---|---|
| 1. What is it | Yes | |
| 2. Why researchers are interested | Partly, inside "what it is" | `research-interests.ts` |
| 3. Key research areas | No | `domain/research/categories.ts` |
| 4. How it may work | Yes, mechanism cascade | |
| 5. Evidence snapshot (human / preclinical / practitioner) | Yes, as counts | |
| 6. Reported protocols | Yes, practitioner view only | |
| 7. Compare practitioner approaches | **No** | `protocol-comparison.ts` + 763-line component, tested |
| 8. Studies / reported regimens | Partly | `trials.ts`, `public_v_clinical_trials` |
| 9. Stacks and combinations | **No** | `stacks.ts`, `stack-experience.tsx`, one definition |
| 10. Routes and administration | **No** | `routes-and-context.tsx`, `public_v_peptide_routes` |
| 11. Safety and unknowns | Yes | |
| 12. Quality and handling | **No** | 4 written quality topics, full certificate model |
| 13. Regulatory and sport context | **No** | `public_v_regulatory_statuses`, date-stamped |
| 14. References and full evidence | Yes, as collapsible source drawers | |

Six of fourteen are missing from the public profile and five of those six already exist as working, tested code on the research service. **This is the single highest-leverage body of work in the project.**

### 5.3 Protocols: the strongest unexploited surface

The comparison already produces the right sentences. From the Phase 1 report, on BPC-157:

> **Records of people**: 3 human records report 3 different route values.
> **Sources reporting their own practice**: 6 reporting sources report 2 different route values.
> Nothing. No field of a reported regimen is stated the same way by every record of either kind.
> None of the 6 reporting sources states a measured outcome.
> No source reports how its regimen was arrived at.

That last line is always present because it is always true. These are better than anything a competitor publishes, and no visitor to thetidesindex.com can see them.

The source-basis versus evidence-context distinction the brief insists on is already structural: `protocol_sources.source_role` is `original | secondary_reference | commentary`, and `isHumanEvidence` is carried on the protocol shape from `public_v_evidence_types.is_human_evidence`. Nothing needs inventing. It needs rendering.

### 5.4 Citations

Already solved in the right way. `SourceDrawer` is a closed `<details>` labelled "Sources (13)", with the count always visible because "rests on thirteen sources" and "rests on one" are different statements. Full citation, authors, year, source type, exact locator, printed page and file page sit inside. No walls of quotation in the reading flow.

The one refinement worth making: on the showcase profile the drawers are per-section, which is correct, but there is no page-level references section and no way to jump from a citation to the source record at `/sources/<key>`. That route is not on the public allowlist.

### 5.5 Patient versus practitioner

The boundary is correct and enforced in the query, not the component. What is missing is **signposting**: the reading-depth switch on the compound profile says "Plain language, no amounts" but a patient arriving from a guide has no patient-shaped entry point on the public surface. `/learn` and the learning journey exist and are research-service only.

### 5.6 Defects observed on the live site

| | Severity | Note |
|---|---|---|
| Hero renders black for ~4 s on cold mobile load | Medium | First impression is an empty screen. Needs a poster frame or a static first paint behind the WebGL stage. |
| No `/sources` on the public surface | Medium | Citations name a source and cannot link to it. |
| Search is absent from the public surface | Medium | Correct for a holding page, wrong for a research platform. |
| Guide artwork is 3200x4141 PNG-class assets | Low | WebP is used; check transfer size on mobile. |
| Spanish card set exists but is nowhere in the product | Low | Product decision, not a defect. |

---

## 6. MERGER OPTIONS

Three were considered. All three keep one database and one query layer; they differ in how the two faces are separated.

### Option A. One branch, one codebase, surface-gated deployments

Collapse `public-holding-experience` into a single trunk. Keep two Railway services, both built from trunk, distinguished only by `TIDES_SURFACE`. Widen `isPublicSurfacePath` and `EXPOSED_COMPOUNDS` as surfaces and compounds are ready.

| Pros | Cons |
|---|---|
| One place to fix anything; no cherry-picking | A mistake in the allowlist exposes a research page on the public domain |
| The gate is already written and already tested (`tests/unit/deployment-surface.test.ts`) | Requires discipline about what "ready" means |
| Rollback is removing a slug or a regex, not a revert | Public and research releases become coupled unless a release flag is added |
| Matches how the compound profile already works | |

### Option B. Keep two branches, shared database (status quo, formalised)

Leave the branches apart. Port work from research to public by cherry-pick. Document the process.

| Pros | Cons |
|---|---|
| Public domain cannot accidentally serve a research page | Twelve commits of divergence already; it grows |
| Research work cannot destabilise the live site | Every merged surface is a manual port, twice-tested |
| | Two branches of a 63,000-line codebase with one engineer is a known failure mode |
| | `main` is already a fossil because nobody maintains three branches |

### Option C. Split into packages (monorepo): `@tides/data`, `@tides/public`, `@tides/research`

Extract the schema, query layer and domain logic into a shared package; two Next.js applications consume it.

| Pros | Cons |
|---|---|
| Hard boundary: the public app physically cannot import an admin surface | Weeks of refactoring that produce no user-visible value |
| Independent deploy cadence, independent bundles | The boundary that matters (which records are public) is already in the database, not in the module graph |
| Cleanest story if a third surface ever appears (API, mobile) | Build tooling cost on a project with one engineer |
| | The showcase profile's whole value is that it reuses `getPeptidePage` directly |

---

## 7. RECOMMENDED TARGET ARCHITECTURE

### 7.1 Recommendation: Option A, with one addition

**One repository, one trunk, one Next.js application, one Postgres, two deployment surfaces controlled by `TIDES_SURFACE`, and three independent exposure gates.**

```
                    ┌─────────────────────────────────────┐
                    │   Railway Postgres (single source)  │
                    │   47 tables · 45 public_v_* views   │
                    │   publish gates · RLS · revisions   │
                    └──────────────┬──────────────────────┘
                                   │  public_v_* only
                    ┌──────────────┴──────────────────────┐
                    │   src/server/public/*  (query layer) │
                    │   src/domain/*         (rules)       │
                    └──────┬───────────────────────┬───────┘
                           │                       │
              ┌────────────┴───────────┐  ┌────────┴──────────────┐
              │  (showcase) surface    │  │  (public) + /admin    │
              │  TIDES_SURFACE=public  │  │  TIDES_SURFACE unset  │
              │  thetidesindex.com     │  │  Railway preview URL  │
              └────────────────────────┘  └───────────────────────┘
```

### 7.2 The three gates, and what each is for

| Gate | Lives in | Answers | Changed by |
|---|---|---|---|
| Path allowlist | `src/domain/publishing/surface.ts` | Does this shape of URL exist on the public domain | Engineering, when a surface is ported |
| Exposure list | `src/server/public/guide-research.ts` | Is this record ready to be shown to the public | Editorial, one compound at a time |
| Publish gates and RLS | Postgres | Is this record publishable at all | Review workflow, never by code |

Keeping these three separate is the architectural decision worth writing down. It means a design change cannot publish a record, an editorial decision cannot bypass provenance, and a database state cannot create a URL.

### 7.3 Why not Option C

The public compound profile's entire value is that it calls `getPeptidePage(slug, mode)` directly, the same function the research page calls, so the two can never disagree about what a record says. A package split adds a boundary where the real boundary already is: the `public_v_*` views. Revisit only if a public API or a native client appears.

### 7.4 Decisions to record as ADRs

1. One trunk, surface-gated. (Supersedes "two branches, never merged" in `PUBLIC_DEPLOYMENT.md`.)
2. `/compounds/<slug>` is the canonical compound URL for the whole product. `/peptides/<slug>` becomes an internal and editorial route and eventually a redirect.
3. Three independent gates, as above.
4. Protocol guide artwork is never parsed, retyped or reconciled against the database. The guide register carries presentation metadata only, and the database is the authority for everything else.

---

## 8. CONTENT AND RESEARCH GAPS

Ranked by effect on the product.

### 8.1 Depth on the compounds the guides already name

The seven published guides name 22 distinct compounds. Several have records thinner than the guide implies:

| Named in a guide | Claims | Protocols | Register slug |
|---|---|---|---|
| KPV (Recovery) | 6 | 1 | `kpv` |
| TB-500 (Recovery) | 6 | 4 | `tb-500` |
| DSIP (Sleep) | 4 | 1 | `dsip` |
| Sermorelin (GH-axis) | 5 | 1 | `sermorelin` |
| Thymosin alpha-1 (GH-axis) | 3 | 2 | `thymosin-alpha-1` |
| PT-141 (Sexual) | 6 | 2 | `pt-141` |
| Epitalon (Sleep) | 9 | 2 | `epitalon` |

**A reader who opens the Sleep guide and clicks through to DSIP should not find four claims.** Depth here is worth more than any new compound.

### 8.2 Compounds named on guides with no register record at all

`Tirzepatide`, `SS-31`, `NAD+`, `5-Amino-1MQ`, `Kisspeptin-10` (distinct from the `kisspeptin` record), `CJC-1295 (no DAC)` as a form distinct from `cjc-1295`. The guide register already handles this correctly: a name with no slug simply does not become a link. But the Cellular Energy guide names four compounds and can link to one.

### 8.3 Source acquisition

95 sources at abstract level and 20 not retrieved. `docs/OWNER_SOURCE_ACQUISITION_QUEUE.md` already names the targets, headed by full texts for the five retatrutide trials and the three BPC-157 human studies. This is a purchasing decision (D-05), answered in principle: the owner will obtain a source when it is named specifically.

### 8.4 Structural content gaps

| Gap | Effect |
|---|---|
| Gaps are structured but not surfaced publicly | Every compound carries typed `evidence_gaps` rows, 150 in total. None of them is rendered on the public compound profile, which writes its uncertainty section from claim prose instead. |
| 15 of 19 quality topics unwritten | The quality section of the public site promises five areas and can deliver four topics. |
| One combination definition | Six of seven guides are implicitly combinations and none has a stack page. |
| Books 3, 4, 5 unwritten | Not on the critical path for the web product. |
| No Spanish content pipeline | 7 Spanish cards exist as images with no home. |

### 8.5 Risks in the content, not the code

| Risk | Mitigation already in place |
|---|---|
| Guide artwork states amounts the database does not hold | None. The register deliberately does not reconcile them. **This is the largest open scientific risk in the product.** |
| A guide names a compound whose record contradicts it | Partly: slug matching, live counts |
| TB-500 / Thymosin beta-4 conflation | Strong: `related_but_distinct`, `attributeNames()`, a bordered note on the stack page |
| Practitioner report read as clinical fact | Strong: evidence class never crosses, comparison never pools kinds |
| A re-seed silently unpublishing records | Strong: `qa:publication-integrity`, built after it happened twice |

**The first row needs an owner decision.** The guides are the most-shared artefact Tides produces and they are the only surface where a number appears that the evidence system has not gated. That is defensible as long as it is deliberate and the reconciliation question has been asked.

---

## 9. ROADMAP

Nine phases. The sequence in the brief was a good first draft; it has been changed in three ways. Documentation and branch consolidation move to the front because everything else is riskier without them. Protocol comparison moves ahead of a "world-class compound page" because it is the missing half of that page and already exists. Search moves later because search over one exposed compound is not useful.

---

### PHASE A. Protect and document what is live

**Objective.** Make the live site reproducible, and make the trunk honest.

**User value.** None directly. Everything after this is safer and faster.

**Technical work.**
- Update `docs/PUBLIC_DEPLOYMENT.md`: the domain is attached to `tides-public`, with live telemetry. Record the actual Railway service names, variables and DNS.
- Write `docs/PUBLIC_SURFACE_REPORT.md`: what the showcase is, the hero pipeline, the guide register contract, the three gates, the compound profile composition. Twelve commits produced one document; this is the debt.
- Decide the trunk. Recommended: fast-forward `main` to `public-holding-experience`, set `origin/HEAD` to `main`, keep `phase-a-foundation` as a tag and delete the branch.
- Commit or deliberately ignore the two untracked card folders.
- Remove the 39 stray `.log` files from the repository root and add them to `.gitignore`.
- Capture a reference screenshot set of the live site at 1440 and 375 (`npm run shots:*` harnesses exist).

**Content work.** None.

**Dependencies.** None. Start here.

**Risk.** Low. The only judgement call is the branch collapse, and it is a fast-forward, not a merge.

**Definition of done.** A new engineer can read two documents, run `npm run tides`, and understand what is live and why. `git log main` shows the live site.

---

### PHASE B. Fix the first impression

**Objective.** Remove the black hero and close the obvious public-surface holes.

**User value.** The first four seconds of every mobile visit.

**Technical work.**
- Static poster frame or SVG first paint behind the WebGL stage; swap when the engine is ready. Measure on a cold 4G profile, not on localhost.
- Check guide artwork transfer size at 375 px and add a smaller source where needed.
- Add `/sources/<key>` to the public allowlist, read-only, so citations can resolve. Verify the view exposes no private filename or copyright-restricted field.
- Add a page-level references section to the compound profile.

**Content work.** None.

**Dependencies.** Phase A documentation of the hero pipeline.

**Risk.** Low. The source register view is already public-safe by construction; verify rather than assume.

**Definition of done.** Largest Contentful Paint under 2.5 s on a throttled mobile profile. Every citation on `/compounds/bpc-157` links to a source record.

---

### PHASE C. Bring protocol comparison onto the public compound page

**Objective.** Put the best thing the research system does in front of the public.

**User value.** The question the brief is actually about: how do LaValle, Campbell, Tremblay and a clinical study differ, and where do they agree.

**Technical work.**
- Re-skin `protocol-comparison.tsx` into the showcase language as `components/showcase/research/protocol-comparison.tsx`. Keep `compareProtocols()` and its tests untouched.
- Render the three blocks: reported protocols by source, the comparison table, then agreement / difference / unknown.
- Keep the within-kind rule visible: human records and practitioner sources never share a row.
- Render source basis and evidence context as two distinct labelled facts on every card.
- Extend `qa:doses` to the new public surface.

**Content work.** None required. The records exist.

**Dependencies.** Phase B (so the page it lands on is sound).

**Risk.** Medium, and entirely editorial. This is the surface where a presentation mistake becomes a medical one. The existing tests (`reported-regimen-comparison.test.ts`) must keep passing unchanged; if a test needs editing to make a layout work, the layout is wrong.

**Definition of done.** `/compounds/bpc-157` in practitioner mode shows nine source-attributed protocol cards and the grouped comparison. `npm run qa:doses` is clean across the public surface. Simple mode shows no amount, no frequency, and no comparison.

---

### PHASE D. Complete the compound profile, then widen the exposure list

**Objective.** One compound page good enough to roll out, then roll it out.

**User value.** A reader can answer all fourteen questions on one page, for more than one compound.

**Technical work.**
- Add the five missing sections, each from existing queries: research areas, routes and administration, studies and trials, quality and handling, regulatory and sport context. Regulatory stays thirteenth.
- Decide the `/peptides/<slug>` to `/compounds/<slug>` relationship. Recommended: `/compounds` becomes canonical and public, `/peptides` stays as the editorial view with the record layout.
- Add a compound index at `/compounds` on the public surface, listing exposed compounds only.
- Widen `EXPOSED_COMPOUNDS` in tranches, strongest records first: `ghk-cu`, `ipamorelin`, `tesamorelin`, `retatrutide`, `thymosin-beta-4`, `semax`, `selank`, `cjc-1295`, `mots-c`.

**Content work.** Each compound needs a published short description and a reviewed uncertainty statement before exposure. A record that would publish an empty "what remains uncertain" is not ready.

**Dependencies.** Phase C.

**Risk.** Medium. The temptation is to expose all 28. Do not. A thin record on the public domain costs more credibility than an absent one.

**Definition of done.** Ten compounds exposed. Every exposed record answers all fourteen sections or says, in the section, that it does not. `qa:production` and `qa:publication-integrity` clean.

---

### PHASE E. Combinations and stacks

**Objective.** Make the guides honest about what they are: most of them are combinations.

**User value.** The distinction between evidence for components and evidence for the combination, which no competitor draws.

**Technical work.**
- Re-skin `stack-experience.tsx` into showcase language; expose `/stacks/<slug>` on the public surface.
- Link each guide to its stack page where one exists.
- Keep the three-question structure: what is known about each alone, who reports using them together, what has been studied about the combination itself.
- Keep `attributeNames()` ambiguity handling exactly as it is.

**Content work.** Write the criterion for a stack page before adding a second definition. The BPC-157 / TB-500 pairing earned one because five sources report it. Then add definitions for the pairings the other guides imply, where sources support them.

**Dependencies.** Phase D (component compounds must be exposed first, or the stack page links nowhere).

**Risk.** High, and the Phase 1 report says so: a combination page is the most dangerous surface in the index. Two compounds side by side reads as a recommendation. The existing page refuses that; any new one must refuse it the same way.

**Definition of done.** Every ready guide either links to a stack page or records, in the register, why it has none. No combined regimen appears anywhere.

---

### PHASE F. Quality on the public surface

**Objective.** Deliver the quality promise the home page already makes.

**User value.** The five questions the home page lists: identity, purity, testing, storage, handling.

**Technical work.** Port the four written quality topics and the certificate explainer into showcase language. Add `/quality` and `/quality/<slug>` to the allowlist.

**Content work.** Write the next tranche of quality topics. Nineteen are recognised, four are written. Sterility, endotoxin, storage stability and transport excursions have evidence files already.

**Dependencies.** None on the engineering side. This phase can run in parallel with D and E.

**Risk.** Low. Quality content is general science, not compound-specific medical claim, and the anchor message (a high HPLC purity result does not prove identity, content, sterility or endotoxin status) is already written and sourced.

**Definition of done.** The home page's five quality cards all resolve to a written, cited topic.

---

### PHASE G. Discovery: search and the protocol explorer

**Objective.** Serve the visitor who did not arrive through a guide.

**User value.** Finding a compound by name, alias, route or research area.

**Technical work.** Expose `/search` publicly. Alias resolution must keep refusing `related_but_distinct`. Add a protocol explorer across compounds, reusing `protocol-library.ts`. Resolve D-02: with ten compounds exposed, publish-only search starts returning useful results and the decision becomes moot.

**Content work.** None.

**Dependencies.** Phase D. Search over one compound is not worth shipping.

**Risk.** Low.

**Definition of done.** Searching an alias reaches the canonical compound. Searching "HPLC" reaches the quality topic. Every result names its type.

---

### PHASE H. Practitioner quick reference as a web surface

**Objective.** Turn the existing reference-sheet generator into something a clinic uses weekly.

**User value.** The north-star question from the master spec: would a clinic use The Tides Index every week.

**Technical work.** A web view over the same records the PDF generator reads. Fields as the brief lists them, with two mandatory additions already modelled: source basis and evidence context, distinct. Reconstitution and U-100 unit arithmetic is derived presentation of a recorded amount, never a new recorded value, and must carry the same provenance as the amount it derives from.

**Content work.** Vial amounts and reconstitution volumes are product facts, not evidence. Decide where they live. `compound_products` and `compound_forms` already exist and are the right home.

**Dependencies.** Phases C and D.

**Risk.** High. This is the surface closest to being a dosing instrument. Patient mode must not reach it at all, and the derived-arithmetic rule must be enforced in a domain module with tests, not in a component.

**Definition of done.** A practitioner can open one page per compound, see every reported regimen with its source and its evidence context, and print it. `qa:doses` proves no patient payload can reach it.

---

### PHASE I. Depth, then breadth

**Objective.** Raise the thin records, then reconsider expansion.

**User value.** Guides that lead somewhere.

**Technical work.** None, beyond ingestion tooling that already exists.

**Content work.** In order: the seven thin compounds named by published guides (8.1), then the retatrutide and BPC-157 full texts from the acquisition queue, then the compounds the guides name that have no record (8.2), then and only then the paused expansion backlog.

**Dependencies.** All phases benefit; none blocks.

**Risk.** Low, and the governing decision is already recorded: depth before breadth, and no compound is invented to reach a number.

**Definition of done.** No compound reachable from a published guide carries fewer than ten claims, or carries a recorded gap explaining why.

---

## 10. KEEP / CHANGE / RETIRE

| System or surface | Verdict | Note |
|---|---|---|
| Postgres schema, 33 migrations, gates, triggers, RLS | **Keep** | Do not refactor |
| `public_v_*` views as the only public read path | **Keep** | This is the security boundary |
| `src/server/public/queries.ts` and the query layer | **Keep** | Shared by both faces already |
| `src/domain/*` rules (comparison, attribution, dose suppression) | **Keep** | Tests encode editorial policy |
| `TIDES_SURFACE` plus path allowlist | **Keep** | Proven, tested, cheap |
| `EXPOSED_COMPOUNDS` editorial gate | **Keep** | The migration mechanism |
| Showcase home, hero, guide library, guide page | **Keep** | Visual foundation |
| Protocol guide register (no dose fields) | **Keep, unchanged** | Resist every temptation to reconcile artwork against the database |
| Admin and review surfaces | **Keep** | Internal density is correct |
| QA harness (`qa:production`, `qa:publication-integrity`, `qa:doses`, `evidence:locators`) | **Keep** | Each exists because something went wrong |
| Reference-sheet PDF generator | **Keep, extend** | Becomes Phase H's data path |
| Showcase compound profile | **Change** | Add six missing sections |
| `protocol-comparison.tsx`, `stack-experience.tsx` | **Change** | Logic stays, skin changes |
| `/peptides/<slug>` research-first prototype | **Change** | Folds into `/compounds/<slug>` |
| `(public)` global chrome, including the wavy rule | **Retire** | Flagged in Phase 1, still there |
| `/reference` as a home page | **Retire** | Superseded by the showcase home |
| Original record layout for 27 compounds | **Retire** | After Phase D |
| Two-branch deployment model | **Retire** | Replace with one trunk |
| `main` as it stands | **Retire** | Fast-forward or delete |
| `supabase/` directory | **Retire** | Contains only a README |
| Root `.log` files | **Retire** | 39 of them in the repository root |

---

## 11. TOP TEN PRIORITIES

1. **Document the live public surface and collapse to one trunk.** Everything else compounds on this.
2. **Fix the black hero on cold mobile load.** It is the first four seconds of every visit.
3. **Port protocol comparison to the public compound page.** The best asset, currently invisible.
4. **Complete the compound profile to all fourteen sections.**
5. **Widen the exposure list to ten compounds, strongest first.**
6. **Decide the guide-artwork reconciliation question.** The only ungated numbers in the product.
7. **Expose source records publicly so citations resolve.**
8. **Raise the seven thin compounds that published guides already name.**
9. **Port quality topics to the public surface** and write the next tranche.
10. **Answer the open owner decisions** D-02, D-03, D-04 and the stack-page criterion. Each is cheap now and expensive after rollout.

---

## 12. THINGS NOT TO BUILD YET

| Not yet | Why |
|---|---|
| Semantic / vector search | Deterministic search is not yet publicly exposed. A second discovery layer over an unused first one is waste, and `CLAUDE.md` is explicit that it never becomes the provenance authority. |
| An evidence assistant or natural-language query layer | Stage F of the master roadmap. It needs a corpus, and the corpus is 43% abstract-only. |
| Accounts, saved references, clinic workspaces | No public account requirement exists. Adding one changes the privacy and security posture of the whole product. |
| Books 3, 4 and 5 | Two volumes are in flight and neither has a human reviewer yet. |
| Compound expansion beyond 28 | Paused by owner decision on 26 September. Still correct. |
| A public API or data export | No consumer. Revisit if Option C ever becomes necessary. |
| Spanish localisation | Seven card images is not a localisation strategy. Decide whether Tides is bilingual before building for it. |
| Lifting `TIDES_ALLOW_INDEXING` | Needs a sitemap listing only public pages, and an owner decision. Not a build task. |
| Any ecommerce, vendor ranking, affiliate or ordering surface | Prohibited by LOCKED_DECISIONS #19 and the master spec's non-goals. |
| Rewriting the admin surfaces | They work, they are internal, and nothing in the merger touches them. |

---

## 13. OPEN QUESTIONS

Things this audit could not settle from the repository.

1. **Is the research service still running?** `PUBLIC_DEPLOYMENT.md` names a Railway preview domain but not its URL, and `RAILWAY_PRODUCTION_RECOVERY_REPORT.md` records a period where `DATABASE_URL` was missing and every database route returned 500. The public service clearly has a working database. The research service's state is unknown from here.
2. **Who has access to the production database, and is the public service's role read-only?** The deployment doc says a read-only role is sufficient; it does not say one is in use.
3. **Has any human scientific review happened?** The live BPC-157 page says "Human review: Not yet". The HPLC review packet was built in September and the open question then was whether a qualified person would engage with it. No document records an answer.
4. **Do the guide cards state amounts, and were those amounts derived from the register?** The artwork was not opened for this audit, by design, since the register deliberately does not carry its contents. This is question 6 in the priority list and only the owner can answer it.
5. **What are the Spanish cards for?** Seven images, no pipeline, no routes, no copy.
6. **Is `thetidesindex.com` behind Cloudflare, and in which proxy mode?** The deployment doc says to keep the mode the research service used; it does not record what that is.
7. **What is the backup schedule on the Railway Postgres?** `PRODUCTION_BACKUP_AND_RESTORE.md` exists. Whether it is operating is not visible from the repository.
8. **Is there a reviewer pipeline at all**, or is the review workflow built and unstaffed? This determines whether Phase D's "reviewed before exposure" rule is achievable or whether owner-authorised publication remains the only path.

---

## 14. THE TWENTY QUESTIONS, ANSWERED

**1. What exactly exists today?** One Next.js application, 63,000 lines, 47 tables, 33 migrations, 45 public views, 48 database functions, 67 triggers, 70 test files. 28 compound records, 223 compound claims, 113 reported protocols, 924 evidence records, 220 registered sources. Seven published protocol guides. A live public site serving a home page, seven guides, and one compound research profile. A research service serving 24 public routes, 12 admin routes, a full editorial review workflow, and deterministic search.

**2. What is genuinely excellent and should not be rebuilt?** The database and its enforcement: publish gates, provenance guards at commit, the separation of publication from review, `primary_trace_state`, `disagreement_resolution`, `evidence_gap_type`, the certificate model. The query layer. `compareProtocols()` and its within-kind rule. `attributeNames()` and its refusal to resolve ambiguity. The dose-suppression boundary at the query, not the component. The QA harness, particularly `qa:publication-integrity`. The showcase visual language. The guide register's refusal to carry dose fields.

**3. What is outdated?** The original record layout on 27 compound pages. The `(public)` global chrome, including the wavy rule. `/reference` as a home page. The two-branch deployment model. `main`. `PUBLIC_DEPLOYMENT.md`'s account of the domain. `PRODUCT_VISIBILITY_REPORT.md`, which describes a one-compound demonstration database that no longer resembles production.

**4. What backend work is more advanced than the UI suggests?** Almost all of it. Specifically: protocol comparison (built, tested, invisible publicly), the combination page (built, tested, invisible), route evidence with population and PK context, clinical trials with document and source comparison, study funding disclosure, literature screens with per-record classification, the certificate and chain-of-custody model, evidence gaps as a typed queryable entity, review clocks and staleness scheduling, revision history on every entity, and the practitioner reference-sheet generator.

**5. What should be deleted, retired, or hidden?** See section 10. Nothing scientific is deleted. What goes is chrome, a dead branch, a vestigial directory, 39 log files, and one superseded page layout.

**6. What should be reused?** Everything below the presentation layer, without exception, and the showcase presentation layer itself.

**7. What needs redesign?** Three research compositions need re-skinning into showcase language: protocol comparison, the stack page, and quality topics. The compound profile needs six more sections. Nothing needs re-architecting.

**8. Where are the largest data and content gaps?** 131 of 220 sources are not held in full, and 91 of those are already cited (see section 16). Ten compounds carry six or fewer claims, and six of those are named by a published guide. Fifteen of nineteen quality topics are unwritten. Typed evidence gaps exist on every record, 150 of them, and none reaches the public profile. Only one combination definition exists for seven guides.

**9. How should protocol cards connect to the database?** By slug, never by printed name, exactly as `compoundSlugs` already does. The card is artwork and stays artwork: the register carries presentation metadata only, and the guide page reads live counts and links out to compound profiles. **The artwork's own contents are never parsed into the database and the database never rewrites the artwork.** If the two disagree, that is an owner decision about the artwork, not a reconciliation job for code.

**10. How should practitioners cross-reference protocols?** Three surfaces, in order of depth. On the compound page, every reported protocol as its own card under its source's name. Below it, the grouped comparison: within human records, within sources reporting their own practice, never across the two, reporting agreement, difference and silence. Then a cross-compound protocol explorer for "who reports subcutaneous BPC-157" style questions. Source basis and evidence context are two labelled fields on every card, never merged.

**11. How should patient and practitioner content differ?** They already do, correctly. Same records, different query. `public_v_protocol_simple` returns nothing because every protocol is `patient_visibility = false`. Simple mode drops dosing dimensions rather than blanking them, so the word "frequency" does not appear at all. What is missing is a patient-shaped entry point on the public surface: the learning journey exists and is research-service only.

**12. How should citations work without overwhelming the user?** As they already do. A closed disclosure labelled "Sources (13)", with the count always visible, opening to full citation and exact locator. Add two things: a page-level references section, and a link from each citation to the source record once `/sources` is public.

**13. How should the public site progressively expose research depth?** Home gives one thing worth clicking. Guide gives artwork plus the compounds it names with live counts. Compound profile gives the fourteen sections, with reading depth as the first control. Comparison, combination, source record and quality sit one click below that. Nothing is dumped on a page; each level is entered deliberately.

**14. Should the two applications become one?** They already are one. The question is whether they should become one *deployment*. No: keep two surfaces of one codebase. The public domain should be physically incapable of serving `/admin`, and `TIDES_SURFACE` is how that is guaranteed.

**15. What is the cleanest migration path?** Fast-forward the trunk, keep the two surfaces, then widen three gates independently: the path allowlist when a surface is ported, the exposure list when a record is ready, and nothing else ever. Each step is reversible by removing a line.

**16. What are the major technical risks?** A path-allowlist mistake exposing an unready surface, mitigated by `tests/unit/deployment-surface.test.ts` and by the per-route gates behind it. A re-seed unpublishing records, which has happened twice and is now caught by `qa:publication-integrity`. Branch divergence growing, which Phase A ends. A presentation change leaking a dose into patient mode, caught by `qa:doses` but only on surfaces the scan knows about, so every new public surface must be added to it. Single-engineer bus factor on a 63,000-line codebase with 70 test files, partly mitigated by how much of the policy is enforced in the database rather than in code.

**17. What are the major scientific and content risks?** Guide artwork carrying amounts the evidence system has not gated, which is the largest. Thin records behind confident guides. Practitioner reports being read as clinical fact, well mitigated. The TB-500 conflation, well mitigated. Publishing unreviewed content, which is a recorded and owner-authorised position but still means the public site carries "Human review: Not yet" on its best page.

**18. What should be built first?** Phase A, then Phase B, then Phase C. Documentation and the trunk, the hero, then protocol comparison on the public compound page. Phase C is the first one a visitor notices, and it is the answer to the question the brief is really asking.

**19. What should explicitly not be built yet?** Section 12. In one line: no semantic search, no assistant, no accounts, no API, no new compounds, no new books, no localisation, and no indexing.

**20. What makes Tides genuinely differentiated?** Not the compound coverage, which others match. Three things no peptide reference site does:

- **It never invents a dose.** Every regimen stays under its source's name, and the system is built so that averaging them is not possible rather than merely discouraged.
- **It separates source basis from evidence context, structurally.** A practitioner's regimen and the evidence for the compound are two different facts, and the database cannot collapse them.
- **It records what it does not know, as data.** Fifteen typed kinds of evidence gap, a five-state primary-trace ladder, a disagreement model that distinguishes "they differ" from "we have established why", and a certificate model with no state meaning "looks genuine".

The product's job is to make those three legible to a reader in thirty seconds. That is a presentation problem, and the presentation language for it already exists on the home page.

---

## 15. WHAT HAPPENS NEXT

Nothing is built from this document until it has been reviewed. The recommended first conversation is about four decisions:

1. Trunk collapse: fast-forward `main` to `public-holding-experience`, or keep two branches.
2. Guide artwork reconciliation: do the cards state amounts, and is that deliberate.
3. Exposure policy: what a compound record must carry before its slug is added to `EXPOSED_COMPOUNDS`.
4. Review pipeline: is there a person, or does owner-authorised publication remain the only route.

Everything in the roadmap follows from those four.

---

## 16. CORRECTIONS TO THIS AUDIT

Appended rather than rewritten, so the record of what was believed when stays intact.

**7 December 2026, during Phase 0 of the V1 build.**

1. **Evidence gaps are structured, not prose.** Section 4.5 claimed the seed files
   carry no `evidence_gaps` rows. They do: every compound packet has a
   `notYetSupported` array that `db/seed/compound-packets.ts` writes to the
   `evidence_gaps` table, typed by `evidence_gap_type`, each row carrying a
   statement, a reason and what would resolve it. The library holds 150 of them
   across 28 records, from 3 on Thymosin alpha-1 to 19 on BPC-157. The real gap
   is that none of them reaches the public compound profile.
2. **Structural completeness is much higher than claim counts imply.** Measured by
   `npm run qa:v1-coverage`, 27 of 28 records carry every structural section:
   overview, simple and practitioner summaries, an unknowns summary, recorded
   gaps, route context, safety context, regulatory context and sources. Only
   Thymosin alpha-1 is short, and only of safety context. The variable across the
   library is weight of evidence, not completeness of structure.
3. **The unheld-source figure is larger than stated.** The audit reported 95
   abstract-only sources. Counting every source not held in full, including those
   whose held copy is defective or missing pages, the figure is 131 of 220, and
   91 of those are already cited by a seed packet. Queued in
   `docs/V1_SOURCE_ACQUISITION.md`.

