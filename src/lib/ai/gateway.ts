import { GoogleGenAI } from "@google/genai";

export type AiEndpointType = "vertex" | "gemini_developer";

interface KeySlot {
  id: string;
  apiKey: string;
  endpoint: AiEndpointType;
  cooldownUntil: number;
  disabled: boolean;
  client: GoogleGenAI;
}

class DualEndpointAiGateway {
  private slots: KeySlot[] = [];
  private cursor = 0;
  private initialized = false;
  private activeRequests = 0;
  private waitQueue: Array<() => void> = [];

  private init() {
    if (this.initialized) return;
    this.initialized = true;

    const parseKeys = (raw: string | undefined): string[] =>
      (raw ?? "")
        .split(",")
        .map((k) => k.trim())
        .filter((k) => k.length > 10 && !k.includes("your_"));

    const rawVertex = parseKeys(process.env.VERTEX_API_KEYS);
    const rawGemini = parseKeys(process.env.GEMINI_API_KEYS);

    const register = (apiKey: string, endpoint: AiEndpointType, idx: number) => {
      // Respect the configured pool variable (Google AI Studio issues both AIza* and AQ.* keys):
      // GEMINI_API_KEYS -> Gemini Developer API (generativelanguage.googleapis.com)
      // VERTEX_API_KEYS -> Vertex AI Express Mode (aiplatform.googleapis.com)
      const client =
        endpoint === "vertex"
          ? new GoogleGenAI({ vertexai: true, apiKey })
          : new GoogleGenAI({ apiKey });

      this.slots.push({
        id: `${endpoint}-${idx + 1}`,
        apiKey,
        endpoint,
        cooldownUntil: 0,
        disabled: false,
        client,
      });
    };

    // Interleave Vertex AI & Gemini Developer pools for balanced failover
    const maxLen = Math.max(rawVertex.length, rawGemini.length);
    for (let i = 0; i < maxLen; i++) {
      if (rawVertex[i]) register(rawVertex[i], "vertex", i);
      if (rawGemini[i]) register(rawGemini[i], "gemini_developer", i);
    }
  }

  private get maxConcurrency(): number {
    return Number(process.env.AI_MAX_CONCURRENCY ?? 6);
  }

  private get cooldownMs(): number {
    return Number(process.env.AI_KEY_COOLDOWN_SECONDS ?? 60) * 1000;
  }

  private async acquireSlot(): Promise<void> {
    if (this.activeRequests < this.maxConcurrency) {
      this.activeRequests++;
      return;
    }
    await new Promise<void>((resolve) => this.waitQueue.push(resolve));
    this.activeRequests++;
  }

  private releaseSlot(): void {
    this.activeRequests = Math.max(0, this.activeRequests - 1);
    const next = this.waitQueue.shift();
    if (next) next();
  }

  private pickHealthySlots(): KeySlot[] {
    this.init();
    const now = Date.now();
    const healthy = this.slots.filter(
      (s) => !s.disabled && s.cooldownUntil <= now
    );
    if (healthy.length === 0) {
      // If all keys are on temporary cooldown, pick the one closest to expiry
      return [...this.slots]
        .filter((s) => !s.disabled)
        .sort((a, b) => a.cooldownUntil - b.cooldownUntil);
    }
    const offset = this.cursor++ % healthy.length;
    return [...healthy.slice(offset), ...healthy.slice(0, offset)];
  }

  /**
   * Executes an AI operation across healthy Vertex AI & Gemini API keys with
   * automatic failover, cooldown circuit-breaker, and model fallback.
   */
  public async execute<T>(
    runner: (client: GoogleGenAI, model: string) => Promise<T>
  ): Promise<{ result: T; modelUsed: string; slotId: string }> {
    await this.acquireSlot();
    try {
      const candidates = this.pickHealthySlots();
      if (candidates.length === 0) {
        throw new Error(
          "No valid AI API keys configured in VERTEX_API_KEYS or GEMINI_API_KEYS."
        );
      }

      const primaryModel =
        process.env.AI_PRIMARY_MODEL ?? "gemini-3-flash-preview";
      const fallbackModel =
        process.env.AI_FALLBACK_MODEL ?? "gemini-3.1-flash-lite-preview";
      const models =
        primaryModel === fallbackModel
          ? [primaryModel]
          : [primaryModel, fallbackModel];

      let lastError: unknown = null;

      for (const model of models) {
        for (const slot of candidates) {
          if (slot.disabled) continue;
          try {
            const result = await runner(slot.client, model);
            return { result, modelUsed: model, slotId: slot.id };
          } catch (err: unknown) {
            lastError = err;
            const msg = err instanceof Error ? err.message : String(err);
            const isModelOverloadOrMissing =
              msg.includes("503") ||
              msg.includes("UNAVAILABLE") ||
              msg.includes("high demand") ||
              msg.includes("404") ||
              msg.includes("NOT_FOUND");
            const isKeyRateLimit =
              msg.includes("429") || msg.includes("RESOURCE_EXHAUSTED");
            const isAuthInvalid =
              msg.includes("401") ||
              msg.includes("403") ||
              msg.includes("API_KEY_INVALID") ||
              msg.includes("API key not valid");

            if (isAuthInvalid) {
              slot.disabled = true;
            } else if (isModelOverloadOrMissing) {
              // Model-level outage/high demand: switch immediately to fallbackModel instead of burning all key slots
              break;
            } else if (isKeyRateLimit) {
              slot.cooldownUntil = Date.now() + this.cooldownMs;
            }
          }
        }
      }

      throw lastError instanceof Error
        ? lastError
        : new Error("All AI key slots failed.");
    } finally {
      this.releaseSlot();
    }
  }
}

export const aiGateway = new DualEndpointAiGateway();
