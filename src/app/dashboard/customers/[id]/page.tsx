import { staff } from "@/lib/server";
import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { z } from "zod";
import StaffForm from "@/components/StaffForm";
import {
  StaffNav,
  Field,
  Hidden,
  Reason,
  History,
  Pager,
  pageNumber,
  LoadError,
} from "@/components/StaffUI";
export default async function Customer({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ page?: string; activity?: string }>;
}) {
  const s = await staff();
  if (!s) redirect("/dashboard");
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const { data: c, error } = await s.client
    .from("customers")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) return <LoadError />;
  if (!c) notFound();
  const query = await searchParams,
    p = pageNumber(query.page),
    a = pageNumber(query.activity);
  const household = await s.client
    .from("customers")
    .select("id,name")
    .eq("household_id", c.household_id);
  const members = household.data || [];
  const [pets, requests, history] = await Promise.all([
    s.client
      .from("pets")
      .select("id,name,species,customer_id")
      .in(
        "customer_id",
        members.map((m) => m.id),
      )
      .order("name"),
    s.client
      .from("booking_requests")
      .select("id,kind,status,payload,created_at", { count: "exact" })
      .eq("customer_id", id)
      .order("created_at", { ascending: false })
      .order("id")
      .range((p - 1) * 25, p * 25 - 1),
    s.client
      .from("operational_history")
      .select("*", { count: "exact" })
      .eq("customer_id", id)
      .order("created_at", { ascending: false })
      .order("id")
      .range((a - 1) * 25, a * 25 - 1),
  ]);
  return (
    <section className="section">
      <StaffNav />
      <h1>{c.name}</h1>
      <p>
        Household: {c.household_id}. Changes update current records; original
        request details remain unchanged.
      </p>
      <div className="two-col">
        <div>
          <h2>Contact & care contacts</h2>
          <StaffForm key={c.version}>
            <Hidden action="customer" id={id} version={c.version} />
            <div className="fields">
              <Field name="name" label="Full name" value={c.name} required />
              <Field
                name="email"
                label="Email"
                value={c.email}
                type="email"
                required
              />
              <Field name="phone" label="Phone" value={c.phone} required />
              <Field
                name="emergency_name"
                label="Emergency contact"
                value={c.emergency_name}
              />
              <Field
                name="emergency_phone"
                label="Emergency phone"
                value={c.emergency_phone}
              />
              <Field name="vet" label="Veterinarian / phone" value={c.vet} />
            </div>
            <Reason />
          </StaffForm>
        </div>
        <aside>
          <h2>Household pets</h2>
          {pets.error || household.error ? (
            <LoadError />
          ) : (
            <ul>
              {pets.data?.map((pet) => (
                <li key={pet.id}>
                  <Link href={`/dashboard/pets/${pet.id}`}>{pet.name}</Link> ·{" "}
                  {pet.species}
                </li>
              ))}
            </ul>
          )}
          <h3>Household contacts</h3>
          {members.map((m) => (
            <p key={m.id}>
              <Link href={`/dashboard/customers/${m.id}`}>{m.name}</Link>
            </p>
          ))}
          <details>
            <summary>Add a pet to this customer’s household</summary>
            <StaffForm>
              <Hidden action="add-pet" id={id} />
              <Field name="name" label="Pet name" required />
              <label>
                Species
                <select name="species">
                  <option value="dog">Dog</option>
                  <option value="cat">Cat</option>
                </select>
              </label>
              <Field name="breed" label="Breed" />
              <Field name="age" label="Age" />
              <label>
                Care instructions
                <textarea name="care" maxLength={3000} />
              </label>
              <Reason />
            </StaffForm>
          </details>
        </aside>
      </div>
      <h2>Related requests</h2>
      {requests.error ? (
        <LoadError />
      ) : (
        <>
          {requests.data?.map((r) => (
            <p key={r.id}>
              <Link href={`/dashboard/requests/${r.id}`}>
                {r.kind} · {r.payload.arrival}
              </Link>{" "}
              · {r.status} — not confirmed
            </p>
          ))}
          <Pager
            page={p}
            count={requests.count || 0}
            path={`/dashboard/customers/${id}`}
            params={{ activity: String(a) }}
          />
        </>
      )}
      <h2>Customer & pet change history</h2>
      {history.error ? (
        <LoadError />
      ) : (
        <>
          <History rows={history.data || []} />
          <nav className="pagination">
            {a > 1 && (
              <Link href={`?page=${p}&activity=${a - 1}`}>Newer activity</Link>
            )}
            <span>Activity page {a}</span>
            {a * 25 < (history.count || 0) && (
              <Link href={`?page=${p}&activity=${a + 1}`}>Older activity</Link>
            )}
          </nav>
        </>
      )}
    </section>
  );
}
