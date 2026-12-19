import type { IncomingMessage, ServerResponse } from "node:http";

interface VercelLikeResponse extends ServerResponse {
  status?: (code: number) => VercelLikeResponse;
  json?: (body: unknown) => void;
}

export default function handler(_req: IncomingMessage, res: VercelLikeResponse) {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  const statusFn = res.status;
  const jsonFn = res.json;
  if (typeof statusFn === "function" && typeof jsonFn === "function") {
    statusFn.call(res, 200);
    jsonFn.call(res, { ok: true });
    return;
  }
  res.statusCode = 200;
  res.end(JSON.stringify({ ok: true }));
}
