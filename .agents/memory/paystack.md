---
name: Paystack integration
description: Payment provider for South Africa — replaces Stripe entirely.
---

User is in South Africa where Stripe is unavailable. Using Paystack instead.

Routes: artifacts/api-server/src/routes/paystack.ts
- GET /api/paystack/plans — returns Free + Pro (R99/month) plans
- POST /api/paystack/checkout — initializes transaction, returns { url, reference }
- GET /api/paystack/verify/:reference — verifies payment after redirect

Flow: client POSTs email -> gets authorization_url -> redirect to Paystack -> callback to /web/payment/success?reference=xxx -> verify.

Amount: R99/month = 9900 kobo. Currency: ZAR.

Why: Stripe is not available in South Africa. Paystack supports ZAR.
How to apply: Never add Stripe. Keys are PAYSTACK_SECRET_KEY and PAYSTACK_PUBLIC_KEY.
