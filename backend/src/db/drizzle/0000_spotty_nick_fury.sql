CREATE TABLE IF NOT EXISTS "admin" (
	"id" integer
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "user" (
	"id" serial PRIMARY KEY NOT NULL,
	"email" text NOT NULL,
	"password" text NOT NULL,
	"first_name" text NOT NULL,
	"last_name" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"is_staff" boolean DEFAULT true NOT NULL,
	"is_supervisor" boolean DEFAULT false NOT NULL,
	"last_login" timestamp,
	"date_joined" date DEFAULT 'now()' NOT NULL,
	CONSTRAINT "user_email_unique" UNIQUE("email")
);
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "admin" ADD CONSTRAINT "admin_id_user_id_fk" FOREIGN KEY ("id") REFERENCES "user"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
