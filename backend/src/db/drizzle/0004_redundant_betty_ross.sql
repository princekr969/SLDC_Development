CREATE TABLE IF NOT EXISTS "forecast_15min" (
	"id" serial PRIMARY KEY NOT NULL,
	"time" timestamp DEFAULT now() NOT NULL,
	"zone_id" integer,
	"rain" real DEFAULT 0,
	"temp" real DEFAULT 0,
	"humidity" real DEFAULT 0,
	"wind_speed" real DEFAULT 0,
	"air_pressure" real DEFAULT 0
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "load" (
	"id" serial PRIMARY KEY NOT NULL,
	"time" timestamp DEFAULT now() NOT NULL,
	"zone_id" integer,
	"load" real DEFAULT 0
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "weather" (
	"id" serial PRIMARY KEY NOT NULL,
	"time" timestamp DEFAULT now() NOT NULL,
	"zone_id" integer,
	"rain" real,
	"temp" real,
	"humidity" real,
	"wind_speed" real,
	"air_pressure" real
);
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "forecast_15min" ADD CONSTRAINT "forecast_15min_zone_id_zone_id_fk" FOREIGN KEY ("zone_id") REFERENCES "zone"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "load" ADD CONSTRAINT "load_zone_id_zone_id_fk" FOREIGN KEY ("zone_id") REFERENCES "zone"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "weather" ADD CONSTRAINT "weather_zone_id_zone_id_fk" FOREIGN KEY ("zone_id") REFERENCES "zone"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
