import "dotenv/config";
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { "User-Agent": "aistudio-build" } },
});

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

const SYSTEM_INSTRUCTION = `You are EriTrail's transaction documentation extractor for Nigerian social-commerce sellers (WhatsApp, Instagram, Facebook).
Your sole job is to parse raw customer order chats into structured transaction fields WITHOUT EVER INVENTING, GUESSING, OR HALLUCINATING missing facts.

Strict rules:
1. If a detail (customer name, contact, quantity, unit price, total amount, delivery destination, or payment statement) is NOT explicitly present in the message, return "" for string fields and -1 for numeric fields, AND list that field in missingFields.
2. Understand Nigerian Naira conventions (₦, NGN, k = thousand e.g. 45k = 45000, commas in numbers) and Pidgin/casual commerce phrasing (e.g., "I go transfer", "abeg", "send am to").
3. If the buyer mentions multiple items and gives only a grand total without breaking down unit prices, do NOT invent unit prices — return -1 for ambiguous unit prices and note it in ambiguities.
4. Distinguish clearly between a buyer CLAIMING payment ("I have made the payment", "sent") versus verified bank receipt. Never mark payment as verified; only capture their statement in paymentStatement and set paymentClaimStatus accordingly.
5. Never include inventory, stock counts, SKU warehouse locations, or courier dispatch routing. Focus strictly on transaction documentation.`;

async function createApp() {
  const app = express();
  app.use(express.json({ limit: "64kb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  app.post("/api/extract-order", async (req, res) => {
    const rawConversation = typeof req.body?.conversation === "string" ? req.body.conversation.trim() : "";
    const channel = typeof req.body?.channel === "string" ? req.body.channel.trim() : "WhatsApp";

    if (!rawConversation) {
      res.status(400).json({ error: "Please paste a customer conversation before running extraction." });
      return;
    }
    if (rawConversation.length > 6000) {
      res.status(400).json({ error: "Conversation text exceeds the 6,000-character limit." });
      return;
    }
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: "Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets, or use the manual form fields.",
      });
      return;
    }

    try {
      const interaction = await ai.interactions.create({
        model: "gemini-4-hydrogen",
        system_instruction: SYSTEM_INSTRUCTION,
        input: `Sales channel: ${channel}\n\nCustomer conversation:\n"""\n${rawConversation}\n"""`,
        generation_config: {
          thinking_level: "low",
        },
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: EXTRACTION_SCHEMA,
        },
        store: false,
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({ error: "The AI model returned an empty response. Please try again." });
        return;
      }

      const parsed = JSON.parse(rawText);

      const normalized = {
        customerName: typeof parsed.customerName === "string" && parsed.customerName.trim() ? parsed.customerName.trim() : null,
        customerContact: typeof parsed.customerContact === "string" && parsed.customerContact.trim() ? parsed.customerContact.trim() : null,
        items: Array.isArray(parsed.items)
          ? parsed.items.map((item: Record<string, unknown>) => {
              const qty = typeof item.quantity === "number" && item.quantity > 0 ? item.quantity : null;
              const unit = typeof item.unitPrice === "number" && item.unitPrice > 0 ? item.unitPrice : null;
              const total = typeof item.lineTotal === "number" && item.lineTotal > 0 ? item.lineTotal : null;
              return {
                description: typeof item.description === "string" ? item.description.trim() : "",
                quantity: qty,
                unitPrice: unit,
                lineTotal: total ?? (qty && unit ? qty * unit : null),
              };
            })
          : [],
        totalAmount: typeof parsed.totalAmount === "number" && parsed.totalAmount > 0 ? parsed.totalAmount : null,
        deliveryDestination:
          typeof parsed.deliveryDestination === "string" && parsed.deliveryDestination.trim()
            ? parsed.deliveryDestination.trim()
            : null,
        paymentStatement:
          typeof parsed.paymentStatement === "string" && parsed.paymentStatement.trim()
            ? parsed.paymentStatement.trim()
            : null,
        paymentClaimStatus: parsed.paymentClaimStatus || "not_mentioned",
        missingFields: Array.isArray(parsed.missingFields) ? parsed.missingFields.filter((f: unknown) => typeof f === "string") : [],
        ambiguities: Array.isArray(parsed.ambiguities) ? parsed.ambiguities.filter((a: unknown) => typeof a === "string") : [],
        confidenceSummary:
          typeof parsed.confidenceSummary === "string"
            ? parsed.confidenceSummary.trim()
            : "Extraction completed. Review every field before creating the record.",
      };

      res.json({ extraction: normalized });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to process conversation with Gemini API.";
      console.error("[/api/extract-order] Error:", message);
      res.status(502).json({
        error: `AI extraction failed: ${message}`,
      });
    }
  });

  if (process.env.NODE_ENV === "production") {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  } else {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== "true",
      },
      appType: "spa",
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`EriTrail server running on http://0.0.0.0:${PORT}`);
  });
}

createApp();
