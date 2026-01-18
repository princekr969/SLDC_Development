CREATE TABLE IF NOT EXISTS "load_minute" (
	"id" serial PRIMARY KEY NOT NULL,
	"time" timestamp DEFAULT now() NOT NULL,
	"zone_id" integer,
	"load" real DEFAULT 0
);
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "load_minute" ADD CONSTRAINT "load_minute_zone_id_zone_id_fk" FOREIGN KEY ("zone_id") REFERENCES "public"."zone"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
