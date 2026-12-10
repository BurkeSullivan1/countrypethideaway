import Link from "next/link";
export function StaffNav() {
  return (
    <nav className="dashboard-tabs" aria-label="Staff workspace">
      <Link href="/dashboard">Requests</Link>
      <Link href="/dashboard/customers">Customers & pets</Link>
      <form action="/api/staff/logout" method="post">
        <button className="text-link secondary">Sign out</button>
      </form>
    </nav>
  );
}
export function Field({
  name,
  label,
  value = "",
  type = "text",
  required = false,
}: {
  name: string;
  label: string;
  value?: string;
  type?: string;
  required?: boolean;
}) {
  return (
    <label>
      {label}
      <input
        name={name}
        type={type}
        defaultValue={value}
        required={required}
        maxLength={name === "vet" ? 500 : 254}
      />
    </label>
  );
}
export function Hidden({
  action,
  id,
  version,
}: {
  action: string;
  id: string;
  version?: number;
}) {
  return (
    <>
      <input type="hidden" name="action" value={action} />
      <input type="hidden" name="id" value={id} />
      {version && <input type="hidden" name="version" value={version} />}
    </>
  );
}
export function Reason() {
  return (
    <label>
      Reason for change (required)
      <textarea name="reason" maxLength={1000} required />
    </label>
  );
}
export function Pager({
  page,
  count,
  path,
  params = {},
}: {
  page: number;
  count: number;
  path: string;
  params?: Record<string, string>;
}) {
  const url = (n: number) =>
    path + "?" + new URLSearchParams({ ...params, page: String(n) });
  return (
    <nav className="pagination" aria-label="Pagination">
      {page > 1 && <Link href={url(page - 1)}>Previous page</Link>}
      <span>
        Page {page} · {count} results
      </span>
      {page * 25 < count && <Link href={url(page + 1)}>Next page</Link>}
    </nav>
  );
}
export function pageNumber(value?: string) {
  return Math.max(1, Math.min(100000, Math.floor(Number(value) || 1)));
}
export function LoadError() {
  return (
    <p role="alert" className="error">
      Could not load workspace data. Check migrations and access, then refresh.
    </p>
  );
}
export function History({
  rows,
  names = {},
}: {
  rows: Array<{
    id: string;
    created_at: string;
    action: string;
    actor: string | null;
    details?: unknown;
  }>;
  names?: Record<string, string>;
}) {
  return (
    <ol className="activity">
      {rows.map((r) => (
        <li key={r.id}>
          <strong>{r.action}</strong> ·{" "}
          <time>
            {new Date(r.created_at).toLocaleString("en-US", {
              timeZone: "America/New_York",
            })}{" "}
            ET
          </time>
          <p>
            {r.actor
              ? (names[r.actor] || "Staff") + " (" + r.actor + ")"
              : "Intake system"}
          </p>
          {r.details && Object.keys(r.details).length > 0 ? (
            <details>
              <summary>Audit details</summary>
              <pre>{JSON.stringify(r.details, null, 2)}</pre>
            </details>
          ) : null}
        </li>
      ))}
    </ol>
  );
}
