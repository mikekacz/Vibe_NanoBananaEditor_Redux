import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GoogleGenAI, ThinkingLevel } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

const MODEL_MAP: Record<string, string> = {
  standard: "gemini-3.1-flash-lite-image",
  "nano-banana-3": "gemini-nano-banana-3",
  "nano-banana-2": "gemini-nano-banana-3", // Legacy alias for saved history
  pro: "gemini-3-pro-image",
};

const STANDARD_ASPECT_RATIOS = new Set([
  "1:1",
  "2:3",
  "3:2",
  "3:4",
  "4:3",
  "4:5",
  "5:4",
  "9:16",
  "16:9",
  "21:9",
]);

const EXTENDED_ASPECT_RATIOS = new Set(["1:4", "1:8", "4:1", "8:1"]);
const VALID_IMAGE_SIZES = new Set(["1K", "2K", "4K"]);

const THINKING_LEVEL_MAP: Record<string, ThinkingLevel> = {
  MINIMAL: ThinkingLevel.MINIMAL,
  MEDIUM: ThinkingLevel.MEDIUM,
  HIGH: ThinkingLevel.HIGH,
};

interface InlineFilePayload {
  mimeType: string;
  data: string;
}

interface GenerateImageRequestBody {
  prompt?: string;
  size?: string;
  aspectRatio?: string;
  modelType?: string;
  grounding?: boolean;
  thinkingLevel?: string;
  referenceFiles?: InlineFilePayload[];
  maskFile?: InlineFilePayload | null;
}

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "50mb" }));

  app.post("/api/gemini/generate-image", async (req, res) => {
    const body = (req.body ?? {}) as GenerateImageRequestBody;
    const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
    const referenceFiles = Array.isArray(body.referenceFiles) ? body.referenceFiles : [];
    const maskFile = body.maskFile ?? null;

    if (!prompt && referenceFiles.length === 0) {
      res.status(400).json({
        error: "Please provide a prompt or at least one reference file.",
      });
      return;
    }

    const ai = getAiClient();
    if (!ai) {
      res.status(500).json({
        error: "Gemini API key is not configured. Please check Settings > Secrets.",
      });
      return;
    }

    const requestedModelType = typeof body.modelType === "string" ? body.modelType : "standard";
    const modelName = MODEL_MAP[requestedModelType] ?? "gemini-3.1-flash-lite-image";
    const isNanoBanana3 = modelName === "gemini-nano-banana-3";
    const isPro = modelName === "gemini-3-pro-image";

    try {
      const parts: Array<
        { inlineData: { mimeType: string; data: string } } | { text: string }
      > = [];

      for (const file of referenceFiles) {
        if (file && typeof file.data === "string" && typeof file.mimeType === "string") {
          parts.push({
            inlineData: {
              mimeType: file.mimeType,
              data: file.data,
            },
          });
        }
      }

      if (maskFile && typeof maskFile.data === "string" && typeof maskFile.mimeType === "string") {
        parts.push({
          inlineData: {
            mimeType: maskFile.mimeType,
            data: maskFile.data,
          },
        });
      }

      if (prompt) {
        parts.push({ text: prompt });
      }

      const imageConfig: Record<string, string> = {};
      const requestedAspectRatio = typeof body.aspectRatio === "string" ? body.aspectRatio : "1:1";

      if (requestedAspectRatio !== "original") {
        if (
          STANDARD_ASPECT_RATIOS.has(requestedAspectRatio) ||
          (isNanoBanana3 && EXTENDED_ASPECT_RATIOS.has(requestedAspectRatio))
        ) {
          imageConfig.aspectRatio = requestedAspectRatio;
        }
      }

      if (isNanoBanana3 || isPro) {
        const requestedSize = typeof body.size === "string" ? body.size.toUpperCase() : "1K";
        imageConfig.imageSize = VALID_IMAGE_SIZES.has(requestedSize) ? requestedSize : "1K";
      }

      const tools: Array<Record<string, unknown>> = [];
      if (body.grounding === true) {
        if (isNanoBanana3) {
          tools.push({
            googleSearch: {
              searchTypes: {
                webSearch: {},
                imageSearch: {},
              },
            },
          });
        } else if (isPro) {
          tools.push({ googleSearch: {} });
        }
      }

      const config: Record<string, unknown> = {};
      if (Object.keys(imageConfig).length > 0) {
        config.imageConfig = imageConfig;
      }
      if (tools.length > 0) {
        config.tools = tools;
      }
      if (isNanoBanana3 && typeof body.thinkingLevel === "string") {
        const mappedLevel = THINKING_LEVEL_MAP[body.thinkingLevel.toUpperCase()];
        if (mappedLevel) {
          config.thinkingConfig = { thinkingLevel: mappedLevel };
        }
      }

      const response = await ai.models.generateContent({
        model: modelName,
        contents: { parts },
        config: Object.keys(config).length > 0 ? config : undefined,
      });

      const candidate = response.candidates?.[0];
      if (candidate) {
        const images: string[] = [];
        let text = "";

        for (const part of candidate.content?.parts ?? []) {
          if (part.thought) continue;
          if (part.inlineData?.data) {
            const mime = part.inlineData.mimeType ?? "image/png";
            images.push(`data:${mime};base64,${part.inlineData.data}`);
          } else if (part.text) {
            text += part.text;
          }
        }

        const trimmedText = text.trim() || undefined;
        if (images.length > 0 || trimmedText) {
          res.json({
            imageUrl: images[0],
            images: images.length > 0 ? images : undefined,
            text: trimmedText,
            model: modelName,
          });
          return;
        }

        if (candidate.finishReason) {
          const detailedInfo = JSON.stringify(
            {
              finishReason: candidate.finishReason,
              safetyRatings: candidate.safetyRatings,
              model: modelName,
              promptPreview: prompt.substring(0, 100) + (prompt.length > 100 ? "..." : ""),
              timestamp: new Date().toISOString(),
            },
            null,
            2
          );

          let message = `Generation failed: ${candidate.finishReason}`;
          if (candidate.finishReason === "SAFETY") {
            message = "Content blocked by safety filters.";
          } else if (candidate.finishReason === "IMAGE_OTHER") {
            message = "Image generation stopped unexpectedly (IMAGE_OTHER).";
          }

          res.status(422).json({ error: message, details: detailedInfo });
          return;
        }
      }

      res.status(502).json({
        error: "The model response did not contain valid image or text data.",
      });
    } catch (error: unknown) {
      const err = error as { status?: number; message?: string; stack?: string };
      console.error("Gemini API Error:", err);

      const status = typeof err.status === "number" && err.status >= 400 && err.status < 600
        ? err.status
        : 500;

      const details = JSON.stringify(
        {
          status,
          message: err.message,
          model: modelName,
          timestamp: new Date().toISOString(),
        },
        null,
        2
      );

      let userMessage = err.message || "Unknown API Error";
      if (status === 403 || err.message?.includes("PERMISSION_DENIED")) {
        userMessage = `Permission denied for ${modelName}. Please verify your API key in Settings > Secrets.`;
      } else if (status === 429 || err.message?.includes("RESOURCE_EXHAUSTED")) {
        userMessage = `Quota exceeded for ${modelName}. Please check your billing-enabled API key in Settings > Secrets.`;
      }

      res.status(status).json({
        error: userMessage,
        details,
      });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("/{*path}", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
