CREATE TABLE "team_categories" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"is_default" boolean DEFAULT false NOT NULL,
	"sort_order" integer DEFAULT 100 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "team_category_assignments" (
	"team_id" integer NOT NULL,
	"category_id" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "team_category_assignments_pk" PRIMARY KEY("team_id","category_id")
);
--> statement-breakpoint
CREATE TABLE "team_discovery_settings" (
	"id" serial PRIMARY KEY NOT NULL,
	"team_id" integer NOT NULL,
	"discoverable_for_matches" boolean DEFAULT false NOT NULL,
	"discoverable_for_competitions" boolean DEFAULT false NOT NULL,
	"match_search_radius_km" integer DEFAULT 25 NOT NULL,
	"allow_match_invites" boolean DEFAULT true NOT NULL,
	"accept_match_requests" boolean DEFAULT true NOT NULL,
	"discoverable_for_athletes" boolean DEFAULT false NOT NULL,
	"athlete_search_radius_km" integer DEFAULT 15 NOT NULL,
	"accept_athlete_requests" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "team_discovery_match_radius_check" CHECK ("team_discovery_settings"."match_search_radius_km" >= 1 AND "team_discovery_settings"."match_search_radius_km" <= 200),
	CONSTRAINT "team_discovery_athlete_radius_check" CHECK ("team_discovery_settings"."athlete_search_radius_km" >= 1 AND "team_discovery_settings"."athlete_search_radius_km" <= 200)
);
--> statement-breakpoint
ALTER TABLE "teams" ADD COLUMN "logo_url" text;--> statement-breakpoint
ALTER TABLE "team_category_assignments" ADD CONSTRAINT "team_category_assignments_team_id_teams_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "team_category_assignments" ADD CONSTRAINT "team_category_assignments_category_id_team_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."team_categories"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "team_discovery_settings" ADD CONSTRAINT "team_discovery_settings_team_id_teams_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "team_categories_slug_unique" ON "team_categories" USING btree ("slug");--> statement-breakpoint
CREATE UNIQUE INDEX "team_categories_name_ci_unique" ON "team_categories" USING btree (lower("name"));--> statement-breakpoint
CREATE UNIQUE INDEX "team_discovery_settings_team_idx" ON "team_discovery_settings" USING btree ("team_id");--> statement-breakpoint
INSERT INTO "team_categories" ("slug", "name", "is_default", "sort_order")
VALUES
	('recreational', 'Recreativo', true, 1),
	('amateur', 'Amador', true, 2),
	('veterans', 'Veteranos', true, 3)
ON CONFLICT ("slug") DO NOTHING;
