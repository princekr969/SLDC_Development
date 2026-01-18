ALTER TABLE "forecast_15min" DROP CONSTRAINT "forecast_15min_revision_id_revision_id_fk";
--> statement-breakpoint
ALTER TABLE "forecast_15min" DROP COLUMN IF EXISTS "revision_id";