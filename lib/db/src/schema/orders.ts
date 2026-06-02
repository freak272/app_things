import { pgTable, text, doublePrecision, jsonb, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { businesses } from "./businesses";

export type OrderItemJson = {
  productId: string;
  name: string;
  price: number;
  quantity: number;
};

export const orders = pgTable("orders", {
  id: text("id").primaryKey(),
  businessCode: text("business_code")
    .notNull()
    .references(() => businesses.code, { onDelete: "cascade" }),
  customer: text("customer").notNull().default("Walk-in"),
  phone: text("phone"),
  items: jsonb("items").notNull().$type<OrderItemJson[]>(),
  total: doublePrecision("total").notNull().default(0),
  status: text("status").notNull().default("NEW"),
  paymentStatus: text("payment_status").notNull().default("unpaid"),
  paystackReference: text("paystack_reference"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertOrderSchema = createInsertSchema(orders).omit({ createdAt: true });
export const selectOrderSchema = createSelectSchema(orders);
export type InsertOrder = z.infer<typeof insertOrderSchema>;
export type DbOrder = typeof orders.$inferSelect;
