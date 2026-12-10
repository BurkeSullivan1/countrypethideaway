import { staff } from "@/lib/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { StaffNav, Pager, pageNumber, LoadError } from "@/components/StaffUI";
export default async function Customers({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  const s = await staff();
  if (!s) redirect("/dashboard");
  const params = await searchParams,
    page = pageNumber(params.page),
    q = (params.q || "").replace(/[^\p{L}\p{N}@ .+_-]/gu, "").slice(0, 100);
  let query = s.client
    .from("customers")
    .select("id,name,email,phone,household_id", { count: "exact" })
    .order("name")
    .order("id")
    .range((page - 1) * 25, page * 25 - 1);
  if (q)
    query = query.or(`name.ilike.%${q}%,email.ilike.%${q}%,phone.ilike.%${q}%`);
  const { data, error, count } = await query;
  return (
    <section className="section">
      <StaffNav />
      <h1>Customers & pets</h1>
      <form className="filter-bar">
        <label>
          Search name, email, or phone
          <input name="q" defaultValue={q} />
        </label>
        <button className="button">Search</button>
      </form>
      {error ? (
        <LoadError />
      ) : (
        <>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Email</th>
                  <th>Phone</th>
                </tr>
              </thead>
              <tbody>
                {data?.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <Link href={`/dashboard/customers/${c.id}`}>
                        {c.name}
                      </Link>
                    </td>
                    <td>{c.email}</td>
                    <td>{c.phone}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!data?.length && <p>No matching customers.</p>}
          <Pager
            page={page}
            count={count || 0}
            path="/dashboard/customers"
            params={{ q }}
          />
        </>
      )}
    </section>
  );
}
