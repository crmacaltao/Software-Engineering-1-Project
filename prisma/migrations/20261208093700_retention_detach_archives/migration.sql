ALTER TABLE "OrgAccess"
DROP CONSTRAINT "OrgAccess_request_id_fkey";

ALTER TABLE "OrgAccess"
ALTER COLUMN "request_id" DROP NOT NULL;

ALTER TABLE "OrgAccess"
ADD CONSTRAINT "OrgAccess_request_id_fkey"
FOREIGN KEY ("request_id") REFERENCES "AccessRequest"("request_id")
ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "Report"
DROP CONSTRAINT "Report_post_id_fkey",
DROP CONSTRAINT "Report_comment_id_fkey",
ADD COLUMN "reported_content_snapshot" JSONB;
