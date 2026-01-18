CREATE TABLE IF NOT EXISTS "revision" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	CONSTRAINT "revision_name_unique" UNIQUE("name")
);
