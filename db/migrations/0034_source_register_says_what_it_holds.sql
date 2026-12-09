-- ===========================================================================
-- The source register publishes what it holds
-- ===========================================================================
-- The register page promises that following any statement on the site ends
-- there. It does, and once a reader arrives the record is honest about the
-- copy: a defective copy says so, a work registered and not held says so.
--
-- What the register could not say was the one thing a reader scanning 220
-- works most needs: which of them this index has actually read. That fact is
-- already recorded, in `access_status`, and it already drives
-- `npm run sources:queue`. It simply never reached the public view, so the
-- list showed 220 titles with nothing to separate a work read in full from a
-- work known only by its abstract. Of the register, 97 are held, 95 are
-- abstracts, 20 are publicly available and not yet retrieved, and 8 are behind
-- a paywall or have no route to a copy at all. A reader who cannot see that
-- distinction will read the register as a library.
--
-- `access_status` is a statement about this index, not about the work, and it
-- carries no filename, path, hash or extracted text — the three things
-- `public_v_sources` was written to exclude. It belongs on the public side.
--
-- Nothing else about the view changes. It still excludes demonstration records
-- and anything marked `exclude`, and it still serves no part of any source.

CREATE OR REPLACE VIEW public_v_sources WITH (security_barrier = true) AS
  SELECT id, source_key, title, source_type_key, authors, publisher,
         publication_name, publication_date, year, edition, doi, pmid,
         trial_registry_id, isbn, canonical_url, qc_status, is_citable,
         primary_role, coverage_notes, authority_notes, limitations_notes,
         source_summary, printed_page_offset,
         -- What this index holds of the work. Never where it holds it.
         access_status
    FROM sources
   WHERE qc_status <> 'exclude'::source_qc_status
     AND NOT is_demonstration;
