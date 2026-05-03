import type { RequestHandler } from "express";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import { z } from "zod";

export const securityHeaders: RequestHandler[] = [
  helmet({
    contentSecurityPolicy: {
      useDefaults: true,
      directives: {
        defaultSrc: ["'self'"],
        baseUri: ["'self'"],
        objectSrc: ["'none'"],
        frameAncestors: ["'none'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", "data:"],
        connectSrc: ["'self'"],
        fontSrc: ["'self'", "data:"],
        formAction: ["'self'"],
        upgradeInsecureRequests: [],
      },
    },
    crossOriginEmbedderPolicy: false,
  }),
];

export const apiBodyLimit = expressJsonLimit(100 * 1024);

export const sensitiveRouteLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many requests" },
});

export const authLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many authentication attempts" },
});

export const merchantCreationLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many merchant creation attempts" },
});

export function sanitizeText(value: unknown, maxLength = 200) {
  const parsed = z.string().trim().max(maxLength).safeParse(value);
  if (!parsed.success) return null;
  return parsed.data.replace(/[<>]/g, "");
}

export function validateMerchantPayload(input: unknown) {
  return z.object({
    merchantId: z.string().min(3).max(64),
    name: z.string().min(1).max(120).transform((v: string) => v.replace(/[<>]/g, "")),
    comment: z.string().max(500).optional().transform((v: string | undefined) => (typeof v === "string" ? v.replace(/[<>]/g, "") : v)),
  }).safeParse(input);
}
