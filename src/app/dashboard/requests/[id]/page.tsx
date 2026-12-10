import { staff } from "@/lib/server";
import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { z } from "zod";
import StaffForm from "@/components/StaffForm";
import {
  StaffNav,
  Hidden,
  Reason,
  History,
  Pager,
  pageNumber,
  LoadError,
} from "@/components/StaffUI";
type Vaccine = { pet_id: string; vaccine: string; date: string };
export default async function RequestDetail({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ page?: string; notes?: string }>;
}) {
  const s = await staff();
  if (!s) redirect("/dashboard");
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const { data: r, error } = await s.client
    .from("booking_requests")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) return <LoadError />;
  if (!r) notFound();
  const f = await searchParams,
    page = pageNumber(f.page),
    np = pageNumber(f.notes);
  const [documents, petLinks, notes, history, members] = await Promise.all([
    s.client
      .from("documents")
      .select("*")
      .eq("request_id", id)
      .order("created_at"),
    s.client
      .from("request_pets")
      .select("pet_id,pets(id,name,species,care)")
      .eq("request_id", id),
    s.client
      .from("request_notes")
      .select("*", { count: "exact" })
      .eq("request_id", id)
      .order("created_at", { ascending: false })
      .order("id")
      .range((np - 1) * 25, np * 25 - 1),
    s.client
      .from("operational_history")
      .select("*", { count: "exact" })
      .eq("request_id", id)
      .order("created_at", { ascending: false })
      .order("id")
      .range((page - 1) * 25, page * 25 - 1),
    s.client
      .from("staff_members")
      .select("user_id,display_name")
      .order("display_name"),
  ]);
  const names = Object.fromEntries(
    (members.data || []).map((m) => [m.user_id, m.display_name]),
  );
  const pets = (petLinks.data || []).map((link) => {
    const p = link.pets as unknown as {
      id: string;
      name: string;
      species: string;
      care: string;
    };
    return p;
  });
  return (
    <section className="section">
      <StaffNav />
      <p className="eyebrow">REQUESTED — NOT CONFIRMED</p>
      <h1>{r.payload.name}’s request</h1>
      <p className="status">Current status: {r.status} — not confirmed</p>
      <p>
        {r.kind} · {r.payload.arrival}{" "}
        {r.payload.departure ? `to ${r.payload.departure}` : ""}
      </p>
      <Link href={`/dashboard/customers/${r.customer_id}`}>
        Customer, household & care contacts
      </Link>
      <div className="two-col">
        <div>
          <h2>Pets in this request</h2>
          {petLinks.error ? (
            <LoadError />
          ) : (
            pets.map((p) => (
              <article key={p.id}>
                <h3>
                  <Link href={`/dashboard/pets/${p.id}`}>{p.name}</Link> ·{" "}
                  {p.species}
                </h3>
                <p>{p.care || "No current care instructions recorded."}</p>
              </article>
            ))
          )}
          <details>
            <summary>Original submitted details (historical snapshot)</summary>
            <pre>{JSON.stringify(r.payload, null, 2)}</pre>
          </details>
        </div>
        <aside>
          <h2>Staff review</h2>
          {["Requested", "In review"].includes(r.status) ? (
            <StaffForm key={r.status}>
              <Hidden action="transition" id={id} />
              <label>
                Change status
                <select name="status">
                  <option>In review</option>
                  <option>Declined</option>
                  <option>Cancelled</option>
                </select>
              </label>
              <p>These actions do not confirm a stay or appointment.</p>
            </StaffForm>
          ) : (
            <p>This request is closed. Its status cannot be reopened here.</p>
          )}
          <h3>Assignment & internal note</h3>
          <StaffForm>
            <Hidden action="annotate" id={id} />
            <label>
              Assigned staff
              <select name="assignee" defaultValue={r.assigned_staff || ""}>
                <option value="">Unassigned</option>
                {members.data?.map((m) => (
                  <option key={m.user_id} value={m.user_id}>
                    {m.display_name} · {m.user_id.slice(0, 8)}
                  </option>
                ))}
              </select>
            </label>
            <label className="check">
              <input name="changeAssignment" type="checkbox" />
              Apply assignment change
            </label>
            <label>
              Internal note
              <textarea name="note" maxLength={4000} />
            </label>
          </StaffForm>
        </aside>
      </div>
      <h2>Vaccination documents</h2>
      <p>
        Standard boarding: records one week before arrival. Suites: two weeks.
        Deadlines await owner confirmation. Staff-entered dates do not imply
        vaccination validity.
      </p>
      {documents.error ? (
        <LoadError />
      ) : !documents.data?.length ? (
        <p>No documents supplied.</p>
      ) : (
        documents.data.map((d) => (
          <article className="document-card" key={d.id}>
            <h3>Record {d.id.slice(0, 8)}</h3>
            <p>
              Scan: <strong>{d.scan_status}</strong> · Review:{" "}
              <strong>{d.review_status}</strong>
            </p>
            {d.scan_status === "clean" ? (
              <p>
                <a href={`/api/staff/documents/${d.id}`}>
                  Open private record (60-second download link)
                </a>
              </p>
            ) : (
              <p className="notice">
                Quarantined: normal viewing and downloading are blocked until a
                configured scanner reports clean. Current scanner status:{" "}
                {d.scan_status}.
              </p>
            )}
            {d.reviewed_at && (
              <p>
                Reviewed by {names[d.reviewed_by] || d.reviewed_by} at{" "}
                {d.reviewed_at}. Reason: {d.review_reason}
              </p>
            )}
            <StaffForm key={`${d.id}-${d.version}`}>
              <Hidden action="document" id={d.id} version={d.version} />
              <label>
                Review status
                <select name="status" defaultValue={d.review_status}>
                  <option value="pending">Pending</option>
                  <option value="accepted" disabled={d.scan_status !== "clean"}>
                    Accepted (clean scan required)
                  </option>
                  <option value="needs replacement">Needs replacement</option>
                </select>
              </label>
              <Reason />
              <details>
                <summary>
                  Explicit vaccine dates (optional; no automatic validity)
                </summary>
                <p>
                  Dates are staff transcriptions, not calculated expiry or
                  validity. Clear both name and date to remove an entry.
                </p>
                {Array.from(
                  {
                    length: Math.min(
                      20,
                      Math.max(4, (d.vaccine_dates as Vaccine[]).length + 1),
                    ),
                  },
                  (_, i) => {
                    const v = (d.vaccine_dates as Vaccine[])[i];
                    return (
                      <div className="fields vaccine-row" key={i}>
                        <label>
                          Pet for entry {i + 1}
                          <select
                            name={`pet${i}`}
                            defaultValue={v?.pet_id || ""}
                          >
                            <option value="">Select pet</option>
                            {pets.map((p) => (
                              <option value={p.id} key={p.id}>
                                {p.name}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label>
                          Vaccine name
                          <input
                            name={`vaccine${i}`}
                            defaultValue={v?.vaccine || ""}
                            maxLength={100}
                          />
                        </label>
                        <label>
                          Recorded administration date
                          <input
                            type="date"
                            name={`date${i}`}
                            defaultValue={v?.date || ""}
                          />
                        </label>
                      </div>
                    );
                  },
                )}
              </details>
            </StaffForm>
          </article>
        ))
      )}
      <h2>Internal notes</h2>
      {notes.error ? (
        <LoadError />
      ) : (
        <>
          {notes.data?.map((n) => (
            <article className="document-card" key={n.id}>
              <p className="preserve-lines">{n.body}</p>
              <small>
                {names[n.actor] || n.actor} · {n.created_at}
              </small>
            </article>
          ))}
          <nav className="pagination">
            {np > 1 && (
              <Link href={`?page=${page}&notes=${np - 1}`}>Newer notes</Link>
            )}
            <span>Notes page {np}</span>
            {np * 25 < (notes.count || 0) && (
              <Link href={`?page=${page}&notes=${np + 1}`}>Older notes</Link>
            )}
          </nav>
        </>
      )}
      <h2>Activity history</h2>
      {history.error ? (
        <LoadError />
      ) : (
        <>
          <History rows={history.data || []} names={names} />
          <Pager
            page={page}
            count={history.count || 0}
            path={`/dashboard/requests/${id}`}
            params={{ notes: String(np) }}
          />
        </>
      )}
    </section>
  );
}
