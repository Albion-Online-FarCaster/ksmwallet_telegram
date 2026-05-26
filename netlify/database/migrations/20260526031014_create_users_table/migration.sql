CREATE TABLE "users" (
	"telegram_id" text PRIMARY KEY,
	"username" text,
	"ksm_balance" double precision DEFAULT 0 NOT NULL,
	"mining_level" integer DEFAULT 1 NOT NULL,
	"storage_level" integer DEFAULT 1 NOT NULL,
	"last_claim_at" timestamp DEFAULT now() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
