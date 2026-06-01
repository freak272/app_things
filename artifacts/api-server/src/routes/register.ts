import { Router } from "express";
import OpenAI from "openai";
import { store } from "../lib/store";
import { merchantCreationLimiter } from "../lib/security";

const router = Router();

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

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
    const bizType = type ?? "restaurant";
    const bizSubtype = subtype ?? "fastfood";
    const prompt = `A clean, modern, professional logo for a business called "${name.trim()}". 
Business type: ${bizType}${bizSubtype ? `, specifically ${bizSubtype}` : ""}. 
Style: minimalist, flat design, bold typography, vibrant colors. 
The logo should look great as a small icon — simple shapes, no complex details. 
White or transparent background. No text other than possibly the first letter or abbreviation.`;

    const response = await openai.images.generate({
      model: "dall-e-3",
      prompt,
      n: 1,
      size: "1024x1024",
      response_format: "b64_json",
      quality: "standard",
    });

    const b64 = response.data?.[0]?.b64_json;
    if (b64) {
      logoUrl = `data:image/png;base64,${b64}`;
    }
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
    const bizType = type ?? "restaurant";
    const bizSubtype = subtype ?? "fastfood";
    const prompt = `A clean, modern, professional logo for a business called "${name.trim()}". 
Business type: ${bizType}${bizSubtype ? `, specifically ${bizSubtype}` : ""}. 
Style: minimalist, flat design, bold typography, vibrant colors. 
The logo should look great as a small icon — simple shapes, no complex details. 
White or transparent background. No text other than possibly the first letter or abbreviation.`;

    const response = await openai.images.generate({
      model: "dall-e-3",
      prompt,
      n: 1,
      size: "1024x1024",
      response_format: "b64_json",
      quality: "standard",
    });

    const b64 = response.data?.[0]?.b64_json;
    if (!b64) {
      res.status(500).json({ error: "Logo generation failed." });
      return;
    }

    res.json({ logoUrl: `data:image/png;base64,${b64}` });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    const status = (err as { status?: number }).status;
    req.log?.error({ err, message, status }, "Logo generation error");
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
