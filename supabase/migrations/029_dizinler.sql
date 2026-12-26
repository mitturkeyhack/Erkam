-- 029: hesap silinirken taranan bağlar için eksik dizinler
create index if not exists oda_susturma_kisi_idx on public.oda_susturma (kisi);
create index if not exists oda_sabitleri_kisi_idx on public.oda_sabitleri (kisi);
create index if not exists acilislar_kullanici_idx on public.acilislar (kullanici);
