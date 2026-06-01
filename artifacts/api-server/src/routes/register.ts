import { Router } from "express";
import OpenAI from "openai";
import { store } from "../lib/store";
import { merchantCreationLimiter } from "../lib/security";

const router = Router();

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

function buildLogoPrompt(name: string, type: string, subtype: string): string {
  return `A clean, modern, professional logo for a business called "${name}". Business type: ${type}${subtype ? `, specifically ${subtype}` : ""}. Style: minimalist, flat design, bold shapes, vibrant colors. Simple icon-style graphic — no complex details. White background. No words or letters.`;
}

async function generateLogoB64(name: string, type: string, subtype: string): Promise<string | null> {
  const prompt = buildLogoPrompt(name, type, subtype);
  const response = await openai.images.generate({
    model: "gpt-image-1",
    prompt,
    n: 1,
    size: "1024x1024",
    quality: "medium",
  });

  const b64 = response.data?.[0]?.b64_json;
  if (b64) return `data:image/png;base64,${b64}`;

  const imageUrl = response.data?.[0]?.url;
  if (!imageUrl) return null;
  const imgRes = await fetch(imageUrl);
  if (!imgRes.ok) return null;
  const buffer = await imgRes.arrayBuffer();
  return `data:image/png;base64,${Buffer.from(buffer).toString("base64")}`;
}

router.post("/register/business", merchantCreationLimiter, async (req, res) => {
  const { adminKey, name, type, subtype, description, themeColor, emoji, ownerName, ownerEmail } = req.body;

  if (!adminKey || typeof adminKey !== "string" || adminKey.trim().length < 4) {
    res.status(400).json({ error: "Admin key must be at least 4 characters." });
    return;
  }
  if (!name || typeof name !== "string" || name.trim().length < 2) {
    res.status(400).json({ error: "Business name must be at least 2 characters." });
    return;
  }

  let logoUrl: string | undefined;
  try {
    const result = await generateLogoB64(name.trim(), type ?? "restaurant", subtype ?? "");
    if (result) logoUrl = result;
  } catch (err) {
    req.log?.warn({ err }, "Logo generation failed, continuing without logo");
  }

  const biz = store.registerBusiness(adminKey.trim(), {
    name: name.trim(),
    type: type || null,
    subtype: subtype || null,
    description: description?.trim() || undefined,
    themeColor: themeColor || undefined,
    emoji: emoji || undefined,
    trackingEnabled: true,
    logoUrl,
    ownerName: ownerName?.trim() || undefined,
    ownerEmail: ownerEmail?.trim() || undefined,
  });

  res.status(201).json({
    code: biz.code,
    adminKey: biz.adminKey,
    profile: biz.profile,
  });
});

router.post("/register/generate-logo", merchantCreationLimiter, async (req, res) => {
  const { name, type, subtype } = req.body;
  if (!name || typeof name !== "string" || name.trim().length < 2) {
    res.status(400).json({ error: "Business name is required." });
    return;
  }

  try {
    const logoUrl = await generateLogoB64(name.trim(), type ?? "restaurant", subtype ?? "");
    if (!logoUrl) {
      res.status(500).json({ error: "Logo generation failed." });
      return;
    }
    res.json({ logoUrl });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    req.log?.error({ err }, "Logo generation error");
    res.status(500).json({ error: `Logo generation failed: ${message}` });
  }
});

router.post("/register/customer", (req, res) => {
  const { name, contact } = req.body;
  if (!contact || typeof contact !== "string" || contact.trim().length < 3) {
    res.status(400).json({ error: "A valid phone number or email is required." });
    return;
  }
  res.status(201).json({
    customer: {
      name: (name ?? "").trim() || "Guest",
      contact: contact.trim(),
    },
  });
});

export default router;
