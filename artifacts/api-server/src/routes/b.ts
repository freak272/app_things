import { Router } from "express";
import * as db from "../lib/dbStore";

const router = Router();

async function requireBizAdminKey(
  req: import("express").Request,
  res: import("express").Response,
  code: string,
): Promise<boolean> {
  const biz = await db.getBusiness(code);
  if (!biz) { res.status(404).json({ error: "Business not found" }); return false; }
  const key = (req.headers["x-admin-key"] as string | undefined) ?? (req.query["key"] as string | undefined);
  if (key !== biz.adminKey) { res.status(403).json({ error: "Unauthorized: invalid admin key" }); return false; }
  return true;
}

router.post("/businesses", async (req, res) => {
  const { adminKey, name, type, subtype, description, themeColor, emoji, trackingEnabled } = req.body;
  if (!adminKey || typeof adminKey !== "string" || adminKey.trim().length < 4) {
    res.status(400).json({ error: "adminKey must be at least 4 characters" });
    return;
  }
  const biz = await db.registerBusiness(adminKey.trim(), { name, type, subtype, description, themeColor, emoji, trackingEnabled });
  res.status(201).json({ code: biz.code, adminKey: biz.adminKey, profile: biz.profile });
});

router.get("/businesses", async (_req, res) => {
  const list = await db.listBusinesses();
  res.json(list);
});

router.get("/b/:code/profile", async (req, res) => {
  const biz = await db.getBusiness(req.params.code);
  if (!biz) { res.status(404).json({ error: "Business not found" }); return; }
  res.json(biz.profile);
});

router.get("/b/:code/setup", async (req, res) => {
  if (!(await requireBizAdminKey(req, res, req.params.code))) return;
  const biz = await db.getBusiness(req.params.code);
  res.json({ code: biz!.code, profile: biz!.profile });
});

router.post("/b/:code/setup", async (req, res) => {
  const { code } = req.params;
  if (!(await requireBizAdminKey(req, res, code))) return;
  const { type, subtype, name, description, themeColor, emoji, trackingEnabled } = req.body;
  const updated = await db.updateBusinessProfile(code, {
    type, subtype, name, description, themeColor, emoji,
    trackingEnabled: trackingEnabled !== undefined ? Boolean(trackingEnabled) : undefined,
  });
  if (!updated) { res.status(404).json({ error: "Business not found" }); return; }
  res.json(updated);
});

router.get("/b/:code/products", async (req, res) => {
  const biz = await db.getBusiness(req.params.code);
  if (!biz) { res.status(404).json({ error: "Business not found" }); return; }
  const prods = await db.bizGetProducts(req.params.code);
  res.json(prods);
});

router.post("/b/:code/products", async (req, res) => {
  const { code } = req.params;
  if (!(await requireBizAdminKey(req, res, code))) return;
  const { name, price, stock, sku } = req.body;
  if (!name || typeof name !== "string") { res.status(400).json({ error: "name is required" }); return; }
  const product = await db.bizAddProduct(code, { name, price: Number(price), stock: Number(stock ?? 0), sku });
  if (!product) { res.status(404).json({ error: "Business not found" }); return; }
  res.status(201).json(product);
});

router.delete("/b/:code/products/:id", async (req, res) => {
  const { code, id } = req.params;
  if (!(await requireBizAdminKey(req, res, code))) return;
  const ok = await db.bizDeleteProduct(code, id);
  if (!ok) { res.status(404).json({ error: "Product not found" }); return; }
  res.json({ ok: true });
});

router.post("/b/:code/orders", async (req, res) => {
  const { code } = req.params;
  const { customer, items } = req.body;
  const result = await db.bizCreateOrder(code, { customer, items: items ?? [] });
  if (result.error) { res.status(400).json({ error: result.error }); return; }
  res.status(201).json(result.order);
});

router.post("/b/:code/order-form", async (req, res) => {
  const { code } = req.params;
  const { customer, phone, items: rawItems } = req.body;
  if (!rawItems || typeof rawItems !== "string") {
    res.status(400).json({ error: "items is required (comma-separated text)" });
    return;
  }
  const parsed = rawItems.split(",").map((s: string) => s.trim()).filter(Boolean);
  if (parsed.length === 0) { res.status(400).json({ error: "No items provided" }); return; }
  const order = await db.bizCreateFreetextOrder(code, {
    customer: typeof customer === "string" ? customer : undefined,
    phone: typeof phone === "string" ? phone : undefined,
    items: parsed,
  });
  if (!order) { res.status(404).json({ error: "Business not found" }); return; }
  res.status(201).json(order);
});

router.get("/b/:code/orders", async (req, res) => {
  const { code } = req.params;
  if (!(await requireBizAdminKey(req, res, code))) return;
  const ords = await db.bizGetOrders(code);
  res.json(ords);
});

router.post("/b/:code/orders/:id/advance", async (req, res) => {
  const { code, id } = req.params;
  if (!(await requireBizAdminKey(req, res, code))) return;
  const order = await db.bizAdvanceOrder(code, id);
  if (!order) { res.status(404).json({ error: "Order not found" }); return; }
  res.json(order);
});

router.get("/b/:code/my-orders", async (req, res) => {
  const { code } = req.params;
  const contact = (req.query.contact ?? req.query.phone ?? req.query.email) as string | undefined;
  if (!contact) { res.status(400).json({ error: "contact (phone or email) is required" }); return; }
  const ords = await db.bizGetOrdersByContact(code, contact);
  res.json(ords);
});

router.get("/my-orders", async (req, res) => {
  const contact = (req.query.contact ?? req.query.phone ?? req.query.email) as string | undefined;
  if (!contact) { res.status(400).json({ error: "contact (phone or email) is required" }); return; }
  const allBiz = await db.listBusinesses();
  const results = await Promise.all(allBiz.map((b) => db.bizGetOrdersByContact(b.code, contact)));
  res.json(results.flat());
});

router.get("/b/:code/stats", async (req, res) => {
  const { code } = req.params;
  if (!(await requireBizAdminKey(req, res, code))) return;
  const stats = await db.bizGetStats(code);
  if (!stats) { res.status(404).json({ error: "Business not found" }); return; }
  res.json(stats);
});

export default router;
