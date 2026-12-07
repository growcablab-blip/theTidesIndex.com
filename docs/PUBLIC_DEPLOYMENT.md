# Public and research deployments

The Tides Index runs as two independently deployable Railway services from one
repository. Since 7 December 2026 development happens on a single trunk, `main`,
and each service's branch is a release branch that `main` is fast-forwarded into
when a release passes its checks.

| | Public production | Research / development |
|---|---|---|
| Development trunk | `main` | `main` |
| Release branch | `public-holding-experience` | `phase-a-foundation` |
| Domain | **thetidesindex.com, live** | the existing Railway preview domain |
| Serves | the holding home page and finished protocol guides only | the full research application: compounds, evidence, sources, search, quality, admin |
| `TIDES_SURFACE` | `public` | unset |

Both may read the same Railway Postgres over private networking.

## The public surface

With `TIDES_SURFACE=public`, `src/proxy.ts` serves only the paths allowed by
`src/domain/publishing/surface.ts`:

- `/` — the holding experience
- `/guides/<slug>` — a finished protocol guide
- `/robots.txt`, the icons, and static files (`/_next/*`, `/brand/*`, `/guides/*` images)

Every other path — research routes, search, `/reference`, `/admin`,
`/sitemap.xml` — answers 404 with the holding experience's own not-found page
(the proxy rewrites them to `/not-in-index`). Staff use the research service
for admin.

Without the variable, the proxy behaves exactly as before and every route is
served. `tests/unit/deployment-surface.test.ts` pins both behaviours.

## Database independence

The public home page is also the healthcheck path (`railway.json`). Its only
database read is four counts (`src/server/public/showcase.ts`), bounded by a
2.5-second deadline. If the database is unreachable or `DATABASE_URL` is not
set, the telemetry band is omitted and the page still answers 200. Guide pages
read nothing from the database.

## Setting up the public service (after owner approval)

1. Create a second Railway web service from this repository, branch
   `public-holding-experience`. It uses the same `railway.json` build and start
   commands.
2. Set `TIDES_SURFACE=public`, `NEXT_PUBLIC_SITE_URL=https://thetidesindex.com`
   and `DATABASE_URL` (the private-network URL of the shared Postgres; a
   read-only role is sufficient). Supabase variables are not needed.
3. Leave `TIDES_ALLOW_INDEXING` unset until indexing is approved.
4. Attach thetidesindex.com to the new service only after visual review.

The existing research service is not changed by any of this.

## Adding a protocol guide

See the header of `src/domain/showcase/protocol-guides.ts`: put the artwork in
`public/guides/`, set `artwork` with its path and pixel size, and set `state` to
`'ready'`. The guide then appears in the library and at `/guides/<slug>`.

## Releasing to the public service

**A push to `public-holding-experience` is a production deploy of
thetidesindex.com.** Work is therefore committed to `main` and reaches the
public branch only as a release:

```bash
git checkout public-holding-experience
git merge --ff-only main        # refuse anything that is not a clean advance
git push origin public-holding-experience
```

If the merge is not a fast-forward, the public branch has drifted and the
difference is inspected before anything is pushed.

The same applies to `phase-a-foundation` for the research service.

Run the Phase 25 checklist in `docs/V1_EXECUTION_STATE.md` before a public
release. At minimum: `npm run verify`, `npm run qa:production`,
`npm run qa:publication-integrity`, `npm run qa:doses`.

## History: switching the domain to the public service

Done. `tides-box` notes from the original switch are kept below because the
checks are the ones a later domain change would repeat.

Before the switch, confirmed on the preview:

- [ ] the home page answers 200 with live telemetry, and 200 with the band
      hidden when the database is unreachable (the band fails closed)
- [ ] every finished guide's page and artwork load (`/guides/<slug>`)
- [ ] research, search, `/reference`, `/admin` and `/sitemap.xml` answer the
      branded 404 on the public service
- [ ] `robots.txt` disallows everything and pages carry `noindex, nofollow`
- [ ] tested on at least one real phone

The switch itself, now completed:

1. In Railway, attach `thetidesindex.com` (and `www`, redirecting to the apex)
   as a custom domain on **`tides-public`**, not on the research service.
2. Point DNS (Cloudflare) at the target Railway gives; keep the proxy mode the
   research service already uses.
3. `NEXT_PUBLIC_SITE_URL` may stay unset on `tides-public`: metadata already
   defaults to `https://thetidesindex.com`.
4. Leave `TIDES_ALLOW_INDEXING` unset. Lifting it is a separate, later owner
   decision — and before it is lifted, the public service needs a sitemap that
   lists only public pages (today `/sitemap.xml` is blocked there).
5. Re-run the checks above against `https://thetidesindex.com`.

The research service keeps its Railway domain and is not changed by the switch.

## Verified live state, 7 December 2026

| Check | Result |
|---|---|
| `https://thetidesindex.com/` | 200, hero renders, telemetry band live |
| Telemetry band | 28 compounds, 220 research sources, 924 evidence records, 113 reported protocols |
| `/guides/recovery-protocol` | 200, artwork plus live per-compound research counts |
| `/compounds/bpc-157` | 200, full research profile with reading-depth switch |
| Mobile at 375 px | renders correctly; hero resolves after roughly four seconds on a cold load |
| Indexing | unchanged, `noindex` and robots disallow all |

Not verified from the repository, and still open: the research service's URL and
liveness, the Cloudflare proxy mode in use, whether the public service's database
role is read-only, and whether the documented backup schedule is operating.

