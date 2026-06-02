import { Router } from "express";
import * as db from "../lib/dbStore";
import { requireAdminKey } from "../lib/adminAuth";

const router = Router();

router.get("/products", async (_req, res) => {
  const prods = await db.bizGetProducts("MAIN01");
  res.json(prods);
});

router.post("/products", requireAdminKey, async (req, res) => {
  const { name, price, stock, sku } = req.body;
  if (!name || typeof name !== "string") {
    res.status(400).json({ error: "name is required" });
    return;
  }
  const product = await db.bizAddProduct("MAIN01", { name, price: Number(price), stock: Number(stock ?? 0), sku });
  if (!product) { res.status(500).json({ error: "Failed to add product" }); return; }
  res.status(201).json(product);
});

router.delete("/products/:id", requireAdminKey, async (req, res) => {
  const ok = await db.bizDeleteProduct("MAIN01", req.params["id"] as string);
  if (!ok) { res.status(404).json({ error: "Product not found" }); return; }
  res.json({ ok: true });
});

export default router;
