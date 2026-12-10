"use client";
import Script from "next/script";
import { useEffect, useRef, useState } from "react";
type Turnstile = {
  render: (element: HTMLElement, options: Record<string, unknown>) => string;
  remove: (id: string) => void;
};
declare global {
  interface Window {
    turnstile?: Turnstile;
  }
}
export default function Captcha({
  siteKey,
  resetKey = 0,
}: {
  siteKey?: string;
  resetKey?: number;
}) {
  const element = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false),
    [token, setToken] = useState("");
  useEffect(() => {
    setToken("");
    if (!ready || !siteKey || !element.current || !window.turnstile) return;
    const provider = window.turnstile;
    const id = provider.render(element.current, {
      sitekey: siteKey,
      action: "intake",
      "response-field": false,
      callback: (value: string) => setToken(value),
      "expired-callback": () => setToken(""),
      "error-callback": () => setToken(""),
    });
    return () => provider.remove(id);
  }, [ready, siteKey, resetKey]);
  if (!siteKey) return null;
  return (
    <>
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        onReady={() => setReady(true)}
      />
      <div ref={element} />
      <input type="hidden" name="cf-turnstile-response" value={token} />
    </>
  );
}
