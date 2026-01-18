CREATE TABLE IF NOT EXISTS "scada_weather" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "scada_weather_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"district_id" integer,
	"time" timestamp DEFAULT now() NOT NULL,
	"temperature" real NOT NULL,
	"humidity" real NOT NULL,
	"rain" real NOT NULL,
	"wind_speed" real NOT NULL,
	"wind_direction" real NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "scada_weather_minute" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "scada_weather_minute_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"district_id" integer,
	"time" timestamp DEFAULT now() NOT NULL,
	"temperature" real NOT NULL,
	"humidity" real NOT NULL,
	"rain" real NOT NULL,
	"wind_speed" real NOT NULL,
	"wind_direction" real NOT NULL
);
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "scada_weather" ADD CONSTRAINT "scada_weather_district_id_district_id_fk" FOREIGN KEY ("district_id") REFERENCES "public"."district"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "scada_weather_minute" ADD CONSTRAINT "scada_weather_minute_district_id_district_id_fk" FOREIGN KEY ("district_id") REFERENCES "public"."district"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
ALTER TABLE "weather_actual" DROP COLUMN IF EXISTS "apparent_temperature";--> statement-breakpoint
ALTER TABLE "weather_actual" DROP COLUMN IF EXISTS "precipitation";--> statement-breakpoint
ALTER TABLE "weather_actual" DROP COLUMN IF EXISTS "sealevel_pressure";--> statement-breakpoint
ALTER TABLE "weather_actual" DROP COLUMN IF EXISTS "cloud_cover";--> statement-breakpoint
ALTER TABLE "weather_actual" DROP COLUMN IF EXISTS "wind_gust";--> statement-breakpoint
ALTER TABLE "weather_forecast" DROP COLUMN IF EXISTS "apparent_temperature";--> statement-breakpoint
ALTER TABLE "weather_forecast" DROP COLUMN IF EXISTS "precipitation";--> statement-breakpoint
ALTER TABLE "weather_forecast" DROP COLUMN IF EXISTS "sealevel_pressure";--> statement-breakpoint
ALTER TABLE "weather_forecast" DROP COLUMN IF EXISTS "cloud_cover";--> statement-breakpoint
ALTER TABLE "weather_forecast" DROP COLUMN IF EXISTS "wind_gust";