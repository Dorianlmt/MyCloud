import { getStore } from "@netlify/blobs";
import crypto from "node:crypto";
const sec = () => process.env.SESSION_SECRET || process.env.APP_PASSWORD || "";
const sign = e => crypto.createHmac("sha256", sec()).update(String(e)).digest("hex");
const sha = s => crypto.createHash("sha256").update(String(s)).digest();
const ok = t => { const [e, h] = (t || "").split("."); return !!sec() && e && h && h.length === 64 && +e > Date.now() && crypto.timingSafeEqual(Buffer.from(h), Buffer.from(sign(e))); };
const J = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { "content-type": "application/json" } });

export default async (req) => {
  const u = new URL(req.url), p = u.pathname.replace(/^\/api\//, "").split("/"), m = req.method;
  if (p[0] === "login") {
    const b = await req.json().catch(() => ({}));
    await new Promise(r => setTimeout(r, 800));
    const pw = process.env.APP_PASSWORD || "";
    if (!pw || !crypto.timingSafeEqual(sha(b.password || ""), sha(pw))) return J({ error: "Mot de passe incorrect" }, 401);
    const e = Date.now() + 7 * 864e5;
    return J({ token: e + "." + sign(e) });
  }
  const t = (req.headers.get("authorization") || "").slice(7) || u.searchParams.get("t");
  if (!ok(t)) return J({ error: "auth" }, 401);
  const st = getStore("mycloud");
  const idx = (await st.get("index", { type: "json" })) || { items: [], folders: [] };
  const save = () => st.setJSON("index", idx);

  if (p[0] === "list") return J(idx);
  if (p[0] === "upload" && m === "POST") {
    const buf = await req.arrayBuffer();
    if (buf.byteLength > 5.5e6) return J({ error: "Fichier trop lourd (5 Mo max)" }, 413);
    const id = crypto.randomUUID();
    await st.set("f/" + id, buf);
    const it = { id, name: u.searchParams.get("name") || "fichier", section: u.searchParams.get("section"), folder: u.searchParams.get("folder") || null, size: buf.byteLength, mime: req.headers.get("content-type") || "application/octet-stream", date: Date.now() };
    idx.items.push(it); await save();
    return J(it);
  }
  if (p[0] === "file") {
    const it = idx.items.find(i => i.id === p[1]);
    if (!it) return J({ error: "introuvable" }, 404);
    const buf = await st.get("f/" + it.id, { type: "arrayBuffer" });
    return new Response(buf, { headers: { "content-type": it.mime, "content-disposition": (u.searchParams.get("dl") ? "attachment" : "inline") + "; filename*=UTF-8''" + encodeURIComponent(it.name), "cache-control": "private, max-age=3600" } });
  }
  if (p[0] === "item" && m === "DELETE") {
    idx.items = idx.items.filter(i => i.id !== p[1]);
    await st.delete("f/" + p[1]); await save(); return J({ ok: 1 });
  }
  if (p[0] === "folder") {
    if (m === "POST") {
      const b = await req.json();
      const f = { id: crypto.randomUUID(), name: String(b.name).slice(0, 60), section: b.section };
      idx.folders.push(f); await save(); return J(f);
    }
    if (m === "DELETE") {
      const del = idx.items.filter(i => i.folder === p[1]);
      await Promise.all(del.map(i => st.delete("f/" + i.id)));
      idx.items = idx.items.filter(i => i.folder !== p[1]);
      idx.folders = idx.folders.filter(f => f.id !== p[1]);
      await save(); return J({ ok: 1 });
    }
  }
  if (p[0] === "data" && ["notes", "events"].includes(p[1])) {
    if (m === "PUT") { await st.setJSON("d/" + p[1], await req.json()); return J({ ok: 1 }); }
    return J((await st.get("d/" + p[1], { type: "json" })) || (p[1] === "notes" ? { text: "" } : []));
  }
  return J({ error: "not found" }, 404);
};
export const config = { path: "/api/*" };
