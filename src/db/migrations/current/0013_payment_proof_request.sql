ALTER TABLE "payments" ADD COLUMN "proof_request_status" text;--> statement-breakpoint
ALTER TABLE "payments" ADD COLUMN "proof_request_started_at" timestamp with time zone;