-- ===========================================================================
-- A quality topic with nothing on it says why, in its own record
-- ===========================================================================
-- Eight of twenty-one quality topics held no source-linked statement. The page
-- already handled that honestly: an empty state, no invented content. But it
-- said the same sentence on all eight, because the sentence lived in the
-- component and the component knows nothing about any particular topic.
--
-- The three situations behind those eight are not the same, and merging them
-- misleads in the direction that flatters the index. For some topics the
-- references are held as defective copies that nothing may rest on. For others
-- no copy is held at all, and the document needed is published openly and
-- simply has not been acquired. For one, what a reader would need is a
-- pharmacopoeial monograph this index has no lawful copy of. "Awaiting
-- replacement" is true of the first and false of the rest.
--
-- So the reason moves onto the topic, as two columns rather than one: what is
-- missing, and what would close it. The second is the half that makes the
-- first useful, and naming a document is a harder discipline than gesturing at
-- more research, which is why the check below refuses one without the other.
--
-- Both are nullable: a topic that carries statements carries no reason, and a
-- reason on a topic that has claims would be a stale note nobody reads.

ALTER TABLE quality_topics
  ADD COLUMN not_yet_recorded_statement text,
  ADD COLUMN not_yet_recorded_resolution text;--> statement-breakpoint

-- Half a reason is worse than none: an absence with no route to closing it is
-- an excuse, and a route with nothing it closes is an orphan.
ALTER TABLE quality_topics
  ADD CONSTRAINT quality_topics_absence_stated_with_resolution
  CHECK ((not_yet_recorded_statement IS NULL) = (not_yet_recorded_resolution IS NULL));--> statement-breakpoint

-- The reader needs both, so the public view carries both. Nothing else about
-- this view changes: it still serves only published, non-demonstration topics.
CREATE OR REPLACE VIEW public_v_quality_topics WITH (security_barrier = true) AS
  SELECT id, quality_key, name, slug, short_description, simple_summary,
         practitioner_summary, what_it_proves, what_it_does_not_prove,
         common_misinterpretations, version, published_at, last_reviewed_at,
         needs_update, sort_order, review_state, evidence_cutoff_at,
         not_yet_recorded_statement, not_yet_recorded_resolution
    FROM quality_topics
   WHERE publication_state = 'published'::publication_state_value
     AND NOT is_demonstration;
