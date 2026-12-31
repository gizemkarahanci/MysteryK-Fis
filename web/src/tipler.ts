export const KATEGORILER = ['Market', 'Yemek', 'Giyim', 'Ulasim', 'Saglik', 'Ev', 'Eglence', 'Diger'] as const
export type Kategori = (typeof KATEGORILER)[number]
export const KATEGORI_ADI: Record<Kategori, string> = {
  Market: 'Market', Yemek: 'Yemek', Giyim: 'Giyim', Ulasim: 'Ulaşım', Saglik: 'Sağlık', Ev: 'Ev', Eglence: 'Eğlence', Diger: 'Diğer',
}

export interface Kalem { ad: string; tutar: number }
export interface FisGirdisi { magaza: string; tarih: string; toplam: number; kategori: Kategori; kalemler: Kalem[] }
export interface Fis extends FisGirdisi { id: number }
export interface FisSatiri extends Omit<Fis, 'kalemler'> { kalemSayisi: number }
export interface FisSayfasi { kayitlar: FisSatiri[]; toplam: number; tutar: number; sayfa: number; sayfaBoyutu: number }
export interface Filtre { ara?: string; kategori?: string; ay?: string; sayfa?: number }
export interface KategoriToplami { kategori: Kategori; toplam: number; onceki: number; sinir: number | null }
export interface Ozet {
  ay: string; toplam: number; adet: number; onceki: number; karsilastirmaGunu: number | null
  kategoriler: KategoriToplami[]; sonAylar: { ay: string; toplam: number }[]; magazalar: { magaza: string; toplam: number; adet: number }[]
}
export interface Butce { kategori: Kategori; aylikSinir: number }

/** Aynı mağaza, tarih ve toplamla kayıtlı bir fiş var. */
export class AyniFisHatasi extends Error {
  ayniFisId: number
  constructor(mesaj: string, id: number) { super(mesaj); this.ayniFisId = id }
}

export interface VeriKaynagi {
  ozet(ay?: string): Promise<Ozet>
  listele(f: Filtre): Promise<FisSayfasi>
  detay(id: number): Promise<Fis>
  ekle(f: FisGirdisi, yineDe?: boolean): Promise<Fis>
  degistir(id: number, f: FisGirdisi): Promise<Fis>
  sil(id: number): Promise<void>
  butceler(): Promise<Butce[]>
  butceYaz(k: Kategori, sinir: number | null): Promise<void>
}
