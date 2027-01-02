CREATE TABLE "attendance_responses" (
	"id" serial PRIMARY KEY NOT NULL,
	"match_session_id" integer NOT NULL,
	"attendance_id" integer,
	"player_id" text,
	"actor_id" text,
	"source" text NOT NULL,
	"status" text NOT NULL,
	"recorded_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "event_callup_deliveries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"attendance_id" integer NOT NULL,
	"kind" text NOT NULL,
	"generation" integer DEFAULT 0 NOT NULL,
	"requested_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"available_at" timestamp with time zone DEFAULT now() NOT NULL,
	"first_attempt_at" timestamp with time zone,
	"attempts" integer DEFAULT 0 NOT NULL,
	"finished_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "fixture_changes" (
	"id" serial PRIMARY KEY NOT NULL,
	"fixture_id" integer NOT NULL,
	"actor_id" text,
	"previous" jsonb NOT NULL,
	"current" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "roster_email_usage" (
	"owner_id" text PRIMARY KEY NOT NULL,
	"month" text NOT NULL,
	"attempted" integer NOT NULL,
	"last_attempt_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "attendance" ADD COLUMN "waitlisted_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "fines" ADD COLUMN "team_policy_applied" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "fixtures" ADD COLUMN "cancelled_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "match_reservations" ADD COLUMN "guest_access_expires_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "match_sessions" ADD COLUMN "created_by" text;--> statement-breakpoint
ALTER TABLE "match_sessions" ADD COLUMN "share_token" uuid DEFAULT gen_random_uuid() NOT NULL;--> statement-breakpoint
ALTER TABLE "notification" ADD COLUMN "dedupe_key" text;--> statement-breakpoint
ALTER TABLE "teams" ADD COLUMN "cancellation_fine_cents" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "anonymized_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "attendance_responses" ADD CONSTRAINT "attendance_responses_match_session_id_match_sessions_id_fk" FOREIGN KEY ("match_session_id") REFERENCES "public"."match_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attendance_responses" ADD CONSTRAINT "attendance_responses_attendance_id_attendance_id_fk" FOREIGN KEY ("attendance_id") REFERENCES "public"."attendance"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attendance_responses" ADD CONSTRAINT "attendance_responses_player_id_user_id_fk" FOREIGN KEY ("player_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attendance_responses" ADD CONSTRAINT "attendance_responses_actor_id_user_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event_callup_deliveries" ADD CONSTRAINT "event_callup_deliveries_attendance_id_attendance_id_fk" FOREIGN KEY ("attendance_id") REFERENCES "public"."attendance"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event_callup_deliveries" ADD CONSTRAINT "event_callup_deliveries_requested_by_user_id_fk" FOREIGN KEY ("requested_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fixture_changes" ADD CONSTRAINT "fixture_changes_fixture_id_fixtures_id_fk" FOREIGN KEY ("fixture_id") REFERENCES "public"."fixtures"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fixture_changes" ADD CONSTRAINT "fixture_changes_actor_id_user_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "roster_email_usage" ADD CONSTRAINT "roster_email_usage_owner_id_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "attendance_responses_event_time_idx" ON "attendance_responses" USING btree ("match_session_id","recorded_at");--> statement-breakpoint
CREATE UNIQUE INDEX "callup_deliveries_attendance_kind_idx" ON "event_callup_deliveries" USING btree ("attendance_id","kind","generation");--> statement-breakpoint
CREATE INDEX "callup_deliveries_ready_idx" ON "event_callup_deliveries" USING btree ("finished_at","available_at");--> statement-breakpoint
ALTER TABLE "match_sessions" ADD CONSTRAINT "match_sessions_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "notification_user_dedupe_key_uidx" ON "notification" USING btree ("user_id","dedupe_key");--> statement-breakpoint
ALTER TABLE "match_sessions" ADD CONSTRAINT "match_sessions_share_token_unique" UNIQUE("share_token");
--> statement-breakpoint
INSERT INTO "match_reservations" ("match_session_id", "player_id", "status")
SELECT a."match_session_id", a."player_id", 'reserved_unpaid'
FROM "attendance" a
JOIN "match_sessions" e ON e."id" = a."match_session_id"
WHERE a."status" = 'confirmed' AND a."player_id" IS NOT NULL
  AND e."price_cents" > 0 AND e."status" NOT IN ('cancelled', 'canceled')
ON CONFLICT ("match_session_id", "player_id") DO NOTHING;
--> statement-breakpoint
INSERT INTO "payments" ("match_reservation_id", "amount_cents", "currency", "method", "status")
SELECT r."id", e."price_cents", e."currency", 'unselected', 'pending'
FROM "match_reservations" r
JOIN "match_sessions" e ON e."id" = r."match_session_id"
JOIN "attendance" a ON a."match_session_id" = r."match_session_id" AND a."player_id" = r."player_id"
WHERE a."status" = 'confirmed' AND r."status" <> 'cancelled'
  AND e."price_cents" > 0 AND e."status" NOT IN ('cancelled', 'canceled')
ON CONFLICT ("match_reservation_id") DO NOTHING;
