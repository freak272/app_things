import { Router } from "express";
import * as db from "../lib/dbStore";
import { requireAdminKey, ADMIN_KEY } from "../lib/adminAuth";

const router = Router();

router.get("/orders", requireAdminKey, async (_req, res) => {
  const biz = await db.getBusiness("MAIN01");
  if (!biz) { res.json([]); return; }
  const ords = await db.bizGetOrders("MAIN01");
  res.json(ords);
});

router.post("/order-form", async (req, res) => {
  const rawItems = req.body.items;
  const customer = req.body.customer;
  const phone = req.body.phone;

  if (!rawItems || typeof rawItems !== "string") {
    res.status(400).json({ error: "items is required (comma-separated text)" });
    return;
  }
  const parsed = rawItems.split(",").map((s: string) => s.trim()).filter(Boolean);
  if (parsed.length === 0) { res.status(400).json({ error: "No items provided" }); return; }

  const order = await db.bizCreateFreetextOrder("MAIN01", {
    customer: typeof customer === "string" ? customer : undefined,
    phone: typeof phone === "string" ? phone : undefined,
    items: parsed,
  });
  res.status(201).json(order);
});

router.post("/orders", async (req, res) => {
  const { customer, items } = req.body;
  if (!Array.isArray(items) || items.length === 0) {
    res.status(400).json({ error: "items array is required" });
    return;
  }
  const result = await db.bizCreateOrder("MAIN01", { customer, items });
  if (result.error) { res.status(400).json({ error: result.error }); return; }
  res.status(201).json(result.order);
});

router.post("/orders/:id/advance", requireAdminKey, async (req, res) => {
  const order = await db.bizAdvanceOrder("MAIN01", req.params["id"] as string);
  if (!order) { res.status(404).json({ error: "Order not found" }); return; }
  res.json(order);
});

export default router;
