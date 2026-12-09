ALTER TABLE "Organization"
ALTER COLUMN "description" DROP NOT NULL,
ALTER COLUMN "contact_email" DROP NOT NULL,
ALTER COLUMN "contact_number" DROP NOT NULL;
