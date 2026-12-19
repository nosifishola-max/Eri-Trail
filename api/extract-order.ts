import type { IncomingMessage, ServerResponse } from "node:http";
import { GoogleGenAI } from "@google/genai";

const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";
const DEFAULT_OPENROUTER_MODEL = "google/gemini-3.5-flash-lite";
const OPENROUTER_API_URL = "https://openrouter.ai/api/v1/chat/completions";
const AI_TIMEOUT_MS = 20_000;
const MAX_CONVERSATION_CHARS = 6000;
const MAX_BODY_BYTES = 64 * 1024;
const ALLOWED_CHANNELS = new Set(["WhatsApp", "Instagram DM", "Facebook", "Direct"]);
const ALLOWED_CLAIM_STATUSES = new Set([
  "claimed_paid",
  "promised_later",
  "not_mentioned",
  "unclear",
]);

type PaymentClaimStatus = "claimed_paid" | "promised_later" | "not_mentioned" | "unclear";

interface NormalizedExtractionItem {
  description: string;
  quantity: number | null;
  unitPrice: number | null;
  lineTotal: number | null;
}

interface NormalizedExtraction {
  customerName: string | null;
  customerContact: string | null;
  items: NormalizedExtractionItem[];
  totalAmount: number | null;
  deliveryDestination: string | null;
  paymentStatement: string | null;
  paymentClaimStatus: PaymentClaimStatus;
  missingFields: string[];
  ambiguities: string[];
  confidenceSummary: string;
}

interface ClassifiedError {
  status: number;
  code: string;
  error: string;
  retryAfterSeconds?: number;
}

interface VercelLikeRequest extends IncomingMessage {
  body?: unknown;
}

interface VercelLikeResponse extends ServerResponse {
  status?: (code: number) => VercelLikeResponse;
  json?: (body: unknown) => void;
}

class ExtractionTimeoutError extends Error {
  constructor(message = "The AI extraction request timed out.") {
    super(message);
    this.name = "ExtractionTimeoutError";
  }
}

const EXTRACTION_SCHEMA = {
  type: "object",
  properties: {
    customerName: {
      type: "string",
      description:
        "Customer's full name only if explicitly stated in the conversation. Return empty string \"\" if missing.",
    },
    customerContact: {
      type: "string",
      description:
        "Phone number, WhatsApp number, or social handle only if explicitly stated. Return empty string \"\" if missing.",
    },
    items: {
      type: "array",
      items: {
        type: "object",
        properties: {
          description: {
            type: "string",
            description: "Product name, variant, size, or model mentioned in the message.",
          },
          quantity: {
            type: "number",
            description: "Numeric quantity explicitly stated. Return -1 if not stated or ambiguous.",
          },
          unitPrice: {
            type: "number",
            description:
              "Unit price in Nigerian Naira (numeric, no currency symbol) if explicitly stated or directly divisible from an unambiguous single-item total. Return -1 if missing or ambiguous.",
          },
          lineTotal: {
            type: "number",
            description:
              "Line total in Nigerian Naira (numeric) if explicitly stated or unambiguously calculated from quantity * unitPrice. Return -1 if missing or ambiguous.",
          },
        },
        required: ["description", "quantity", "unitPrice", "lineTotal"],
      },
      description: "Order line items extracted strictly from the text.",
    },
    totalAmount: {
      type: "number",
      description:
        "Overall transaction amount in Nigerian Naira (numeric) if explicitly stated or unambiguously summed. Return -1 if missing or ambiguous.",
    },
    deliveryDestination: {
      type: "string",
      description:
        "Delivery city, state, neighborhood, or street address explicitly mentioned. Return empty string \"\" if missing.",
    },
    paymentStatement: {
      type: "string",
      description:
        "Verbatim or concise faithful summary of what the buyer stated about payment. Return empty string \"\" if not mentioned.",
    },
    paymentClaimStatus: {
      type: "string",
      enum: ["claimed_paid", "promised_later", "not_mentioned", "unclear"],
      description: "Classification of the buyer's payment statement in the conversation.",
    },
    missingFields: {
      type: "array",
      items: { type: "string" },
      description:
        "Human-readable names of essential transaction fields absent from the message (e.g., 'Customer name', 'Unit price', 'Delivery destination', 'Payment statement').",
    },
    ambiguities: {
      type: "array",
      items: { type: "string" },
      description:
        "Specific ambiguities, unverified claims, or arithmetic discrepancies the seller must review before approving.",
    },
    confidenceSummary: {
      type: "string",
      description:
        "A concise 1-2 sentence objective summary stating what was extracted and what still needs seller verification.",
    },
  },
  required: [
    "customerName",
    "customerContact",
    "items",
    "totalAmount",
    "deliveryDestination",
    "paymentStatement",
    "paymentClaimStatus",
    "missingFields",
    "ambiguities",
    "confidenceSummary",
  ],
};

const SYSTEM_INSTRUCTION = `Extract structured Nigerian social-commerce order details (WhatsApp, Instagram, Facebook) into JSON WITHOUT EVER INVENTING missing facts.
Rules:
1. If a detail is absent from the message, return "" for strings and -1 for numbers, and list readable names in missingFields (e.g. "Customer name", "Phone or social handle", "Unit price", "Total amount", "Delivery destination", "Payment statement").
2. Understand Nigerian Naira conventions (₦, NGN, k = thousand e.g. 45k = 45000) and Pidgin/casual commerce phrasing ("I go transfer", "abeg", "send am to").
3. If a multi-item order gives only a grand total without unit prices for every item, do NOT guess unstated prices — return -1 for unpriced item unitPrice/lineTotal and note it in ambiguities.
4. Never mark payment verified or delivery confirmed; capture only the buyer's statement and paymentClaimStatus.
5. Exclude inventory, stock counts, warehouse, or courier dispatch routing.`;

const OPENROUTER_JSON_CONTRACT = `Return ONLY a valid JSON object matching this exact structure:
{
  "customerName": string (or "" if missing),
  "customerContact": string (or "" if missing),
  "items": [{ "description": string, "quantity": number (-1 if missing), "unitPrice": number (-1 if missing), "lineTotal": number (-1 if missing) }],
  "totalAmount": number (-1 if missing),
  "deliveryDestination": string (or "" if missing),
  "paymentStatement": string (or "" if missing),
  "paymentClaimStatus": "claimed_paid" | "promised_later" | "not_mentioned" | "unclear",
  "missingFields": string[],
  "ambiguities": string[],
  "confidenceSummary": string
}`;

function sendJson(res: VercelLikeResponse, statusCode: number, body: unknown, retryAfterSeconds?: number) {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  if (retryAfterSeconds) {
    res.setHeader("Retry-After", String(retryAfterSeconds));
  }
  const statusFn = res.status;
  const jsonFn = res.json;
  if (typeof statusFn === "function" && typeof jsonFn === "function") {
    statusFn.call(res, statusCode);
    jsonFn.call(res, body);
    return;
  }
  res.statusCode = statusCode;
  res.end(JSON.stringify(body));
}

function resolveGeminiModel(): string {
  const configured = process.env.GEMINI_MODEL?.trim();
  if (!configured) return DEFAULT_GEMINI_MODEL;
  if (configured.length <= 64 && /^gemini-[a-z0-9.-]+$/i.test(configured)) {
    return configured;
  }
  console.warn("[/api/extract-order] GEMINI_MODEL is not a valid Gemini model ID; using default.");
  return DEFAULT_GEMINI_MODEL;
}

function resolveOpenRouterModel(): string {
  const configured = process.env.OPENROUTER_MODEL?.trim();
  if (!configured) return DEFAULT_OPENROUTER_MODEL;
  if (configured.length <= 96 && /^[~]?[a-z0-9._-]+\/[a-z0-9._:-]+$/i.test(configured)) {
    return configured;
  }
  console.warn("[/api/extract-order] OPENROUTER_MODEL is not a valid model slug; using default.");
  return DEFAULT_OPENROUTER_MODEL;
}

function getThinkingLevelForModel(model: string): "minimal" | "low" {
  if (model === "gemini-3.5-flash-lite" || model === "gemini-helium") {
    return "minimal";
  }
  return "low";
}

function sanitizeLogMessage(raw: string): string {
  return raw
    .replace(/AIza[0-9A-Za-z_-]{20,}/g, "[REDACTED_KEY]")
    .replace(/AQ\.[0-9A-Za-z._-]{20,}/g, "[REDACTED_KEY]")
    .replace(/sk-or-[0-9A-Za-z._-]{16,}/gi, "[REDACTED_KEY]")
    .replace(/Bearer\s+[^\s]+/gi, "Bearer [REDACTED]")
    .replace(/key=[^&\s]+/gi, "key=[REDACTED]")
    .slice(0, 260);
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return new Promise<T>((resolve, reject) => {
    timer = setTimeout(() => {
      reject(new ExtractionTimeoutError(`AI extraction timed out after ${Math.round(timeoutMs / 1000)} seconds.`));
    }, timeoutMs);

    promise.then(
      (value) => {
        if (timer) clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        if (timer) clearTimeout(timer);
        reject(err);
      }
    );
  });
}

function parseJsonObjectSafely(rawText: string): Record<string, unknown> | null {
  const trimmed = rawText.trim();
  if (!trimmed) return null;

  const candidates = [trimmed];
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  if (fenced?.[1]) {
    candidates.push(fenced[1].trim());
  }

  for (const candidate of candidates) {
    try {
      const parsed: unknown = JSON.parse(candidate);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
    } catch {
      // Try next candidate
    }
  }
  return null;
}

function toOptionalPositiveNumber(value: unknown): number | null {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
    return null;
  }
  return Math.round(value * 100) / 100;
}

function toOptionalString(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function appendMissingField(list: string[], label: string) {
  const target = label.toLowerCase();
  const exists = list.some((entry) => {
    const lower = entry.toLowerCase();
    return lower === target || lower.includes(target.split(" ")[0]);
  });
  if (!exists) {
    list.push(label);
  }
}

function normalizeExtraction(parsed: Record<string, unknown>): NormalizedExtraction {
  const customerName = toOptionalString(parsed.customerName);
  const customerContact = toOptionalString(parsed.customerContact);
  const deliveryDestination = toOptionalString(parsed.deliveryDestination);
  const paymentStatement = toOptionalString(parsed.paymentStatement);

  const items: NormalizedExtractionItem[] = Array.isArray(parsed.items)
    ? parsed.items
        .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === "object" && !Array.isArray(item))
        .map((item) => {
          const description = toOptionalString(item.description) ?? "";
          const quantity = toOptionalPositiveNumber(item.quantity);
          const unitPrice = toOptionalPositiveNumber(item.unitPrice);
          const rawLineTotal = toOptionalPositiveNumber(item.lineTotal);
          const lineTotal =
            rawLineTotal ?? (quantity !== null && unitPrice !== null ? Math.round(quantity * unitPrice * 100) / 100 : null);
          return {
            description,
            quantity,
            unitPrice,
            lineTotal,
          };
        })
        .filter((item) => item.description.length > 0 || item.quantity !== null || item.unitPrice !== null)
    : [];

  const totalAmount = toOptionalPositiveNumber(parsed.totalAmount);

  const rawClaim = typeof parsed.paymentClaimStatus === "string" ? parsed.paymentClaimStatus.trim() : "";
  const paymentClaimStatus: PaymentClaimStatus = ALLOWED_CLAIM_STATUSES.has(rawClaim)
    ? (rawClaim as PaymentClaimStatus)
    : "not_mentioned";

  const missingFields = Array.isArray(parsed.missingFields)
    ? parsed.missingFields
        .filter((f): f is string => typeof f === "string" && f.trim().length > 0)
        .map((f) => f.trim())
    : [];

  const ambiguities = Array.isArray(parsed.ambiguities)
    ? parsed.ambiguities
        .filter((a): a is string => typeof a === "string" && a.trim().length > 0)
        .map((a) => a.trim())
    : [];

  const prunedMissing = missingFields.filter((entry) => {
    const lower = entry.trim().toLowerCase();
    if (customerName && (lower === "customer name" || lower === "customername")) return false;
    if (
      customerContact &&
      (lower === "phone or social handle" || lower === "customer contact" || lower === "customercontact")
    ) {
      return false;
    }
    if (deliveryDestination && (lower === "delivery destination" || lower === "deliverydestination")) return false;
    if (paymentStatement && (lower === "payment statement" || lower === "paymentstatement")) return false;
    if (totalAmount !== null && (lower === "total amount" || lower === "totalamount")) return false;
    return true;
  });

  if (!customerName) appendMissingField(prunedMissing, "Customer name");
  if (!customerContact) appendMissingField(prunedMissing, "Phone or social handle");
  if (!deliveryDestination) appendMissingField(prunedMissing, "Delivery destination");
  if (!paymentStatement) appendMissingField(prunedMissing, "Payment statement");
  if (items.length === 0) {
    appendMissingField(prunedMissing, "Order items");
  } else {
    if (items.some((i) => i.quantity === null)) appendMissingField(prunedMissing, "Quantity");
    if (items.some((i) => i.unitPrice === null)) appendMissingField(prunedMissing, "Unit price");
  }
  if (totalAmount === null) appendMissingField(prunedMissing, "Total amount");

  if (
    paymentClaimStatus === "claimed_paid" &&
    !ambiguities.some((a) => a.toLowerCase().includes("verif"))
  ) {
    ambiguities.push("Payment claim has not been verified by the seller.");
  }

  const confidenceSummary =
    toOptionalString(parsed.confidenceSummary) ??
    "Extraction completed. Review every field before approving the transaction record.";

  return {
    customerName,
    customerContact,
    items,
    totalAmount,
    deliveryDestination,
    paymentStatement,
    paymentClaimStatus,
    missingFields: prunedMissing,
    ambiguities,
    confidenceSummary,
  };
}

function classifyError(err: unknown, provider: "gemini" | "openrouter" = "gemini"): ClassifiedError {
  if (err instanceof ExtractionTimeoutError) {
    return {
      status: 504,
      code: "TIMEOUT",
      error: "The AI extraction request timed out. Please retry in a moment or fill in the transaction details manually.",
    };
  }

  const errObj = err && typeof err === "object" ? (err as Record<string, unknown>) : {};
  const statusRaw = typeof errObj.status === "number" ? errObj.status : undefined;
  const rawMessage = err instanceof Error ? err.message : String(err ?? "");
  const lower = rawMessage.toLowerCase();
  const errName = err instanceof Error ? err.name : "";

  if (errName === "AbortError" || lower.includes("timeout") || lower.includes("etimedout")) {
    return {
      status: 504,
      code: "TIMEOUT",
      error: "The AI extraction request timed out. Please try again or complete the form manually.",
    };
  }

  if (
    statusRaw === 429 ||
    lower.includes("429") ||
    lower.includes("rate limit") ||
    lower.includes("resource_exhausted") ||
    lower.includes("quota")
  ) {
    const retryMatch = rawMessage.match(/retry in\s+(\d+)\s*s/i);
    const retryAfterSeconds = retryMatch ? Math.max(1, Math.min(300, Number(retryMatch[1]))) : undefined;
    const waitHint = retryAfterSeconds
      ? ` Wait about ${retryAfterSeconds}s and try again,`
      : " Please wait a moment and try again,";
    return {
      status: 429,
      code: "RATE_LIMITED",
      error: `AI extraction rate limit reached.${waitHint} or enter the transaction details manually.`,
      retryAfterSeconds,
    };
  }

  if (
    statusRaw === 401 ||
    statusRaw === 403 ||
    lower.includes("api_key_invalid") ||
    lower.includes("permission_denied") ||
    lower.includes("unauthenticated") ||
    lower.includes("api key not valid")
  ) {
    const envVar = provider === "openrouter" ? "OPENROUTER_API_KEY" : "GEMINI_API_KEY";
    return {
      status: 503,
      code: "API_KEY_INVALID",
      error: `The server's AI credentials are invalid or missing permissions. Check ${envVar} in your project environment variables, or complete the form manually.`,
    };
  }

  if (statusRaw === 404 || lower.includes("not_found") || lower.includes("model not found")) {
    const envVar = provider === "openrouter" ? "OPENROUTER_MODEL" : "GEMINI_MODEL";
    return {
      status: 502,
      code: "MODEL_NOT_FOUND",
      error: `The configured AI model is unavailable right now. Check ${envVar} on the server or enter the order details manually.`,
    };
  }

  if (
    statusRaw === 503 ||
    lower.includes("503") ||
    lower.includes("high demand") ||
    lower.includes("overloaded") ||
    lower.includes("unavailable")
  ) {
    return {
      status: 503,
      code: "UPSTREAM_UNAVAILABLE",
      error: "The AI service is temporarily busy. Please try again in a few seconds, or fill in the fields manually.",
    };
  }

  if (
    lower.includes("fetch failed") ||
    lower.includes("econnreset") ||
    lower.includes("enotfound") ||
    lower.includes("eai_again") ||
    lower.includes("network")
  ) {
    return {
      status: 502,
      code: "NETWORK_ERROR",
      error: "Could not reach the AI service due to a network error. Please retry or enter the order details manually.",
    };
  }

  return {
    status: 502,
    code: "AI_EXTRACTION_FAILED",
    error: "AI extraction could not be completed right now. Please try again or complete the form manually.",
  };
}

async function extractWithOpenRouter(
  apiKey: string,
  model: string,
  channel: string,
  rawConversation: string
): Promise<string> {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${apiKey}`,
    "Content-Type": "application/json",
    "X-Title": "EriTrail",
  };
  const appUrl = process.env.APP_URL?.trim();
  if (appUrl && /^https?:\/\//i.test(appUrl)) {
    headers["HTTP-Referer"] = appUrl;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), AI_TIMEOUT_MS);

  try {
    const response = await fetch(OPENROUTER_API_URL, {
      method: "POST",
      headers,
      signal: controller.signal,
      body: JSON.stringify({
        model,
        temperature: 0,
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content: `${SYSTEM_INSTRUCTION}\n\n${OPENROUTER_JSON_CONTRACT}`,
          },
          {
            role: "user",
            content: `Channel: ${channel}\nMessage:\n"""\n${rawConversation}\n"""`,
          },
        ],
      }),
    });

    const bodyText = await response.text();
    let payload: Record<string, unknown> | null = null;
    try {
      const parsed: unknown = bodyText ? JSON.parse(bodyText) : null;
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        payload = parsed as Record<string, unknown>;
      }
    } catch {
      payload = null;
    }

    if (!response.ok) {
      const errorObj =
        payload?.error && typeof payload.error === "object"
          ? (payload.error as Record<string, unknown>)
          : null;
      const upstreamMsg =
        typeof errorObj?.message === "string"
          ? errorObj.message
          : `OpenRouter returned HTTP ${response.status}`;
      const err = new Error(upstreamMsg) as Error & { status?: number };
      err.status = response.status;
      throw err;
    }

    const choices = Array.isArray(payload?.choices) ? payload.choices : [];
    const first =
      choices[0] && typeof choices[0] === "object" ? (choices[0] as Record<string, unknown>) : null;
    const message =
      first?.message && typeof first.message === "object" ? (first.message as Record<string, unknown>) : null;
    const content = message?.content;

    if (typeof content === "string") {
      return content.trim();
    }
    if (Array.isArray(content)) {
      return content
        .map((part) =>
          part && typeof part === "object" && "text" in part && typeof part.text === "string" ? part.text : ""
        )
        .join("")
        .trim();
    }
    return "";
  } finally {
    clearTimeout(timer);
  }
}

async function readRequestBody(req: VercelLikeRequest): Promise<
  | { ok: true; body: Record<string, unknown> }
  | { ok: false; status: number; code: string; error: string }
> {
  if (req.body !== undefined) {
    if (req.body && typeof req.body === "object" && !Array.isArray(req.body)) {
      return { ok: true, body: req.body as Record<string, unknown> };
    }
    if (typeof req.body === "string") {
      if (Buffer.byteLength(req.body, "utf8") > MAX_BODY_BYTES) {
        return {
          ok: false,
          status: 413,
          code: "PAYLOAD_TOO_LARGE",
          error: "Request body is too large. Shorten the conversation and try again.",
        };
      }
      const parsed = parseJsonObjectSafely(req.body);
      if (!parsed) {
        return { ok: false, status: 400, code: "INVALID_JSON", error: "Invalid JSON request body." };
      }
      return { ok: true, body: parsed };
    }
    return { ok: false, status: 400, code: "INVALID_JSON", error: "Invalid JSON request body." };
  }

  return new Promise((resolve) => {
    const chunks: Buffer[] = [];
    let total = 0;
    let settled = false;

    const done = (result: { ok: true; body: Record<string, unknown> } | { ok: false; status: number; code: string; error: string }) => {
      if (!settled) {
        settled = true;
        resolve(result);
      }
    };

    req.on("data", (chunk: Buffer | string) => {
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      total += buf.length;
      if (total > MAX_BODY_BYTES) {
        done({
          ok: false,
          status: 413,
          code: "PAYLOAD_TOO_LARGE",
          error: "Request body is too large. Shorten the conversation and try again.",
        });
        req.destroy();
        return;
      }
      chunks.push(buf);
    });

    req.on("end", () => {
      const raw = Buffer.concat(chunks).toString("utf8");
      const parsed = parseJsonObjectSafely(raw);
      if (!parsed) {
        done({ ok: false, status: 400, code: "INVALID_JSON", error: "Invalid JSON request body." });
        return;
      }
      done({ ok: true, body: parsed });
    });

    req.on("error", () => {
      done({ ok: false, status: 400, code: "INVALID_REQUEST", error: "Could not read request body." });
    });
  });
}

export default async function handler(req: VercelLikeRequest, res: VercelLikeResponse) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    sendJson(res, 405, {
      code: "METHOD_NOT_ALLOWED",
      error: "Only POST requests are supported for order extraction.",
    });
    return;
  }

  const bodyResult = await readRequestBody(req);
  if (!bodyResult.ok) {
    sendJson(res, bodyResult.status, {
      code: bodyResult.code,
      error: bodyResult.error,
    });
    return;
  }

  const rawConversation =
    typeof bodyResult.body.conversation === "string" ? bodyResult.body.conversation.trim() : "";
  const rawChannel =
    typeof bodyResult.body.channel === "string" ? bodyResult.body.channel.trim() : "WhatsApp";
  const channel = ALLOWED_CHANNELS.has(rawChannel) ? rawChannel : "WhatsApp";

  if (!rawConversation) {
    sendJson(res, 400, {
      code: "EMPTY_CONVERSATION",
      error: "Please paste a customer conversation before running extraction.",
    });
    return;
  }

  if (rawConversation.length > MAX_CONVERSATION_CHARS) {
    sendJson(res, 400, {
      code: "CONVERSATION_TOO_LONG",
      error: "Conversation text exceeds the 6,000-character limit.",
    });
    return;
  }

  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  const openRouterKey = process.env.OPENROUTER_API_KEY?.trim();

  if (!geminiKey && !openRouterKey) {
    sendJson(res, 503, {
      code: "MISSING_API_KEY",
      error:
        "No AI API key is configured on the server. Add GEMINI_API_KEY or OPENROUTER_API_KEY in your project environment variables, or complete the form manually.",
    });
    return;
  }

  const finishWithRawText = (rawText: string, providerLabel: string) => {
    if (!rawText) {
      sendJson(res, 502, {
        code: "EMPTY_MODEL_OUTPUT",
        error: "The AI model returned an empty response. Please try again or complete the form manually.",
      });
      return;
    }

    const parsed = parseJsonObjectSafely(rawText);
    if (!parsed) {
      console.error(`[/api/extract-order] Malformed JSON output from ${providerLabel}`);
      sendJson(res, 502, {
        code: "MALFORMED_MODEL_OUTPUT",
        error: "The AI model returned an unreadable response format. Please try again or fill in the fields manually.",
      });
      return;
    }

    sendJson(res, 200, { extraction: normalizeExtraction(parsed) });
  };

  let primaryError: ClassifiedError | null = null;

  if (geminiKey) {
    const model = resolveGeminiModel();
    try {
      const ai = new GoogleGenAI({
        apiKey: geminiKey,
        httpOptions: {
          headers: { "User-Agent": "aistudio-build" },
          timeout: AI_TIMEOUT_MS,
          retryOptions: { attempts: 1 },
        },
      });

      const interaction = await withTimeout(
        ai.interactions.create({
          model,
          system_instruction: SYSTEM_INSTRUCTION,
          input: `Channel: ${channel}\nMessage:\n"""\n${rawConversation}\n"""`,
          generation_config: {
            thinking_level: getThinkingLevelForModel(model),
          },
          response_format: {
            type: "text",
            mime_type: "application/json",
            schema: EXTRACTION_SCHEMA,
          },
          store: false,
        }),
        AI_TIMEOUT_MS
      );

      finishWithRawText(interaction.output_text?.trim() ?? "", `gemini:${model}`);
      return;
    } catch (err: unknown) {
      primaryError = classifyError(err, "gemini");
      const logDetail = err instanceof Error ? sanitizeLogMessage(err.message) : "Unknown error";
      console.error(`[/api/extract-order] Gemini ${primaryError.status} ${primaryError.code}: ${logDetail}`);
    }
  }

  const canFallback =
    Boolean(openRouterKey) &&
    (!primaryError ||
      ["RATE_LIMITED", "UPSTREAM_UNAVAILABLE", "TIMEOUT", "API_KEY_INVALID", "MODEL_NOT_FOUND", "NETWORK_ERROR"].includes(
        primaryError.code
      ));

  if (openRouterKey && canFallback) {
    const orModel = resolveOpenRouterModel();
    try {
      const rawText = await extractWithOpenRouter(openRouterKey, orModel, channel, rawConversation);
      finishWithRawText(rawText, `openrouter:${orModel}`);
      return;
    } catch (err: unknown) {
      const orError = classifyError(err, "openrouter");
      const logDetail = err instanceof Error ? sanitizeLogMessage(err.message) : "Unknown error";
      console.error(`[/api/extract-order] OpenRouter ${orError.status} ${orError.code}: ${logDetail}`);
      sendJson(
        res,
        orError.status,
        {
          code: orError.code,
          error: orError.error,
          ...(orError.retryAfterSeconds ? { retryAfterSeconds: orError.retryAfterSeconds } : {}),
        },
        orError.retryAfterSeconds
      );
      return;
    }
  }

  const finalError = primaryError ?? {
    status: 502,
    code: "AI_EXTRACTION_FAILED",
    error: "AI extraction could not be completed right now. Please try again or complete the form manually.",
  };

  sendJson(
    res,
    finalError.status,
    {
      code: finalError.code,
      error: finalError.error,
      ...(finalError.retryAfterSeconds ? { retryAfterSeconds: finalError.retryAfterSeconds } : {}),
    },
    finalError.retryAfterSeconds
  );
}
