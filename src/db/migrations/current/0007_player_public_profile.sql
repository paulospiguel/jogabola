CREATE TABLE "player_career_entries" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"team_name" text NOT NULL,
	"start_year" integer NOT NULL,
	"end_year" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "player_follows" (
	"follower_id" text NOT NULL,
	"followed_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "player_follows_follower_id_followed_id_pk" PRIMARY KEY("follower_id","followed_id"),
	CONSTRAINT "player_follows_not_self" CHECK ("player_follows"."follower_id" <> "player_follows"."followed_id")
);
--> statement-breakpoint
CREATE TABLE "player_public_profiles" (
	"user_id" text PRIMARY KEY NOT NULL,
	"handle" text NOT NULL,
	"is_public" boolean DEFAULT false NOT NULL,
	"city" text,
	"instagram_handle" text,
	"open_to_teams" boolean DEFAULT false NOT NULL,
	"show_verified_history" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "player_public_profiles_handle_unique" UNIQUE("handle")
);
--> statement-breakpoint
ALTER TABLE "player_career_entries" ADD CONSTRAINT "player_career_entries_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "player_follows" ADD CONSTRAINT "player_follows_follower_id_user_id_fk" FOREIGN KEY ("follower_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "player_follows" ADD CONSTRAINT "player_follows_followed_id_user_id_fk" FOREIGN KEY ("followed_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "player_public_profiles" ADD CONSTRAINT "player_public_profiles_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "player_career_entries_user_idx" ON "player_career_entries" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "player_follows_followed_idx" ON "player_follows" USING btree ("followed_id");