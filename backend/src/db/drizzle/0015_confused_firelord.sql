DROP TABLE "weather";--> statement-breakpoint
ALTER TABLE "forecast" DROP COLUMN IF EXISTS "rain";--> statement-breakpoint
ALTER TABLE "forecast" DROP COLUMN IF EXISTS "temp";--> statement-breakpoint
ALTER TABLE "forecast" DROP COLUMN IF EXISTS "humidity";--> statement-breakpoint
ALTER TABLE "forecast" DROP COLUMN IF EXISTS "wind_speed";--> statement-breakpoint
ALTER TABLE "forecast" DROP COLUMN IF EXISTS "air_pressure";