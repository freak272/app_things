import { pgTable, text, doublePrecision, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { businesses } from "./businesses";

export const products = pgTable("products", {
  id: text("id").primaryKey(),
  businessCode: text("business_code")
    .notNull()
    .references(() => businesses.code, { onDelete: "cascade" }),
  name: text("name").notNull(),
  price: doublePrecision("price").notNull().default(0),
  stock: integer("stock").notNull().default(0),
  sku: text("sku").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertProductSchema = createInsertSchema(products).omit({ createdAt: true });
export const selectProductSchema = createSelectSchema(products);
export type InsertProduct = z.infer<typeof insertProductSchema>;
export type DbProduct = typeof products.$inferSelect;
