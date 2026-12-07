ALTER TABLE "Post" ADD COLUMN "post_type" TEXT NOT NULL DEFAULT 'General';

CREATE INDEX "Post_status_deleted_at_created_at_post_id_idx"
ON "Post"("status", "deleted_at", "created_at", "post_id");

CREATE INDEX "Post_org_id_status_deleted_at_created_at_post_id_idx"
ON "Post"("org_id", "status", "deleted_at", "created_at", "post_id");
