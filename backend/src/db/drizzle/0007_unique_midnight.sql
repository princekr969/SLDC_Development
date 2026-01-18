DO $$ BEGIN
 ALTER TABLE "forecast_15min" ADD CONSTRAINT "forecast_15min_revision_id_revision_id_fk" FOREIGN KEY ("revision_id") REFERENCES "revision"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
