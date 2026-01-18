CREATE TABLE IF NOT EXISTS "zone" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	CONSTRAINT "zone_name_unique" UNIQUE("name")
);
--> statement-breakpoint
ALTER TABLE "person" ADD COLUMN "zone_id" integer;--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "person" ADD CONSTRAINT "person_zone_id_zone_id_fk" FOREIGN KEY ("zone_id") REFERENCES "zone"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
