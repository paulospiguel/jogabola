CREATE TABLE "match_creation_requests" (
	"user_id" text NOT NULL,
	"request_id" uuid NOT NULL,
	"event_id" integer NOT NULL,
	"fingerprint" text NOT NULL,
	CONSTRAINT "match_creation_requests_user_id_request_id_pk" PRIMARY KEY("user_id","request_id")
);
--> statement-breakpoint
ALTER TABLE "match_sessions" ADD COLUMN "event_type" text;--> statement-breakpoint
ALTER TABLE "match_creation_requests" ADD CONSTRAINT "match_creation_requests_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "match_creation_requests" ADD CONSTRAINT "match_creation_requests_event_id_match_sessions_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."match_sessions"("id") ON DELETE cascade ON UPDATE no action;