import { createHmac, randomUUID } from "node:crypto";
export class IntakeError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
export async function limitedBody(request: Request, max: number) {
  const reader = request.body?.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  if (reader) {
    try {
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        size += value.length;
        if (size > max) {
          await reader.cancel();
          throw new IntakeError(413, "Request is too large.");
        }
        chunks.push(value);
      }
    } finally {
      reader.releaseLock();
    }
  }
  return Buffer.concat(chunks);
}
export function safeLog(
  event: string,
  code: string,
  correlationId = randomUUID(),
) {
  console.error(
    JSON.stringify({
      event,
      code,
      correlationId,
      time: new Date().toISOString(),
    }),
  );
  return correlationId;
}
export function rateKey(request: Request, secret: string) {
  const header = process.env.TRUSTED_IP_HEADER;
  const identity = header
    ? request.headers.get(header) || "unknown"
    : "shared-untrusted-ingress";
  return createHmac("sha256", secret).update(identity).digest("hex");
}
export type ScanResult = {
  status: "clean" | "infected" | "error" | "unconfigured";
  provider: string | null;
};
export interface ScanProvider {
  scan(bytes: Uint8Array, contentType: string): Promise<ScanResult>;
}
export function scanProvider(): ScanProvider {
  return {
    async scan(bytes, contentType) {
      const url = process.env.SCAN_PROVIDER_URL,
        key = process.env.SCAN_PROVIDER_TOKEN;
      if (!url || !key) return { status: "unconfigured", provider: null };
      try {
        if (new URL(url).protocol !== "https:")
          return { status: "error", provider: "http-adapter" };
        const response = await fetch(url, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${key}`,
            "Content-Type": contentType,
          },
          body: Buffer.from(bytes),
          signal: AbortSignal.timeout(15000),
          redirect: "error",
        });
        const data = await response.json();
        if (!response.ok || !["clean", "infected"].includes(data.status))
          throw new Error("invalid scan response");
        return { status: data.status, provider: "http-adapter" };
      } catch {
        return { status: "error", provider: "http-adapter" };
      }
    },
  };
}
export async function verifyCaptcha(token: string) {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return process.env.INTAKE_REQUIRE_CAPTCHA !== "true";
  try {
    const r = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        body: new URLSearchParams({ secret, response: token }),
        signal: AbortSignal.timeout(10000),
      },
    );
    const data = await r.json();
    return (
      data.success === true &&
      data.action === "intake" &&
      data.hostname === new URL(process.env.APP_ORIGIN!).hostname
    );
  } catch {
    return false;
  }
}
