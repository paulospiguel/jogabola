WITH ranked_payments AS (
	SELECT
		"id",
		FIRST_VALUE("id") OVER (
			PARTITION BY "match_reservation_id"
			ORDER BY
				CASE "status"
					WHEN 'approved' THEN 4
					WHEN 'paid' THEN 4
					WHEN 'paid_unverified' THEN 3
					WHEN 'review_required' THEN 3
					WHEN 'pending' THEN 2
					WHEN 'rejected' THEN 1
					WHEN 'failed' THEN 1
					WHEN 'credited' THEN 0
					WHEN 'refunded' THEN 0
					ELSE -1
				END DESC,
				"updated_at" DESC NULLS LAST,
				"id" DESC
		) AS "survivor_id"
	FROM "payments"
)
UPDATE "payment_proofs" AS pp
SET "payment_id" = rp."survivor_id"
FROM ranked_payments AS rp
WHERE pp."payment_id" = rp."id"
	AND rp."id" <> rp."survivor_id";
--> statement-breakpoint
WITH ranked_payments AS (
	SELECT
		"id",
		ROW_NUMBER() OVER (
			PARTITION BY "match_reservation_id"
			ORDER BY
				CASE "status"
					WHEN 'approved' THEN 4
					WHEN 'paid' THEN 4
					WHEN 'paid_unverified' THEN 3
					WHEN 'review_required' THEN 3
					WHEN 'pending' THEN 2
					WHEN 'rejected' THEN 1
					WHEN 'failed' THEN 1
					WHEN 'credited' THEN 0
					WHEN 'refunded' THEN 0
					ELSE -1
				END DESC,
				"updated_at" DESC NULLS LAST,
				"id" DESC
		) AS "rn"
	FROM "payments"
)
DELETE FROM "payments" AS p
USING ranked_payments AS rp
WHERE p."id" = rp."id"
	AND rp."rn" > 1;
--> statement-breakpoint
CREATE UNIQUE INDEX "payments_match_reservation_unique" ON "payments" USING btree ("match_reservation_id");
