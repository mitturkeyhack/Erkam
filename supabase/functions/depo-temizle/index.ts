// ERKAM — Depo temizliği: hiçbir profilde, kelamda ya da mesajda kullanılmayan (yetim) dosyaları siler.
// Yalnızca yetim dosyalara dokunduğu için kim çağırırsa çağırsın kullanılan bir dosya silinmez.
import { createClient } from "npm:@supabase/supabase-js@2";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const ISLER = [["gorseller", "yetim_dosyalar"], ["sohbet", "yetim_sohbet"]];
let son = 0;

Deno.serve(async () => {
  const cevap = (silinen: number) => new Response(JSON.stringify({ silinen }), { headers: { "Content-Type": "application/json" } });
  if (Date.now() - son < 30_000) return cevap(0);   // girişsiz çağrılabildiği için art arda çalıştırılıp sunucu yorulamasın
  son = Date.now();
  try {
    let silinen = 0;
    for (const [kova, islev] of ISLER) {
      const { data, error } = await db.rpc(islev);
      if (error?.code === "PGRST202") continue;       // sohbet kovası bu veritabanında henüz yok
      if (error) throw error;
      const adlar: string[] = data || [];
      for (let i = 0; i < adlar.length; i += 100) {
        const parca = adlar.slice(i, i + 100);
        const r = await db.storage.from(kova).remove(parca);
        if (r.error) throw r.error;
        silinen += parca.length;
      }
    }
    return cevap(silinen);
  } catch (e) {
    console.log("temizlik hata", String(e));
    return new Response("hata", { status: 500 });
  }
});
