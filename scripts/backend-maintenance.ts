// Run with: node --env-file=.env.local --import tsx scripts/backend-maintenance.ts <orphans|scan|retention> [--apply] [--older-than-hours=N]
import { createClient } from "@supabase/supabase-js";
import { scanProvider, safeLog } from "../src/lib/intake-safety";
async function main() {
  const command = process.argv[2],
    apply = process.argv.includes("--apply");
  if (!["orphans", "scan", "retention"].includes(command))
    throw new Error("Choose orphans, scan, or retention. Default is dry-run.");
  const url = process.env.SUPABASE_URL,
    key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key)
    throw new Error(
      "Set server credentials locally; never paste them into chat.",
    );
  const client = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  if (command === "orphans") {
    const hours = Number(
      process.argv
        .find((a) => a.startsWith("--older-than-hours="))
        ?.split("=")[1],
    );
    if (!Number.isFinite(hours) || hours < 1)
      throw new Error(
        "Explicit --older-than-hours=N (at least 1) is required. This is an in-flight lease grace period, not customer retention.",
      );
    const before = new Date(Date.now() - hours * 3600000).toISOString();
    let cursor = "";
    let found = 0,
      removed = 0;
    while (true) {
      let q = client
        .from("upload_ledger")
        .select("path,status")
        .in("status", ["uploading", "cleanup"])
        .lt("created_at", before)
        .order("path")
        .limit(100);
      if (cursor) q = q.gt("path", cursor);
      const { data, error } = await q;
      if (error) throw new Error("Ledger query failed");
      if (!data?.length) break;
      for (const row of data) {
        cursor = row.path;
        const { data: refs, error: refError } = await client
          .from("documents")
          .select("id")
          .eq("storage_path", row.path);
        if (refError) throw new Error("Reference check failed");
        if (refs?.length) continue;
        found++;
        if (!apply) continue;
        const { data: claimed, error: claimError } = await client.rpc(
          "claim_orphan",
          { p_path: row.path, p_before: before },
        );
        if (claimError) throw new Error("Cleanup claim failed");
        if (!claimed) continue;
        const { error: removeError } = await client.storage
          .from("vaccinations")
          .remove([row.path]);
        if (removeError) {
          safeLog("cleanup", "remove_failed");
          continue;
        }
        const { error: updateError } = await client
          .from("upload_ledger")
          .update({ status: "deleted", updated_at: new Date().toISOString() })
          .eq("path", row.path)
          .eq("status", "cleanup");
        if (updateError) safeLog("cleanup", "ledger_update_failed");
        else removed++;
      }
    }
    console.log(
      JSON.stringify({
        mode: apply ? "apply" : "dry-run",
        orphanCandidates: found,
        removed,
      }),
    );
  } else if (command === "scan") {
    if (
      apply &&
      (!process.env.SCAN_PROVIDER_URL || !process.env.SCAN_PROVIDER_TOKEN)
    )
      throw new Error("Scanner unconfigured. Files remain unavailable.");
    let cursor = "",
      count = 0;
    while (true) {
      let q = client
        .from("documents")
        .select("id,storage_path")
        .in("scan_status", ["unconfigured", "pending", "error"])
        .order("id")
        .limit(100);
      if (cursor) q = q.gt("id", cursor);
      const { data, error } = await q;
      if (error) throw new Error("Scan queue unavailable");
      if (!data?.length) break;
      for (const d of data) {
        cursor = d.id;
        count++;
        if (!apply) continue;
        const { data: blob, error: downloadError } = await client.storage
          .from("vaccinations")
          .download(d.storage_path);
        if (downloadError || !blob) {
          safeLog("scan", "download_failed");
          continue;
        }
        const result = await scanProvider().scan(
          new Uint8Array(await blob.arrayBuffer()),
          blob.type,
        );
        const { error: updateError } = await client
          .from("documents")
          .update({
            scan_status: result.status,
            scan_provider: result.provider,
            scanned_at: new Date().toISOString(),
          })
          .eq("id", d.id)
          .in("scan_status", ["unconfigured", "pending", "error"]);
        if (updateError) safeLog("scan", "record_failed");
      }
    }
    console.log(
      JSON.stringify({
        mode: apply ? "apply" : "dry-run",
        scanCandidates: count,
      }),
    );
  } else {
    if (apply)
      throw new Error(
        "Retention deletion is not enabled. This command reports candidates only.",
      );
    const { data: policies, error } = await client
      .from("retention_policies")
      .select("*");
    if (error) throw new Error("Retention settings unavailable");
    for (const p of policies || []) {
      if (!p.enabled) {
        console.log(
          JSON.stringify({ category: p.category, status: "disabled" }),
        );
        continue;
      }
      const cutoff = new Date(
        Date.now() - p.retain_days * 86400000,
      ).toISOString();
      const table =
        p.category === "requests"
          ? "booking_requests"
          : p.category === "rate_limits"
            ? "intake_limits"
            : "documents";
      const column =
        p.category === "rate_limits" ? "window_start" : "created_at";
      const { count, error: countError } = await client
        .from(table)
        .select("*", { count: "exact", head: true })
        .lt(column, cutoff);
      if (countError) throw new Error("Retention count unavailable");
      console.log(
        JSON.stringify({
          category: p.category,
          candidates: count,
          mode: "dry-run",
        }),
      );
    }
  }
}
main().catch(() => {
  console.error(
    "Command failed; inspect configuration and test evidence. No sensitive details logged.",
  );
  process.exitCode = 1;
});
