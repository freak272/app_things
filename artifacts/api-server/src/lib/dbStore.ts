import { db } from "@workspace/db";
import { businesses, products, orders } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { logger } from "./logger";

export type BusinessProfile = {
  type: string | null;
  subtype: string | null;
  name: string;
  description?: string;
  themeColor?: string;
  emoji?: string;
  trackingEnabled?: boolean;
  logoUrl?: string;
  ownerName?: string;
  ownerEmail?: string;
  paystackSubaccountCode?: string;
  settlementBank?: string;
  accountNumber?: string;
};

export type Product = {
  id: string;
  name: string;
  price: number;
  stock: number;
  sku: string;
  createdAt: string;
};

export type OrderStatus = "NEW" | "PACKED" | "SHIPPED" | "DELIVERED";

export type OrderItem = {
  productId: string;
  name: string;
  price: number;
  quantity: number;
};

export type Order = {
  id: string;
  customer: string;
  phone?: string;
  items: OrderItem[];
  total: number;
  status: OrderStatus;
  paymentStatus: string;
  paystackReference?: string;
  createdAt: string;
};

export type BusinessData = {
  code: string;
  adminKey: string;
  profile: BusinessProfile;
};

export type StatsResult = {
  totalProducts: number;
  totalOrders: number;
  openOrders: number;
  deliveredRevenue: number;
  stockValue: number;
  ordersByStatus: Record<string, number>;
};

function newId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function generateCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
}

function matchContact(stored: string | undefined, search: string): boolean {
  if (!stored || !search) return false;
  const s = search.trim();
  if (s.includes("@")) return stored.toLowerCase() === s.toLowerCase();
  const normalize = (v: string) => v.replace(/\D/g, "");
  return normalize(stored).includes(normalize(s));
}

function rowToProfile(row: typeof businesses.$inferSelect): BusinessProfile {
  return {
    type: row.type as BusinessProfile["type"],
    subtype: row.subtype as BusinessProfile["subtype"],
    name: row.name,
    description: row.description ?? undefined,
    themeColor: row.themeColor ?? undefined,
    emoji: row.emoji ?? undefined,
    trackingEnabled: row.trackingEnabled ?? false,
    logoUrl: row.logoUrl ?? undefined,
    ownerName: row.ownerName ?? undefined,
    ownerEmail: row.ownerEmail ?? undefined,
    paystackSubaccountCode: row.paystackSubaccountCode ?? undefined,
    settlementBank: row.settlementBank ?? undefined,
    accountNumber: row.accountNumber ?? undefined,
  };
}

function rowToProduct(row: typeof products.$inferSelect): Product {
  return {
    id: row.id,
    name: row.name,
    price: row.price,
    stock: row.stock,
    sku: row.sku,
    createdAt: row.createdAt.toISOString(),
  };
}

function rowToOrder(row: typeof orders.$inferSelect): Order {
  return {
    id: row.id,
    customer: row.customer,
    phone: row.phone ?? undefined,
    items: (row.items as OrderItem[]) ?? [],
    total: row.total,
    status: row.status as OrderStatus,
    paymentStatus: row.paymentStatus,
    paystackReference: row.paystackReference ?? undefined,
    createdAt: row.createdAt.toISOString(),
  };
}

export async function getBusiness(code: string): Promise<BusinessData | null> {
  const rows = await db.select().from(businesses).where(eq(businesses.code, code.toUpperCase()));
  if (!rows[0]) return null;
  return { code: rows[0].code, adminKey: rows[0].adminKey, profile: rowToProfile(rows[0]) };
}

export async function registerBusiness(
  adminKey: string,
  profile: Partial<BusinessProfile>,
  fixedCode?: string,
): Promise<BusinessData> {
  let code = fixedCode ?? "";
  if (!code) {
    const existing = await db.select({ code: businesses.code }).from(businesses);
    const usedCodes = new Set(existing.map((r) => r.code));
    do { code = generateCode(); } while (usedCodes.has(code));
  }

  await db.insert(businesses).values({
    code,
    adminKey,
    name: profile.name ?? "My Business",
    type: profile.type ?? null,
    subtype: profile.subtype ?? null,
    description: profile.description ?? null,
    themeColor: profile.themeColor ?? null,
    emoji: profile.emoji ?? null,
    logoUrl: profile.logoUrl ?? null,
    ownerName: profile.ownerName ?? null,
    ownerEmail: profile.ownerEmail ?? null,
    trackingEnabled: profile.trackingEnabled ?? false,
  }).onConflictDoNothing();

  return { code, adminKey, profile: { ...profile, name: profile.name ?? "My Business", type: profile.type ?? null, subtype: profile.subtype ?? null } };
}

export async function updateBusinessProfile(code: string, update: Partial<BusinessProfile>): Promise<BusinessProfile | null> {
  const rows = await db.select().from(businesses).where(eq(businesses.code, code.toUpperCase()));
  if (!rows[0]) return null;

  const updateData: Record<string, unknown> = {};
  if (update.name !== undefined) updateData.name = update.name.trim() || "My Business";
  if (update.type !== undefined) updateData.type = update.type ?? null;
  if (update.subtype !== undefined) updateData.subtype = update.subtype ?? null;
  if (update.description !== undefined) updateData.description = update.description?.trim() ?? null;
  if (update.themeColor !== undefined) updateData.themeColor = update.themeColor ?? null;
  if (update.emoji !== undefined) updateData.emoji = update.emoji ?? null;
  if (update.logoUrl !== undefined) updateData.logoUrl = update.logoUrl ?? null;
  if (update.ownerName !== undefined) updateData.ownerName = update.ownerName ?? null;
  if (update.ownerEmail !== undefined) updateData.ownerEmail = update.ownerEmail ?? null;
  if (update.trackingEnabled !== undefined) updateData.trackingEnabled = update.trackingEnabled;

  const updated = await db.update(businesses).set(updateData).where(eq(businesses.code, code.toUpperCase())).returning();
  if (!updated[0]) return null;
  return rowToProfile(updated[0]);
}

export async function listBusinesses(): Promise<Array<{ code: string; name: string; type: string | null; subtype: string | null; emoji: string | null; trackingEnabled: boolean }>> {
  const rows = await db.select().from(businesses);
  return rows.map((r) => ({
    code: r.code,
    name: r.name,
    type: r.type,
    subtype: r.subtype,
    emoji: r.emoji,
    trackingEnabled: r.trackingEnabled,
  }));
}

export async function bizGetProducts(code: string): Promise<Product[]> {
  const rows = await db.select().from(products).where(eq(products.businessCode, code.toUpperCase()));
  return rows.map(rowToProduct).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export async function bizAddProduct(
  code: string,
  input: { name: string; price: number; stock?: number; sku?: string },
): Promise<Product | null> {
  const biz = await getBusiness(code);
  if (!biz) return null;

  const product = {
    id: newId(),
    businessCode: code.toUpperCase(),
    name: input.name.trim(),
    price: Number(input.price) || 0,
    stock: Math.max(0, Math.floor(Number(input.stock ?? 0))),
    sku: input.sku?.trim() || "SKU-" + Math.random().toString(36).slice(2, 7).toUpperCase(),
  };

  await db.insert(products).values(product);
  const rows = await db.select().from(products).where(eq(products.id, product.id));
  return rows[0] ? rowToProduct(rows[0]) : null;
}

export async function bizDeleteProduct(code: string, id: string): Promise<boolean> {
  const result = await db.delete(products).where(and(eq(products.id, id), eq(products.businessCode, code.toUpperCase()))).returning();
  return result.length > 0;
}

export async function bizGetOrders(code: string): Promise<Order[]> {
  const rows = await db.select().from(orders).where(eq(orders.businessCode, code.toUpperCase()));
  return rows.map(rowToOrder).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export async function bizCreateOrder(
  code: string,
  input: { customer?: string; phone?: string; items: Array<{ productId: string; quantity: number }>; paymentStatus?: string },
): Promise<{ order: Order; error?: string }> {
  if (!input.items || input.items.length === 0) return { order: null as unknown as Order, error: "No items in order" };

  const bizProducts = await bizGetProducts(code);
  const orderItems: OrderItem[] = [];

  for (const entry of input.items) {
    const p = bizProducts.find((x) => x.id === entry.productId);
    if (!p) return { order: null as unknown as Order, error: `Product not found: ${entry.productId}` };
    if (p.stock < entry.quantity) return { order: null as unknown as Order, error: `Insufficient stock for "${p.name}": ${p.stock} available` };
    orderItems.push({ productId: p.id, name: p.name, price: p.price, quantity: entry.quantity });
  }

  const total = orderItems.reduce((sum, it) => sum + it.price * it.quantity, 0);
  const id = newId();

  await db.insert(orders).values({
    id,
    businessCode: code.toUpperCase(),
    customer: (input.customer ?? "Walk-in").trim() || "Walk-in",
    phone: input.phone?.trim() || null,
    items: orderItems,
    total,
    status: "NEW",
    paymentStatus: input.paymentStatus ?? "unpaid",
  });

  for (const it of orderItems) {
    await db.update(products)
      .set({ stock: Math.max(0, (bizProducts.find((p) => p.id === it.productId)?.stock ?? 0) - it.quantity) })
      .where(and(eq(products.id, it.productId), eq(products.businessCode, code.toUpperCase())));
  }

  const rows = await db.select().from(orders).where(eq(orders.id, id));
  return { order: rowToOrder(rows[0]!) };
}

export async function bizCreateFreetextOrder(
  code: string,
  input: { customer?: string; phone?: string; items: string[] },
): Promise<Order | null> {
  const biz = await getBusiness(code);
  if (!biz) return null;

  const orderItems: OrderItem[] = input.items.map((s) => s.trim()).filter(Boolean).map((item) => ({
    productId: "freetext-" + newId(),
    name: item,
    price: 0,
    quantity: 1,
  }));

  const id = newId();
  await db.insert(orders).values({
    id,
    businessCode: code.toUpperCase(),
    customer: (input.customer ?? "Guest").trim() || "Guest",
    phone: input.phone?.trim() || null,
    items: orderItems,
    total: 0,
    status: "NEW",
  });

  const rows = await db.select().from(orders).where(eq(orders.id, id));
  return rows[0] ? rowToOrder(rows[0]) : null;
}

export async function bizAdvanceOrder(code: string, orderId: string): Promise<Order | null> {
  const rows = await db.select().from(orders).where(and(eq(orders.id, orderId), eq(orders.businessCode, code.toUpperCase())));
  if (!rows[0]) return null;

  const flow: OrderStatus[] = ["NEW", "PACKED", "SHIPPED", "DELIVERED"];
  const idx = flow.indexOf(rows[0].status as OrderStatus);
  if (idx < 0 || idx >= flow.length - 1) return rowToOrder(rows[0]);

  const nextStatus = flow[idx + 1]!;
  const updated = await db.update(orders).set({ status: nextStatus }).where(eq(orders.id, orderId)).returning();
  return updated[0] ? rowToOrder(updated[0]) : null;
}

export async function bizGetOrdersByContact(code: string, contact: string): Promise<Order[]> {
  const allOrders = await bizGetOrders(code);
  return allOrders.filter((o) => matchContact(o.phone, contact));
}

export async function bizGetStats(code: string): Promise<StatsResult | null> {
  const biz = await getBusiness(code);
  if (!biz) return null;

  const [prods, ords] = await Promise.all([bizGetProducts(code), bizGetOrders(code)]);

  const deliveredRevenue = ords.filter((o) => o.status === "DELIVERED").reduce((sum, o) => sum + o.total, 0);
  const stockValue = prods.reduce((sum, p) => sum + p.price * p.stock, 0);
  const openOrders = ords.filter((o) => o.status !== "DELIVERED").length;
  const ordersByStatus: Record<string, number> = { NEW: 0, PACKED: 0, SHIPPED: 0, DELIVERED: 0 };
  for (const o of ords) ordersByStatus[o.status] = (ordersByStatus[o.status] ?? 0) + 1;

  return {
    totalProducts: prods.length,
    totalOrders: ords.length,
    openOrders,
    deliveredRevenue,
    stockValue,
    ordersByStatus,
  };
}

export async function updateBusinessSubaccount(
  code: string,
  paystackSubaccountCode: string,
  settlementBank: string,
  accountNumber: string,
): Promise<boolean> {
  const result = await db
    .update(businesses)
    .set({ paystackSubaccountCode, settlementBank, accountNumber })
    .where(eq(businesses.code, code.toUpperCase()))
    .returning();
  return result.length > 0;
}

export async function setOrderPaystackReference(orderId: string, reference: string): Promise<void> {
  await db.update(orders).set({ paystackReference: reference }).where(eq(orders.id, orderId));
}

export async function getOrderByReference(reference: string, businessCode: string): Promise<Order | null> {
  const rows = await db
    .select()
    .from(orders)
    .where(and(eq(orders.paystackReference, reference), eq(orders.businessCode, businessCode.toUpperCase())));
  return rows[0] ? rowToOrder(rows[0]) : null;
}

export async function markOrderPaid(orderId: string, businessCode: string): Promise<Order | null> {
  const rows = await db
    .update(orders)
    .set({ paymentStatus: "paid", status: "NEW" })
    .where(and(eq(orders.id, orderId), eq(orders.businessCode, businessCode.toUpperCase())))
    .returning();
  return rows[0] ? rowToOrder(rows[0]) : null;
}

export async function seedDatabase(): Promise<void> {
  try {
    const existing = await db.select({ code: businesses.code }).from(businesses).limit(1);
    if (existing.length > 0) return;

    logger.info("Seeding database with demo businesses...");

    const adminKey = process.env.ADMIN_KEY ?? "mysecret123";
    await registerBusiness(adminKey, {
      type: "restaurant",
      subtype: "cafe",
      name: "The Daily Grind",
      description: "Specialty coffee, pastries & pour-overs. Open 7am–7pm daily.",
      themeColor: "amber",
      emoji: "☕",
      trackingEnabled: true,
    }, "MAIN01");

    await bizAddProduct("MAIN01", { name: "Cold Brew Concentrate", price: 14.99, stock: 48, sku: "CBC-001" });
    await bizAddProduct("MAIN01", { name: "Ceramic Pour-Over Kit", price: 34.50, stock: 15, sku: "CPK-002" });
    await bizAddProduct("MAIN01", { name: "Coffee Grinder Pro", price: 89.00, stock: 8, sku: "CGP-003" });

    const pizza = await registerBusiness("pizza123", {
      type: "restaurant",
      subtype: "pizza",
      name: "Mario's Pizzeria",
      description: "Wood-fired Neapolitan pizza since 1987. Dine-in & takeaway.",
      themeColor: "red",
      emoji: "🍕",
      trackingEnabled: true,
    });

    await bizAddProduct(pizza.code, { name: "Margherita Pizza", price: 16.99, stock: 30, sku: "PIZ-001" });
    await bizAddProduct(pizza.code, { name: "Pepperoni Pizza", price: 19.99, stock: 25, sku: "PIZ-002" });
    await bizAddProduct(pizza.code, { name: "Garlic Bread", price: 5.99, stock: 50, sku: "PIZ-003" });
    await bizAddProduct(pizza.code, { name: "Tiramisu", price: 7.99, stock: 20, sku: "PIZ-004" });

    logger.info("Database seeded successfully.");
  } catch (err) {
    logger.error({ err }, "Database seed failed — continuing without seed data.");
  }
}
