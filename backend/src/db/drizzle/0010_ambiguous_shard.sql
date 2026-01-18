DO $$ BEGIN
 CREATE TYPE "public"."prediction_type" AS ENUM('morning', 'evening', 'hourly');
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
ALTER TABLE "forecast_15min" ADD COLUMN "prediction_time" timestamp DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "forecast_15min" ADD COLUMN "prediction_type" "prediction_type";