import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.use(express.json());

const PORT = 3000;

// Initialize Google GenAI
const apiKey = process.env.GEMINI_API_KEY;
let aiClient: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI | null {
  if (!aiClient && apiKey) {
    try {
      aiClient = new GoogleGenAI({
        apiKey: apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          }
        }
      });
    } catch (e) {
      console.error("Error initializing GoogleGenAI client:", e);
    }
  }
  return aiClient;
}

// AI Endpoint 1: Generate professional invoice item description
app.post("/api/ai/description", async (req, res) => {
  const { title, details } = req.body;
  if (!title) {
    return res.status(400).json({ error: "Title is required" });
  }

  const client = getAiClient();
  if (!client) {
    // Elegant fallback
    return res.json({
      description: `Professional provision of ${title} as per specifications${details ? `. Specific requirements: ${details}` : ""}. Includes high-quality execution and comprehensive service delivery.`,
      isMock: true
    });
  }

  try {
    const prompt = `Generate a highly professional, detailed, and concise invoice line-item description for:
Title: "${title}"
Extra details/keywords: "${details || 'N/A'}"
Keep it under 3 sentences. Do not use bullet points. Make it professional and suitable for standard commercial billing.`;

    const response = await client.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
    });

    res.json({
      description: response.text?.trim() || `Professional service delivery for ${title}.`,
      isMock: false
    });
  } catch (error: any) {
    console.error("Error in AI description:", error);
    res.json({
      description: `Professional provision of ${title} as per specifications. Includes quality assurance and dedicated execution support.`,
      isMock: true,
      error: error.message
    });
  }
});

// AI Endpoint 2: Suggest HSN/SAC code and standard GST/Tax rate
app.post("/api/ai/suggest-gst", async (req, res) => {
  const { productName, category } = req.body;
  if (!productName) {
    return res.status(400).json({ error: "Product name is required" });
  }

  const client = getAiClient();
  if (!client) {
    // Beautiful default Indian GST mapping fallback
    const nameLower = productName.toLowerCase();
    let gst = 18;
    let hsn = "998311"; // IT Consulting SAC by default
    
    if (nameLower.includes("consulting") || nameLower.includes("service") || nameLower.includes("software")) {
      gst = 18;
      hsn = "998311";
    } else if (nameLower.includes("hardware") || nameLower.includes("laptop") || nameLower.includes("computer")) {
      gst = 18;
      hsn = "84713010";
    } else if (nameLower.includes("food") || nameLower.includes("grocery") || nameLower.includes("veg")) {
      gst = 5;
      hsn = "2106";
    } else if (nameLower.includes("book") || nameLower.includes("education")) {
      gst = 0;
      hsn = "4901";
    } else if (nameLower.includes("luxury") || nameLower.includes("car")) {
      gst = 28;
      hsn = "8703";
    }

    return res.json({
      hsnCode: hsn,
      suggestedGstRate: gst,
      reasoning: "Standard classification based on common commodity tax schedules (Offline Suggestion).",
      isMock: true
    });
  }

  try {
    const prompt = `Recommend the appropriate Indian HSN (for Goods) or SAC (for Services) Code and standard GST rate (%) for:
Product Name: "${productName}"
Category/Industry: "${category || 'General'}"

Return the recommendation as a JSON object with properties:
"hsnCode" (string, max 8 digits)
"suggestedGstRate" (number, typically 0, 5, 12, 18, or 28)
"reasoning" (string, single sentence explaining the suggestion under HSN classifications)`;

    const response = await client.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            hsnCode: { type: Type.STRING },
            suggestedGstRate: { type: Type.NUMBER },
            reasoning: { type: Type.STRING },
          },
          required: ["hsnCode", "suggestedGstRate", "reasoning"],
        },
      },
    });

    const data = JSON.parse(response.text?.trim() || "{}");
    res.json({
      ...data,
      isMock: false
    });
  } catch (error: any) {
    console.error("Error in AI GST suggestion:", error);
    res.json({
      hsnCode: "9983",
      suggestedGstRate: 18,
      reasoning: "Standard services fallback configuration.",
      isMock: true,
      error: error.message
    });
  }
});

// AI Endpoint 3: Generate Invoice Share / Payment Reminder Email
app.post("/api/ai/draft-email", async (req, res) => {
  const { invoice, customer, business, type } = req.body;
  if (!invoice || !customer) {
    return res.status(400).json({ error: "Invoice and Customer details are required" });
  }

  const client = getAiClient();
  const typeLabel = type === "reminder" ? "Payment Due Reminder" : "Invoice Presentation";

  if (!client) {
    // High-quality offline template
    const subject = type === "reminder" 
      ? `Overdue Payment Reminder: Invoice ${invoice.number} - ${business?.name || 'Our Company'}`
      : `New Invoice ${invoice.number} from ${business?.name || 'Our Company'}`;
    const greeting = `Dear ${customer.name || 'Valued Customer'},`;
    const body = type === "reminder"
      ? `This is a friendly reminder that invoice ${invoice.number} issued on ${invoice.date} is now due for payment. The outstanding balance is ${invoice.currencySymbol}${invoice.grandTotal?.toFixed(2)}.\n\nPlease remit payment to the specified bank details/QR code at your earliest convenience. Thank you for your business!`
      : `Please find attached our invoice ${invoice.number} dated ${invoice.date} for the total amount of ${invoice.currencySymbol}${invoice.grandTotal?.toFixed(2)}.\n\nWe would appreciate it if you could process the payment by the due date (${invoice.dueDate}). Let us know if you have any questions or require modifications.`;
    const signoff = `Sincerely,\n${business?.name || 'Accounts Department'}\n${business?.email || ''}`;

    return res.json({
      subject,
      content: `${greeting}\n\n${body}\n\n${signoff}`,
      isMock: true
    });
  }

  try {
    const prompt = `Draft a highly professional business email for:
Type: "${typeLabel}"
Invoice Number: "${invoice.number}"
Grand Total: "${invoice.currencySymbol}${invoice.grandTotal}"
Due Date: "${invoice.dueDate}"
Customer Name: "${customer.name}"
Customer Email: "${customer.email || 'N/A'}"
Sender Business Name: "${business?.name || 'Our Company'}"

Return the draft in JSON format with properties:
"subject" (string)
"content" (string, with appropriate line breaks and professional formatting)`;

    const response = await client.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            subject: { type: Type.STRING },
            content: { type: Type.STRING },
          },
          required: ["subject", "content"],
        },
      },
    });

    const data = JSON.parse(response.text?.trim() || "{}");
    res.json({
      ...data,
      isMock: false
    });
  } catch (error: any) {
    console.error("Error in AI email drafting:", error);
    res.json({
      subject: `Invoice notification - ${invoice.number}`,
      content: `Dear ${customer.name},\n\nPlease review your invoice ${invoice.number} for ${invoice.currencySymbol}${invoice.grandTotal}.\n\nThank you,\n${business?.name || 'Accounts Office'}`,
      isMock: true,
      error: error.message
    });
  }
});

// AI Endpoint 4: Smart Scan / AI Invoice Parser
app.post("/api/ai/smart-scan", async (req, res) => {
  const { rawText } = req.body;
  if (!rawText) {
    return res.status(400).json({ error: "Raw text description is required" });
  }

  const client = getAiClient();
  if (!client) {
    return res.json({
      success: false,
      message: "API key not configured. Enable in Settings > Secrets to scan text into structured invoices with AI.",
    });
  }

  try {
    const prompt = `Analyze the raw text notes, purchase order details, or invoice outline, and extract a structured invoice object.
Raw input text:
"""
${rawText}
"""

Extract:
- Customer name and basic details
- Business profile details if mentioned
- Individual item lines (Name, Quantity, Rate, discount, tax rate)
- Subtotals if mentioned (or set defaults and let the front-end auto-calculate)

Return a structured JSON object with properties:
{
  "customerName": "extracted customer name or default empty string",
  "customerEmail": "extracted email or empty",
  "customerAddress": "extracted address or empty",
  "items": [
    {
      "name": "extracted product/service name",
      "quantity": number,
      "rate": number,
      "discount": number (discount percentage),
      "taxRate": number (e.g. 18 for GST or 5)
    }
  ],
  "invoiceNotes": "extra instructions extracted or summarized"
}`;

    const response = await client.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            customerName: { type: Type.STRING },
            customerEmail: { type: Type.STRING },
            customerAddress: { type: Type.STRING },
            items: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  quantity: { type: Type.NUMBER },
                  rate: { type: Type.NUMBER },
                  discount: { type: Type.NUMBER },
                  taxRate: { type: Type.NUMBER },
                },
                required: ["name", "quantity", "rate"],
              }
            },
            invoiceNotes: { type: Type.STRING }
          },
          required: ["customerName", "items"],
        },
      },
    });

    const parsedData = JSON.parse(response.text?.trim() || "{}");
    res.json({
      success: true,
      data: parsedData,
      isMock: false
    });
  } catch (error: any) {
    console.error("Error in AI Smart Scan:", error);
    res.json({
      success: false,
      message: `Failed to scan text: ${error.message}`
    });
  }
});

// Configure Vite middleware or static files
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
