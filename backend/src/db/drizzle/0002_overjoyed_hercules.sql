ALTER TABLE "user" RENAME TO "person";--> statement-breakpoint
ALTER TABLE "person" DROP CONSTRAINT "user_email_unique";--> statement-breakpoint
ALTER TABLE "admin" DROP CONSTRAINT "admin_id_user_id_fk";
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "admin" ADD CONSTRAINT "admin_id_person_id_fk" FOREIGN KEY ("id") REFERENCES "person"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
ALTER TABLE "person" ADD CONSTRAINT "person_email_unique" UNIQUE("email");