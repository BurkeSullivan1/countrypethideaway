/** TEST ONLY: minimal Auth/Storage/PostgREST facsimile backed by PGlite.
 * No production auth bypass exists. Auth and Storage behavior here are mocked.
 */
import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import { database, staffId } from "./database";
export async function fixture() {
  const db = await database();
  await db.exec(
    `insert into auth.users values('${staffId}');insert into staff_members(user_id,role,display_name) values('${staffId}','staff','Synthetic reviewer');`,
  );
  const files = new Map<string, Buffer>(),
    signed = new Map<string, { path: string; expiry: number }>();
  let failUpload = false;
  const user = {
    id: staffId,
    email: "staff@example.test",
    aud: "authenticated",
    role: "authenticated",
    app_metadata: {},
    user_metadata: {},
    created_at: new Date().toISOString(),
  };
  const token = (exp: number) =>
    Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString(
      "base64url",
    ) +
    "." +
    Buffer.from(
      JSON.stringify({ sub: staffId, exp, role: "authenticated" }),
    ).toString("base64url") +
    ".synthetic-signature";
  const access = token(Math.floor(Date.now() / 1000) + 3600);
  const server = createServer(async (req, res) => {
    let buffer = Buffer.alloc(0);
    for await (const c of req) buffer = Buffer.concat([buffer, c]);
    const url = new URL(req.url!, "http://127.0.0.1:54329");
    const auth = String(req.headers.authorization || "").replace("Bearer ", "");
    let uid = "";
    try {
      const p = JSON.parse(
        Buffer.from(auth.split(".")[1], "base64url").toString(),
      );
      if (p.exp > Date.now() / 1000) uid = p.sub;
    } catch {}
    const service = auth === "synthetic-service-key";
    const send = (
      status: number,
      data: unknown,
      headers: Record<string, string> = {},
    ) => {
      res.writeHead(status, { "Content-Type": "application/json", ...headers });
      res.end(JSON.stringify(data));
    };
    try {
      if (url.pathname === "/auth/v1/token") {
        const b = JSON.parse(buffer.toString());
        return b.email === "staff@example.test" &&
          b.password === "synthetic-password"
          ? send(200, {
              access_token: access,
              token_type: "bearer",
              expires_in: 3600,
              expires_at: Math.floor(Date.now() / 1000) + 3600,
              refresh_token: "synthetic-refresh",
              user,
            })
          : send(400, { msg: "Invalid credentials" });
      }
      if (url.pathname === "/auth/v1/user")
        return uid === staffId
          ? send(200, user)
          : send(401, { msg: "Expired or unauthorized" });
      if (url.pathname.startsWith("/storage/v1/")) {
        const path = decodeURIComponent(
          url.pathname.split("/vaccinations/")[1] || "",
        );
        if (url.pathname.includes("/object/sign/") && req.method === "POST") {
          if (!service) return send(403, {});
          const id = randomUUID();
          signed.set(id, { path, expiry: Date.now() + 60000 });
          return send(200, { signedURL: "/object/signed/" + id });
        }
        if (url.pathname.includes("/object/signed/")) {
          const v = signed.get(url.pathname.split("/").at(-1)!);
          if (!v || v.expiry < Date.now()) return send(403, {});
          res.writeHead(200, { "Content-Type": "application/pdf" });
          return res.end(files.get(v.path));
        }
        if (!service) return send(403, {});
        if (req.method === "POST") {
          if (failUpload) {
            failUpload = false;
            return send(500, { message: "Synthetic storage failure" });
          }
          files.set(path, buffer);
          return send(200, { Key: "vaccinations/" + path });
        }
        if (req.method === "DELETE") {
          for (const p of JSON.parse(buffer.toString()).prefixes)
            files.delete(p);
          return send(200, []);
        }
        if (req.method === "GET") {
          if (!files.has(path)) return send(404, {});
          res.writeHead(200, { "Content-Type": "application/pdf" });
          return res.end(files.get(path));
        }
      }
      if (!url.pathname.startsWith("/rest/v1/")) return send(404, {});
      const data = await db.transaction(async (tx) => {
        await tx.exec(
          `set local role ${service ? "service_role" : uid ? "authenticated" : "anon"};`,
        );
        await tx.query("select set_config('request.jwt.claim.sub',$1,true)", [
          uid,
        ]);
        const body = buffer.length ? JSON.parse(buffer.toString()) : {};
        if (url.pathname.includes("/rpc/")) {
          const name = url.pathname.split("/").at(-1)!;
          if (!/^[a-z_]+$/.test(name)) throw new Error("bad rpc");
          const keys = Object.keys(body);
          const args = keys.map((k, i) => {
            if (!/^p_[a-z_]+$/.test(k)) throw new Error("bad arg");
            return `${k} => $${i + 1}`;
          });
          const values = keys.map((k) =>
            typeof body[k] === "object" && body[k] !== null
              ? JSON.stringify(body[k])
              : body[k],
          );
          return {
            rpc: true,
            value: (
              await tx.query<any>(
                `select ${name}(${args.join(",")}) result`,
                values,
              )
            ).rows[0].result,
          };
        }
        const table = url.pathname.split("/").at(-1)!;
        if (!/^[a-z_]+$/.test(table)) throw new Error("bad table");
        const args: unknown[] = [],
          where: string[] = [];
        const col = (c: string) => {
          if (/^[a-z_]+$/.test(c)) return '"' + c + '"';
          if (/^payload->>[a-z]+$/.test(c))
            return `payload->>'${c.split("->>")[1]}'`;
          throw new Error("bad column");
        };
        for (const [k, v] of url.searchParams) {
          if (["select", "order", "offset", "limit", "or"].includes(k))
            continue;
          const dot = v.indexOf("."),
            op = v.slice(0, dot),
            val = v.slice(dot + 1);
          if (op === "eq") {
            args.push(val);
            where.push(`${col(k)}=$${args.length}`);
          } else if (["gte", "lte", "gt", "lt"].includes(op)) {
            args.push(val);
            where.push(
              `${col(k)}${{ gte: ">=", lte: "<=", gt: ">", lt: "<" }[op]}$${args.length}`,
            );
          } else if (op === "in") {
            args.push(val.slice(1, -1).split(","));
            where.push(`${col(k)}=any($${args.length})`);
          } else if (op === "cs") {
            args.push(val);
            where.push(`${col(k)} @> $${args.length}::text[]`);
          }
        }
        if (url.searchParams.has("or")) {
          const clauses = url.searchParams.get("or")!.slice(1, -1).split(",");
          const or = clauses.map((c) => {
            const [name, , ...rest] = c.split(".");
            args.push(rest.join("."));
            return `${col(name)} ilike $${args.length}`;
          });
          where.push("(" + or.join(" or ") + ")");
        }
        const filter = where.length ? " where " + where.join(" and ") : "";
        if (req.method === "POST") {
          const keys = Object.keys(body);
          const values = keys.map((k) =>
            typeof body[k] === "object" ? JSON.stringify(body[k]) : body[k],
          );
          const result = await tx.query(
            `insert into ${table}(${keys.map(col).join(",")}) values(${keys.map((_, i) => "$" + (i + 1)).join(",")}) returning *`,
            values,
          );
          return { rows: result.rows, total: result.rows.length };
        }
        if (req.method === "PATCH") {
          const keys = Object.keys(body);
          const set = keys.map((k) => {
            args.push(
              typeof body[k] === "object" && body[k] !== null
                ? JSON.stringify(body[k])
                : body[k],
            );
            return `${col(k)}=$${args.length}`;
          });
          const result = await tx.query(
            `update ${table} set ${set.join(",")}${filter} returning *`,
            args,
          );
          return { rows: result.rows, total: result.rows.length };
        }
        const count = (
          await tx.query<any>(
            `select count(*)::int n from ${table}${filter}`,
            args,
          )
        ).rows[0].n;
        const order = (url.searchParams.get("order") || "")
          .split(",")
          .filter(Boolean)
          .map((s) => {
            const [c, d] = s.split(".");
            return col(c) + (d === "desc" ? " desc" : " asc");
          });
        const offset = Number(url.searchParams.get("offset") || 0),
          limit = Number(url.searchParams.get("limit") || 1000);
        const result = await tx.query<any>(
          `select * from ${table}${filter}${order.length ? " order by " + order.join(",") : ""} limit ${limit} offset ${offset}`,
          args,
        );
        if (
          table === "request_pets" &&
          url.searchParams.get("select")?.includes("pets(")
        )
          for (const r of result.rows)
            r.pets = (
              await tx.query("select * from pets where id=$1", [r.pet_id])
            ).rows[0];
        return { rows: result.rows, total: count };
      });
      if ("rpc" in data) return send(200, data.value);
      if (req.method === "HEAD") {
        res.writeHead(200, { "content-range": `0-0/${data.total}` });
        return res.end();
      }
      return send(200, data.rows, {
        "content-range": `0-${Math.max(0, data.rows.length - 1)}/${data.total}`,
      });
    } catch (e) {
      send(400, {
        message: e instanceof Error ? e.message : "fixture error",
        code: "TEST_DB_ERROR",
      });
    }
  });
  await new Promise<void>((resolve) =>
    server.listen(54329, "127.0.0.1", resolve),
  );
  return {
    db,
    files,
    signed,
    failNextUpload: () => {
      failUpload = true;
    },
    expiredToken: token(1),
    close: async () => {
      await new Promise<void>((resolve, reject) =>
        server.close((e) => (e ? reject(e) : resolve())),
      );
      await db.close();
    },
  };
}
