import { Router } from "express";
import * as db from "../lib/dbStore";
import { requireAdminKey } from "../lib/adminAuth";

const router = Router();

router.get("/business-profile", async (_req, res) => {
  const biz = await db.getBusiness("MAIN01");
  if (!biz) { res.json({ type: null, subtype: null, name: "My Business" }); return; }
  res.json(biz.profile);
});

router.get("/setup-business", requireAdminKey, async (_req, res) => {
  const biz = await db.getBusiness("MAIN01");
  if (!biz) { res.json({ type: null, subtype: null, name: "My Business", code: "MAIN01" }); return; }
  res.json({ ...biz.profile, code: biz.code });
});

router.post("/setup-business", requireAdminKey, async (req, res) => {
  const { type, subtype, name, description, themeColor, emoji } = req.body;
  const updated = await db.updateBusinessProfile("MAIN01", { type, subtype, name, description, themeColor, emoji });
  if (!updated) { res.status(404).json({ error: "Business not found" }); return; }
  res.json({ ...updated, code: "MAIN01" });
});

export default router;
