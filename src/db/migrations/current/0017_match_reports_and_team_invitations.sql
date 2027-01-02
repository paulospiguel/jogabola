CREATE TABLE "match_report_participants" (
	"id" serial PRIMARY KEY NOT NULL,
	"match_session_id" integer NOT NULL,
	"attendance_id" integer,
	"player_id" text,
	"roster_contact_id" text,
	"physical_status" text NOT NULL,
	"goals" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "match_report_participants_status_check" CHECK ("match_report_participants"."physical_status" in ('present', 'absent', 'unknown')),
	CONSTRAINT "match_report_participants_goals_check" CHECK (
      "match_report_participants"."goals" between 0 and 999 and ("match_report_participants"."goals" = 0 or "match_report_participants"."physical_status" = 'present')
    )
);
--> statement-breakpoint
CREATE TABLE "match_reports" (
	"match_session_id" integer PRIMARY KEY NOT NULL,
	"goals_for" integer,
	"goals_against" integer,
	"closed_by" text,
	"closed_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "match_reports_score_check" CHECK (
      ("match_reports"."goals_for" is null and "match_reports"."goals_against" is null) or
      ("match_reports"."goals_for" between 0 and 999 and "match_reports"."goals_against" between 0 and 999
        and "match_reports"."goals_for" is not null and "match_reports"."goals_against" is not null)
    )
);
--> statement-breakpoint
CREATE TABLE "team_membership_invitations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"team_id" integer NOT NULL,
	"invited_by" text,
	"email" text NOT NULL,
	"name" text NOT NULL,
	"position" text,
	"token_digest" text NOT NULL,
	"kind" text NOT NULL,
	"staff_title" text,
	"join_roster" boolean NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"accepted_at" timestamp with time zone,
	"accepted_by" text,
	"revoked_at" timestamp with time zone,
	CONSTRAINT "team_membership_invitations_scope_check" CHECK (("team_membership_invitations"."kind" = 'roster' AND "team_membership_invitations"."join_roster" AND "team_membership_invitations"."staff_title" IS NULL)
          OR ("team_membership_invitations"."kind" = 'staff' AND "team_membership_invitations"."staff_title" IS NOT NULL))
);
--> statement-breakpoint
ALTER TABLE "match_report_participants" ADD CONSTRAINT "match_report_participants_match_session_id_match_reports_match_session_id_fk" FOREIGN KEY ("match_session_id") REFERENCES "public"."match_reports"("match_session_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "match_report_participants" ADD CONSTRAINT "match_report_participants_attendance_id_attendance_id_fk" FOREIGN KEY ("attendance_id") REFERENCES "public"."attendance"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "match_report_participants" ADD CONSTRAINT "match_report_participants_player_id_user_id_fk" FOREIGN KEY ("player_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "match_report_participants" ADD CONSTRAINT "match_report_participants_roster_contact_id_players_id_fk" FOREIGN KEY ("roster_contact_id") REFERENCES "public"."players"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "match_reports" ADD CONSTRAINT "match_reports_match_session_id_match_sessions_id_fk" FOREIGN KEY ("match_session_id") REFERENCES "public"."match_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "match_reports" ADD CONSTRAINT "match_reports_closed_by_user_id_fk" FOREIGN KEY ("closed_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "team_membership_invitations" ADD CONSTRAINT "team_membership_invitations_team_id_teams_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "team_membership_invitations" ADD CONSTRAINT "team_membership_invitations_invited_by_user_id_fk" FOREIGN KEY ("invited_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "team_membership_invitations" ADD CONSTRAINT "team_membership_invitations_accepted_by_user_id_fk" FOREIGN KEY ("accepted_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "match_report_participants_event_idx" ON "match_report_participants" USING btree ("match_session_id");--> statement-breakpoint
CREATE UNIQUE INDEX "team_membership_invitations_token_idx" ON "team_membership_invitations" USING btree ("token_digest");--> statement-breakpoint
CREATE UNIQUE INDEX "team_membership_invitations_pending_idx" ON "team_membership_invitations" USING btree ("team_id","email","kind") WHERE "team_membership_invitations"."accepted_at" IS NULL AND "team_membership_invitations"."revoked_at" IS NULL;--> statement-breakpoint
CREATE INDEX "team_membership_invitations_team_created_idx" ON "team_membership_invitations" USING btree ("team_id","created_at");