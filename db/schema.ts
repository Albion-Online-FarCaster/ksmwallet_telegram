import { pgTable, text, timestamp, integer, doublePrecision } from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  telegramId: text("telegram_id").primaryKey(),
  username: text("username"),
  ksmBalance: doublePrecision("ksm_balance").notNull().default(0.0),
  miningLevel: integer("mining_level").notNull().default(1),
  storageLevel: integer("storage_level").notNull().default(1),
  lastClaimAt: timestamp("last_claim_at").notNull().defaultNow(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});
