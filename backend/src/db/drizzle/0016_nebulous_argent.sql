CREATE TABLE IF NOT EXISTS "district" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "district_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"name" text NOT NULL,
	"zone_id" integer,
	"longitude" real NOT NULL,
	"latitude" real NOT NULL,
	CONSTRAINT "district_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "weather_actual" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "weather_actual_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"district_id" integer,
	"time" timestamp DEFAULT now() NOT NULL,
	"temperature" real NOT NULL,
	"humidity" real NOT NULL,
	"apparent_temperature" real NOT NULL,
	"precipitation" real NOT NULL,
	"rain" real NOT NULL,
	"sealevel_pressure" real NOT NULL,
	"cloud_cover" real NOT NULL,
	"wind_speed" real NOT NULL,
	"wind_direction" real NOT NULL,
	"wind_gust" real NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "weather_forecast" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "weather_forecast_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"district_id" integer,
	"time" timestamp DEFAULT now() NOT NULL,
	"prediction_time" timestamp DEFAULT now() NOT NULL,
	"temperature" real NOT NULL,
	"humidity" real NOT NULL,
	"apparent_temperature" real NOT NULL,
	"precipitation" real NOT NULL,
	"rain" real NOT NULL,
	"sealevel_pressure" real NOT NULL,
	"cloud_cover" real NOT NULL,
	"wind_speed" real NOT NULL,
	"wind_direction" real NOT NULL,
	"wind_gust" real NOT NULL
);
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "district" ADD CONSTRAINT "district_zone_id_zone_id_fk" FOREIGN KEY ("zone_id") REFERENCES "public"."zone"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "weather_actual" ADD CONSTRAINT "weather_actual_district_id_district_id_fk" FOREIGN KEY ("district_id") REFERENCES "public"."district"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "weather_forecast" ADD CONSTRAINT "weather_forecast_district_id_district_id_fk" FOREIGN KEY ("district_id") REFERENCES "public"."district"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
