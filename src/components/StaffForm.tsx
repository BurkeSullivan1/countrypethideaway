"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
export default function StaffForm({ children }: { children: React.ReactNode }) {
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [saved, setSaved] = useState(false);
  const router = useRouter();
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError("");
        setSaved(false);
        try {
          const r = await fetch("/api/staff/workspace", {
            method: "POST",
            body: new FormData(e.currentTarget),
          });
          const d = await r.json();
          if (!r.ok) throw new Error(d.error || "Could not save");
          setSaved(true);
          router.refresh();
        } catch (e) {
          setError(e instanceof Error ? e.message : "Could not save");
        } finally {
          setBusy(false);
        }
      }}
    >
      {children}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {saved && <p role="status">Saved. History recorded.</p>}
      <button className="button" disabled={busy}>
        {busy ? "Saving…" : "Save changes"}
      </button>
    </form>
  );
}
