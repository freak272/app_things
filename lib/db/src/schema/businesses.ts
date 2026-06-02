import { pgTable, text, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const businesses = pgTable("businesses", {
  code: text("code").primaryKey(),
  adminKey: text("admin_key").notNull(),
  name: text("name").notNull().default("My Business"),
  type: text("type"),
  subtype: text("subtype"),
  description: text("description"),
  themeColor: text("theme_color"),
  emoji: text("emoji"),
  logoUrl: text("logo_url"),
  ownerName: text("owner_name"),
  ownerEmail: text("owner_email"),
  trackingEnabled: boolean("tracking_enabled").notNull().default(false),
  paystackSubaccountCode: text("paystack_subaccount_code"),
  settlementBank: text("settlement_bank"),
  accountNumber: text("account_number"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertBusinessSchema = createInsertSchema(businesses).omit({ createdAt: true });
export const selectBusinessSchema = createSelectSchema(businesses);
export type InsertBusiness = z.infer<typeof insertBusinessSchema>;
export type Business = typeof businesses.$inferSelect;
