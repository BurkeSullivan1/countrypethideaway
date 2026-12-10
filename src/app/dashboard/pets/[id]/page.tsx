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
export default async function Pet({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const s = await staff();
  if (!s) redirect("/dashboard");
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const { data: p, error } = await s.client
    .from("pets")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) return <LoadError />;
  if (!p) notFound();
  const page = pageNumber((await searchParams).page);
  const [history, requests] = await Promise.all([
    s.client
      .from("operational_history")
      .select("*", { count: "exact" })
      .eq("pet_id", id)
      .order("created_at", { ascending: false })
      .order("id")
      .range((page - 1) * 25, page * 25 - 1),
    s.client
      .from("request_pets")
      .select("request_id,booking_requests(id,status,payload)")
      .eq("pet_id", id),
  ]);
  return (
    <section className="section page-content">
      <StaffNav />
      <h1>{p.name}</h1>
      <p>
        <Link href={`/dashboard/customers/${p.customer_id}`}>
          Customer, household & emergency/veterinary contacts
        </Link>
      </p>
      <StaffForm key={p.version}>
        <Hidden action="pet" id={id} version={p.version} />
        <div className="fields">
          <Field name="name" label="Pet name" value={p.name} required />
          <label>
            Species
            <select name="species" defaultValue={p.species}>
              <option value="dog">Dog</option>
              <option value="cat">Cat</option>
            </select>
          </label>
          <Field name="breed" label="Breed" value={p.breed || ""} />
          <Field name="age" label="Age" value={p.age || ""} />
          <label className="full">
            Care instructions
            <textarea
              name="care"
              maxLength={3000}
              defaultValue={p.care || ""}
            />
          </label>
        </div>
        <Reason />
      </StaffForm>
      <p>
        No vaccine validity is inferred. Review staff-entered dates on each
        request’s documents.
      </p>
      <h2>Related request history</h2>
      {requests.error ? (
        <LoadError />
      ) : (
        requests.data?.map((r) => (
          <p key={r.request_id}>
            <Link href={`/dashboard/requests/${r.request_id}`}>
              Request {r.request_id}
            </Link>
          </p>
        ))
      )}
      <h2>Pet change history</h2>
      {history.error ? (
        <LoadError />
      ) : (
        <>
          <History rows={history.data || []} />
          <Pager
            page={page}
            count={history.count || 0}
            path={`/dashboard/pets/${id}`}
          />
        </>
      )}
    </section>
  );
}
