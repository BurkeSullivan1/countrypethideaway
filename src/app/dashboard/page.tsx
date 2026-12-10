import { staff } from "@/lib/server";
import Login from "@/components/Login";
import Link from "next/link";
import { StaffNav, Pager, pageNumber, LoadError } from "@/components/StaffUI";
export const metadata = {
  title: "Staff dashboard",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";
export default async function Dashboard({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const s = await staff();
  if (!s)
    return (
      <section className="section">
        <div className="login">
          <p className="eyebrow">PRIVATE STAFF AREA</p>
          <h1>Welcome back.</h1>
          <p>Sign in to review pet-care requests.</p>
          {!process.env.SUPABASE_URL && (
            <p className="notice">
              Authentication and request storage are not connected. No customer
              data is available.
            </p>
          )}
        </div>
        <Login />
      </section>
    );
  const f = await searchParams,
    page = pageNumber(f.page);
  let q = s.client
    .from("request_workspace")
    .select(
      "id,customer_id,kind,status,payload,created_at,assigned_staff,document_statuses",
      { count: "exact" },
    )
    .order("created_at", { ascending: false })
    .order("id")
    .range((page - 1) * 25, page * 25 - 1);
  if (["standard", "suite"].includes(f.kind || ""))
    q = q.eq("kind", "stay").eq("payload->>accommodation", f.kind!);
  if (["stay", "grooming"].includes(f.kind || "")) q = q.eq("kind", f.kind!);
  if (
    ["Requested", "In review", "Declined", "Cancelled"].includes(f.status || "")
  )
    q = q.eq("status", f.status!);
  if (/^\d{4}-\d{2}-\d{2}$/.test(f.from || ""))
    q = q.gte("payload->>arrival", f.from!);
  if (/^\d{4}-\d{2}-\d{2}$/.test(f.to || ""))
    q = q.lte("payload->>arrival", f.to!);
  if (["pending", "accepted", "needs replacement"].includes(f.document || ""))
    q = q.contains("document_statuses", [f.document!]);
  if (f.document === "missing") q = q.eq("document_statuses", "{}");
  const { data, error, count } = await q;
  const preserved = Object.fromEntries(
    Object.entries(f).filter(
      (e): e is [string, string] => typeof e[1] === "string",
    ),
  );
  return (
    <section className="section">
      <StaffNav />
      <h1>Request workspace</h1>
      <p className="notice">
        Requested — not confirmed. Staff review does not reserve capacity.
        Boarding confirmation and messaging remain disabled.
      </p>
      <form className="filter-bar">
        <label>
          Service
          <select name="kind" defaultValue={f.kind || ""}>
            <option value="">All services</option>
            <option value="stay">All stays</option>
            <option value="standard">Standard boarding</option>
            <option value="suite">Private suites</option>
            <option value="grooming">Grooming</option>
          </select>
        </label>
        <label>
          Status
          <select name="status" defaultValue={f.status || ""}>
            <option value="">All statuses</option>
            {["Requested", "In review", "Declined", "Cancelled"].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
        <label>
          Requested arrival from
          <input type="date" name="from" defaultValue={f.from} />
        </label>
        <label>
          Requested arrival through
          <input type="date" name="to" defaultValue={f.to} />
        </label>
        <label>
          Document review
          <select name="document" defaultValue={f.document || ""}>
            <option value="">All documents</option>
            {["pending", "accepted", "needs replacement", "missing"].map(
              (v) => (
                <option key={v}>{v}</option>
              ),
            )}
          </select>
        </label>
        <button className="button">Filter</button>
        <Link href="/dashboard">Reset</Link>
      </form>
      {error ? (
        <LoadError />
      ) : (
        <>
          <div className="staff-list">
            {!data?.length && <p>No matching requests.</p>}
            {data?.map((r) => (
              <article key={r.id}>
                <span className="status">{r.status} — not confirmed</span>
                <h2>
                  <Link href={`/dashboard/requests/${r.id}`}>
                    {r.payload.name} ·{" "}
                    {r.kind === "stay"
                      ? r.payload.accommodation === "suite"
                        ? "Private suite"
                        : "Boarding"
                      : "Grooming"}
                  </Link>
                </h2>
                <p>
                  {r.payload.arrival}
                  {r.payload.departure ? ` to ${r.payload.departure}` : ""}
                </p>
                <p>
                  Documents: {r.document_statuses.join(", ") || "not supplied"}
                </p>
                <Link href={`/dashboard/customers/${r.customer_id}`}>
                  Customer & pets
                </Link>
              </article>
            ))}
          </div>
          <Pager
            page={page}
            count={count || 0}
            path="/dashboard"
            params={preserved}
          />
        </>
      )}
    </section>
  );
}
