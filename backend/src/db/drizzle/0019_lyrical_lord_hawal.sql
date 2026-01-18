ALTER TABLE "scada_weather" ADD COLUMN "precipitation" real;--> statement-breakpoint
ALTER TABLE "scada_weather" ADD COLUMN "surface_pressure" real;--> statement-breakpoint
ALTER TABLE "scada_weather_minute" ADD COLUMN "precipitation" real;--> statement-breakpoint
ALTER TABLE "scada_weather_minute" ADD COLUMN "surface_pressure" real;--> statement-breakpoint
ALTER TABLE "weather_actual" ADD COLUMN "precipitation" real;--> statement-breakpoint
ALTER TABLE "weather_actual" ADD COLUMN "surface_pressure" real;--> statement-breakpoint
ALTER TABLE "weather_forecast" ADD COLUMN "precipitation" real;--> statement-breakpoint
ALTER TABLE "weather_forecast" ADD COLUMN "surface_pressure" real;