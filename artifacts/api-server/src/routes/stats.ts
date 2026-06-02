import { Router } from "express";
import * as db from "../lib/dbStore";
import { requireAdminKey } from "../lib/adminAuth";

const router = Router();

router.get("/stats", requireAdminKey, async (_req, res) => {
  const stats = await db.bizGetStats("MAIN01");
  if (!stats) { res.json({ totalProducts: 0, totalOrders: 0, openOrders: 0, deliveredRevenue: 0, stockValue: 0, ordersByStatus: {} }); return; }
  res.json(stats);
});

export default router;
