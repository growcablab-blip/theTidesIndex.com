-- ===========================================================================
-- The quality register states a recorded absence
-- ===========================================================================
-- Migration 0033 gave a quality topic the ability to record its own absence:
-- where this index holds no source on a dimension, the topic says what is
-- missing and what would close it, and a constraint keeps the two halves
-- together so neither can be stated without the other. Five of the
-- twenty-one topics are in that state — residual solvents, pH, water content,
-- heavy metals, and global manufacturing — and each has the two sentences
-- written.
--
-- No reader could see any of them. The columns were added to
-- `public_v_quality_topics`, which serves published topics only, and a topic
-- in this state cannot be published: the gate requires `what_it_proves` and
-- `what_it_does_not_prove`, and a topic with no source has neither. So the
-- feature built to say "this index holds nothing on this, and here is what
-- would change that" was readable to nobody, and the quality index could only
-- show five rows with a count of zero against them.
--
-- The fix is not to relax the publication gate. A topic with no evidence
-- behind it should not become a published record, and lowering that bar to
-- surface a sentence would trade the thing the gate protects for the thing it
-- is in the way of.
--
-- `public_v_quality_register` is the right place. It already serves every
-- non-demonstration topic whether published or not — that is why it carries
-- `is_published` as a column — and the quality index already reads it to work
-- out which dimensions a reader can open. The two sentences are editorial
-- text written to be stated to a reader, which is what 0033 was for. They
-- carry no filename, path, hash or extracted text.
--
-- Nothing else about the view changes, and no column is removed, so every
-- existing reader of it keeps working.

CREATE OR REPLACE VIEW public_v_quality_register WITH (security_barrier = true) AS
  SELECT q.id,
         q.quality_key,
         q.name,
         q.slug,
         q.family,
         q.sort_order,
         q.review_state,
         q.publication_state,
         (q.publication_state = 'published') AS is_published,
         q.needs_update,
         (SELECT count(*) FROM claims c WHERE c.quality_topic_id = q.id)::int AS claim_count,
         (SELECT count(*) FROM evidence_gaps g WHERE g.quality_topic_id = q.id)::int AS gap_count,
         (SELECT count(*) FROM quality_relationships r WHERE r.from_topic_id = q.id)::int
           AS relationship_count,
         (SELECT vi.issue_key
            FROM verification_issues vi
           WHERE vi.status = 'open'
             AND vi.related_keys ? ('quality_topic:' || q.quality_key)
           ORDER BY vi.issue_key
           LIMIT 1) AS open_issue_key,
         -- Appended rather than placed beside `needs_update`, where they read
         -- better: `CREATE OR REPLACE VIEW` may only add columns at the end,
         -- and inserting them mid-list fails with 42P16 rather than silently
         -- renaming the columns after them.
         q.not_yet_recorded_statement,
         q.not_yet_recorded_resolution
    FROM quality_topics q
   WHERE NOT q.is_demonstration;
--> statement-breakpoint

GRANT SELECT ON public_v_quality_register TO anon, authenticated;
