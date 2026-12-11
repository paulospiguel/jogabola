CREATE TABLE "club_audit_events" (
	"id" serial PRIMARY KEY NOT NULL,
	"club_id" integer NOT NULL,
	"actor_user_id" text,
	"subject_user_id" text,
	"type" text NOT NULL,
	"payload" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "club_audit_events_type_check" CHECK ("club_audit_events"."type" IN ('ownership_transfer_requested', 'ownership_transfer_cancelled', 'ownership_transfer_accepted', 'ownership_transfer_expired', 'club_archived', 'club_reactivated'))
);
--> statement-breakpoint
CREATE TABLE "club_ownership_transfers" (
	"id" serial PRIMARY KEY NOT NULL,
	"club_id" integer NOT NULL,
	"from_user_id" text NOT NULL,
	"to_user_id" text,
	"to_email" text,
	"token_hash" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"resolved_at" timestamp with time zone,
	CONSTRAINT "club_ownership_transfers_status_check" CHECK ("club_ownership_transfers"."status" IN ('pending', 'accepted', 'cancelled', 'expired')),
	CONSTRAINT "club_ownership_transfers_recipient_check" CHECK ("club_ownership_transfers"."to_user_id" IS NOT NULL OR "club_ownership_transfers"."to_email" IS NOT NULL)
);
--> statement-breakpoint
ALTER TABLE "teams" DROP CONSTRAINT "teams_owner_id_user_id_fk";
--> statement-breakpoint
ALTER TABLE "teams" ALTER COLUMN "owner_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "teams" ADD COLUMN "archived_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "clubs" ADD COLUMN "owner_id" text;--> statement-breakpoint
ALTER TABLE "clubs" ADD COLUMN "archived_at" timestamp with time zone;--> statement-breakpoint
UPDATE "clubs" AS c
SET "owner_id" = COALESCE(
	(
		SELECT cm."user_id"
		FROM "club_members" AS cm
		WHERE cm."club_id" = c."id" AND cm."user_id" = c."created_by"
		LIMIT 1
	),
	(
		SELECT cm."user_id"
		FROM "club_members" AS cm
		WHERE cm."club_id" = c."id" AND cm."role" = 'admin'
		ORDER BY cm."created_at" ASC, cm."id" ASC
		LIMIT 1
	),
	(
		SELECT cm."user_id"
		FROM "club_members" AS cm
		WHERE cm."club_id" = c."id"
		ORDER BY cm."created_at" ASC, cm."id" ASC
		LIMIT 1
	)
)
WHERE c."owner_id" IS NULL;--> statement-breakpoint
UPDATE "clubs"
SET "archived_at" = now()
WHERE "owner_id" IS NULL AND "archived_at" IS NULL;--> statement-breakpoint
ALTER TABLE "club_audit_events" ADD CONSTRAINT "club_audit_events_club_id_clubs_id_fk" FOREIGN KEY ("club_id") REFERENCES "public"."clubs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "club_audit_events" ADD CONSTRAINT "club_audit_events_actor_user_id_user_id_fk" FOREIGN KEY ("actor_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "club_audit_events" ADD CONSTRAINT "club_audit_events_subject_user_id_user_id_fk" FOREIGN KEY ("subject_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "club_ownership_transfers" ADD CONSTRAINT "club_ownership_transfers_club_id_clubs_id_fk" FOREIGN KEY ("club_id") REFERENCES "public"."clubs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "club_ownership_transfers" ADD CONSTRAINT "club_ownership_transfers_from_user_id_user_id_fk" FOREIGN KEY ("from_user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "club_ownership_transfers" ADD CONSTRAINT "club_ownership_transfers_to_user_id_user_id_fk" FOREIGN KEY ("to_user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "club_audit_events_club_created_idx" ON "club_audit_events" USING btree ("club_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "club_ownership_transfers_one_pending_idx" ON "club_ownership_transfers" USING btree ("club_id") WHERE "club_ownership_transfers"."status" = 'pending';--> statement-breakpoint
CREATE UNIQUE INDEX "club_ownership_transfers_token_hash_idx" ON "club_ownership_transfers" USING btree ("token_hash");--> statement-breakpoint
CREATE INDEX "club_ownership_transfers_to_user_idx" ON "club_ownership_transfers" USING btree ("to_user_id");--> statement-breakpoint
CREATE INDEX "club_ownership_transfers_to_email_idx" ON "club_ownership_transfers" USING btree ("to_email");--> statement-breakpoint
ALTER TABLE "teams" ADD CONSTRAINT "teams_owner_id_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "clubs" ADD CONSTRAINT "clubs_owner_id_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "teams" ADD CONSTRAINT "teams_owner_or_archived_check" CHECK ("teams"."owner_id" IS NOT NULL OR "teams"."archived_at" IS NOT NULL);--> statement-breakpoint
ALTER TABLE "clubs" ADD CONSTRAINT "clubs_owner_or_archived_check" CHECK ("clubs"."owner_id" IS NOT NULL OR "clubs"."archived_at" IS NOT NULL);