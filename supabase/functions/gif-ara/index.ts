// ERKAM — GIF araması. KLIPY anahtarı uygulamada ya da depoda değil, Supabase'in gizli ayarında (KLIPY_ANAHTAR) durur.
// KLIPY'ye üyenin kimliği değil, geri çevrilemeyen bir özeti gider. Yalnız giriş yapmış üyeler arayabilir.
import { createClient } from "npm:@supabase/supabase-js@2";

const GIZLI = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const db = createClient(Deno.env.get("SUPABASE_URL")!, GIZLI, { auth: { persistSession: false } });
const BASLIK = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Content-Type": "application/json",
};
const cevap = (v: unknown, durum = 200) => new Response(JSON.stringify(v), { status: durum, headers: BASLIK });

async function ozet(m: string) {
  const b = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(GIZLI.slice(-24) + m)));
  return Array.from(b.slice(0, 16), (x) => x.toString(16).padStart(2, "0")).join("");
}

// Kişi başına dakikada 40 arama
const sayac = new Map<string, { n: number; bas: number }>();
function hizli(kisi: string) {
  const s = sayac.get(kisi), simdi = Date.now();
  if (!s || simdi - s.bas > 60_000) { sayac.set(kisi, { n: 1, bas: simdi }); if (sayac.size > 2000) sayac.clear(); return false; }
  return ++s.n > 40;
}

const kaynak = (u: unknown) => typeof u === "string" && /^https:\/\/static\.klipy\.com\/([A-Za-z0-9_-]+\/){1,12}[A-Za-z0-9_-]+\.(gif|webp|mp4)$/.test(u);
type Dosya = { url: string; width: number; height: number; size: number };

// KLIPY kaydı -> {t, y: gönderilen dosya, k: küçük önizleme, g, u, ad}. Reklam ve eksik kayıt atlanır.
export function sadelestir(o: any, sesli: boolean) {
  const f = o?.file;
  if (!f || typeof f !== "object") return null;
  const ad = String(o.title || "").slice(0, 60);
  if (sesli) {
    const m = o.file_meta?.mp4 || {};
    if (!kaynak(f.mp4)) return null;
    return { t: "sesgif", y: f.mp4, k: kaynak(f.webp) ? f.webp : kaynak(f.gif) ? f.gif : undefined, g: m.width || 320, u: m.height || 240, ad };
  }
  const sec = (boylar: string[], enCok: number): Dosya | null => {
    for (const b of boylar) for (const t of ["webp", "gif"]) {
      const d = f[b]?.[t];
      if (d && kaynak(d.url) && (!d.size || d.size <= enCok)) return d;
    }
    return null;
  };
  const y = sec(["md", "sm", "xs"], 2_500_000), k = sec(["sm", "xs", "md"], 900_000);
  return y && { t: "gif", y: y.url, k: (k || y).url, g: y.width, u: y.height, ad };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: BASLIK });
  try {
    const { data } = await db.auth.getUser((req.headers.get("Authorization") || "").replace(/^Bearer /, ""));
    if (!data?.user || data.user.is_anonymous) return cevap({ hata: "giris_gerekli" }, 401);
    const anahtar = Deno.env.get("KLIPY_ANAHTAR");
    if (!anahtar) return cevap({ l: [], devam: false, kapali: true });
    if (hizli(data.user.id)) return cevap({ hata: "cok_hizli" }, 429);
    const g = await req.json(), sesli = g.tur === "sesgif", q = String(g.q || "").trim().slice(0, 60);
    const sayfa = Math.min(20, Math.max(1, Number(g.sayfa) || 1));
    const p = new URLSearchParams({ page: String(sayfa), per_page: "24", locale: "tr_TR", content_filter: "high", customer_id: await ozet(data.user.id) });
    if (q) p.set("q", q);
    const r = await fetch(`https://api.klipy.com/api/v1/${encodeURIComponent(anahtar)}/${sesli ? "clips" : "gifs"}/${q ? "search" : "trending"}?${p}`, { signal: AbortSignal.timeout(8000) });
    if (!r.ok) { console.log("klipy", r.status); return cevap({ hata: "klipy_" + r.status }, 502); }
    const d = (await r.json())?.data;
    return cevap({ l: (d?.data || []).map((o: any) => sadelestir(o, sesli)).filter(Boolean), devam: !!d?.has_next });
  } catch (e) {
    console.log("gif-ara", String(e).replace(/v1\/[^/]+/, "v1/…"));
    return cevap({ hata: "olmadi" }, 502);
  }
});
