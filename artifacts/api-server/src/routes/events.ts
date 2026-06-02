import { Router, type Request, type Response } from "express";

const router = Router();

export type SSEClient = {
  res: Response;
  businessCode: string;
};

const clients = new Map<string, Set<Response>>();

export function addClient(businessCode: string, res: Response): void {
  if (!clients.has(businessCode)) clients.set(businessCode, new Set());
  clients.get(businessCode)!.add(res);
}

export function removeClient(businessCode: string, res: Response): void {
  clients.get(businessCode)?.delete(res);
  if (clients.get(businessCode)?.size === 0) clients.delete(businessCode);
}

export function broadcastToBusinessClients(businessCode: string, event: string, data: unknown): void {
  const group = clients.get(businessCode.toUpperCase());
  if (!group || group.size === 0) return;
  const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const res of group) {
    try { res.write(payload); } catch { group.delete(res); }
  }
}

router.get("/events/:code", (req: Request, res: Response) => {
  const code = (req.params["code"] as string).toUpperCase();

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");
  res.flushHeaders();

  res.write(`event: connected\ndata: ${JSON.stringify({ code })}\n\n`);

  const heartbeat = setInterval(() => {
    try { res.write(": ping\n\n"); } catch { clearInterval(heartbeat); }
  }, 25000);

  addClient(code, res);

  req.on("close", () => {
    clearInterval(heartbeat);
    removeClient(code, res);
  });
});

export default router;
