import { NextResponse } from "next/server";
import { z } from "zod";
import { staff, sameOrigin } from "@/lib/server";
import { limitedBody, safeLog, IntakeError } from "@/lib/intake-safety";
const id = z.uuid(),
  reason = z.string().trim().min(1).max(1000),
  short = z.string().trim().min(1).max(200);
const pet = z.object({
  name: short,
  species: z.enum(["dog", "cat"]),
  breed: z.string().max(200),
  age: z.string().max(200),
  care: z.string().max(3000),
});
export async function POST(request: Request) {
  if (!sameOrigin(request)) return new Response(null, { status: 403 });
  const session = await staff();
  if (!session)
    return NextResponse.json(
      { error: "Staff sign-in required." },
      { status: 401 },
    );
  try {
    const bytes = await limitedBody(request, 32 * 1024);
    const f = await new Request(request.url, {
      method: "POST",
      headers: { "Content-Type": request.headers.get("content-type") || "" },
      body: bytes,
    }).formData();
    const v = Object.fromEntries(f);
    const action = z
      .enum([
        "customer",
        "pet",
        "add-pet",
        "document",
        "annotate",
        "transition",
      ])
      .parse(v.action);
    let rpc: string, args: Record<string, unknown>;
    const recordId = id.parse(v.id);
    if (action === "customer") {
      rpc = "edit_customer";
      args = {
        p_id: recordId,
        p_version: z.coerce.number().int().positive().parse(v.version),
        p_reason: reason.parse(v.reason),
        p_data: z
          .object({
            name: short,
            email: z.email().max(254),
            phone: z.string().min(7).max(30),
            emergency_name: z.string().max(200),
            emergency_phone: z.string().max(30),
            vet: z.string().max(500),
          })
          .parse(v),
      };
    } else if (action === "pet" || action === "add-pet") {
      rpc = action === "pet" ? "edit_pet" : "add_pet";
      args = {
        ...(action === "pet"
          ? {
              p_id: recordId,
              p_version: z.coerce.number().int().positive().parse(v.version),
            }
          : { p_customer: recordId }),
        p_reason: reason.parse(v.reason),
        p_data: pet.parse(v),
      };
    } else if (action === "document") {
      rpc = "review_document";
      const dates = [];
      for (let i = 0; i < 20; i++) {
        const vaccine = f.get(`vaccine${i}`),
          date = f.get(`date${i}`),
          petId = f.get(`pet${i}`);
        if (vaccine || date) {
          dates.push(
            z
              .object({ pet_id: id, vaccine: short, date: z.iso.date() })
              .parse({ pet_id: petId, vaccine, date }),
          );
        }
      }
      args = {
        p_id: recordId,
        p_version: z.coerce.number().int().positive().parse(v.version),
        p_status: z
          .enum(["pending", "accepted", "needs replacement"])
          .parse(v.status),
        p_reason: reason.parse(v.reason),
        p_dates: dates,
      };
    } else if (action === "annotate") {
      rpc = "annotate_request";
      args = {
        p_id: recordId,
        p_note: z
          .string()
          .max(4000)
          .parse(v.note || ""),
        p_assignee: v.assignee ? id.parse(v.assignee) : null,
        p_change_assignment: v.changeAssignment === "on",
      };
    } else {
      rpc = "review_request";
      args = {
        p_id: recordId,
        p_status: z
          .enum(["In review", "Declined", "Cancelled"])
          .parse(v.status),
      };
    }
    const { error } = await session.client.rpc(rpc, args);
    if (error) {
      safeLog("staff_mutation", "database_rejected");
      return NextResponse.json(
        {
          error:
            "Change rejected. Refresh to check for newer changes, scan status, or a closed request.",
        },
        { status: 409 },
      );
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof IntakeError)
      return NextResponse.json({ error: e.message }, { status: e.status });
    return NextResponse.json(
      { error: "Check the form fields, dates, and change reason." },
      { status: 400 },
    );
  }
}
