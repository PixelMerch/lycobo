CREATE TABLE "media_site_assets" (
	"bucket" text NOT NULL,
	"object_key" text NOT NULL,
	"sha256" text NOT NULL,
	"mime_type" text NOT NULL,
	"width" integer NOT NULL,
	"height" integer NOT NULL,
	"bytes" integer NOT NULL,
	"inspiration" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "media_site_assets_bucket_object_key_pk" PRIMARY KEY("bucket","object_key"),
	CONSTRAINT "media_site_assets_size" CHECK ("media_site_assets"."width" > 0 and "media_site_assets"."height" > 0 and "media_site_assets"."bytes" > 0),
	CONSTRAINT "media_site_assets_digest" CHECK ("media_site_assets"."sha256" ~ '^[a-f0-9]{64}$')
);
--> statement-breakpoint
ALTER TABLE "media_site_assets" ENABLE ROW LEVEL SECURITY;