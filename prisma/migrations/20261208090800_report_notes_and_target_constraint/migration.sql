ALTER TABLE "Report"
ADD COLUMN "note" TEXT,
ALTER COLUMN "reviewed_at" DROP NOT NULL;

ALTER TABLE "Report"
ADD CONSTRAINT "Report_exactly_one_target_check"
CHECK (
  ("post_id" IS NOT NULL AND "comment_id" IS NULL)
  OR ("post_id" IS NULL AND "comment_id" IS NOT NULL)
);
