// MI IA MAX: optional server-side connector. No automatic calls or side effects.
// Never import into client bundles. Use only after authorization, quota checks
// and removal of private information. This adapter cannot execute operations.
import { Buffer } from "node:buffer";

const endpoint = "https://rinconcolombianoia.vercel.app/api/integrations/control-horarios/chat";

export async function askMiIaMax({ question, locale = "es" } = {}, { env = process.env, fetchImpl = globalThis.fetch } = {}) {
  const unavailable = reason => ({ available: false, reason });
  if (typeof window !== "undefined" || env.MI_IA_MAX_ENABLED !== "true") return unavailable("disabled");
  const token = env.RC_HORARIOS_IA_TOKEN;
  if (typeof token !== "string" || token.length < 32 || token.length > 400 || /[^\x21-\x7e]/.test(token)) return unavailable("not_configured");
  if (typeof question !== "string" || !question.trim() || question.length > 1500 || !["es","pl","en"].includes(locale)) return unavailable("invalid_request");
  // Defense in depth: no credential-like strings or email addresses.
  // Caller must still remove all sensitive information before invoking.
  if (question.includes(token) || /\b(?:seed phrase|frase semilla|private key|clave privada|password|contrase[ñn]a|api[_ -]?key|token|access[_ -]?token|refresh[_ -]?token|authorization)\s*[:=]|\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b|\b(?:0x)?[a-f0-9]{64}\b/i.test(question)) return unavailable("sensitive_input");
  try {
    const response = await fetchImpl(endpoint, {
      method: "POST", redirect: "error", cache: "no-store",
      signal: AbortSignal.timeout(15000),
      headers: { "Content-Type": "application/json", "Accept": "application/json", Authorization: "Bearer " + token },
      body: JSON.stringify({ question: question.trim(), locale })
    });
    if (response.status !== 200 ||
        response.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
      await response.body?.cancel().catch(() => {});
      return unavailable(response.status === 429 ? "busy" : "upstream");
    }
    const reader = response.body?.getReader();
    if (!reader) return unavailable("upstream");
    const chunks = [];
    let size = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > 16000) { await reader.cancel(); return unavailable("upstream"); }
        chunks.push(value);
      }
    } finally { reader.releaseLock(); }
    const result = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(Buffer.concat(chunks)));
    if (typeof result?.answer !== "string" || !result.answer.trim() ||
        result.answer.length > 2000 || result.answer.includes(token)) return unavailable("upstream");
    return { available: true, answer: result.answer.trim() };
  } catch { return unavailable("upstream"); }
}
