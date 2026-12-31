// Sunucusuz deneme sürümü: API ile aynı kurallar, kayıtlar yalnızca bu tarayıcıda durur.
import ornek from '../../../ornek-veri/fisler.json'
import { topla } from '../para'
import { ayEkle, buAy, bugun, gunEkle } from '../tarih'
import { AyniFisHatasi, KATEGORILER, type Butce, type Fis, type FisGirdisi, type Kategori, type VeriKaynagi } from '../tipler'

const ANAHTAR = 'mysteryfis-demo-1'
const SAYFA = 12
interface Depo { gun: string; degisti: boolean; sonId: number; fisler: Fis[]; butceler: Butce[] }

function ornekDepo(): Depo {
  const gun = bugun()
  const fisler = ornek.fisler.map(({ gunOnce, kategori, ...f }, i) => ({ ...f, id: i + 1, kategori: kategori as Kategori, tarih: gunEkle(gun, -gunOnce) }))
  return { gun, degisti: false, sonId: fisler.length, fisler, butceler: ornek.butceler as Butce[] }
}

let depo = oku()

function oku(): Depo {
  try {
    const d = JSON.parse(localStorage.getItem(ANAHTAR) ?? 'null') as Depo | null
    // Örnekler güne göre üretilir: ziyaretçi bir şey değiştirmediyse her gün tazelenir, değiştirdiyse kayıtlarına dokunulmaz.
    if (d && Array.isArray(d.fisler) && Array.isArray(d.butceler) && (d.degisti || d.gun === bugun())) return d
  } catch { /* bozuk ya da kapalı depolama: örnek veriyle devam */ }
  return ornekDepo()
}
function yaz(yeni: Partial<Depo>) {
  depo = { ...depo, ...yeni, degisti: true }
  try { localStorage.setItem(ANAHTAR, JSON.stringify(depo)) } catch { /* depolama kapalıysa kayıtlar sayfa açıkken bellekte durur */ }
}
// Başka sekmede yapılan değişiklik buraya da alınır, yoksa sekmeler birbirinin kaydını ezer.
window.addEventListener('storage', (e) => { if (e.key === ANAHTAR) depo = oku() })

export function demoSifirla() {
  try { localStorage.removeItem(ANAHTAR) } catch { /* depolama kapalı */ }
  depo = ornekDepo()
}

const kucuk = (s: string) => s.toLocaleLowerCase('tr-TR')
const ayi = (f: Fis) => f.tarih.slice(0, 7)
const toplami = (l: Fis[]) => topla(l.map((f) => f.toplam))
function bul(id: number) {
  const f = depo.fisler.find((x) => x.id === id)
  if (!f) throw new Error('Bu fiş bulunamadı. Silinmiş olabilir.')
  return f
}
function denetle(f: FisGirdisi) {
  if (f.tarih > bugun()) throw new Error('Fişin tarihi gelecekte olamaz.')
  if (f.tarih < '2000') throw new Error('Fişin tarihini kontrol et.')
}

export const demo: VeriKaynagi = {
  async ozet(ay = buAy()) {
    const g = Number(bugun().slice(8))
    // Önceki ay o güne kadar bitmişse tamamı alınır (31 Aralık'ta Kasım gibi).
    const gun = ay === buAy() && gunEkle(`${ayEkle(ay, -1)}-01`, g) < `${ay}-01` ? g : null
    const buAyki = depo.fisler.filter((f) => ayi(f) === ay)
    const onceki = depo.fisler.filter((f) => ayi(f) === ayEkle(ay, -1) && (gun === null || Number(f.tarih.slice(8)) <= gun))
    const magazalar = [...new Set(buAyki.map((f) => f.magaza))].map((magaza) => {
      const l = buAyki.filter((f) => f.magaza === magaza)
      return { magaza, toplam: toplami(l), adet: l.length }
    }).sort((a, b) => b.toplam - a.toplam || a.magaza.localeCompare(b.magaza, 'tr')).slice(0, 5)
    return {
      ay, toplam: toplami(buAyki), adet: buAyki.length, onceki: toplami(onceki), karsilastirmaGunu: gun, magazalar,
      kategoriler: KATEGORILER.map((k) => ({
        kategori: k, toplam: toplami(buAyki.filter((f) => f.kategori === k)), onceki: toplami(onceki.filter((f) => f.kategori === k)),
        sinir: depo.butceler.find((b) => b.kategori === k)?.aylikSinir ?? null, var: buAyki.some((f) => f.kategori === k),
      })).filter((k) => k.var || k.sinir !== null).map(({ var: _, ...k }) => k).sort((a, b) => b.toplam - a.toplam),
      sonAylar: [-5, -4, -3, -2, -1, 0].map((n) => ayEkle(ay, n)).map((a) => ({ ay: a, toplam: toplami(depo.fisler.filter((f) => ayi(f) === a)) })),
    }
  },
  async listele(f) {
    const ara = kucuk((f.ara ?? '').trim())
    const uyan = depo.fisler
      .filter((x) => (!ara || kucuk(x.magaza).includes(ara) || x.kalemler.some((k) => kucuk(k.ad).includes(ara))) && (!f.kategori || x.kategori === f.kategori) && (!f.ay || ayi(x) === f.ay))
      .sort((a, b) => b.tarih.localeCompare(a.tarih) || b.id - a.id)
    const sayfa = Math.min(Math.max(1, f.sayfa ?? 1), Math.max(1, Math.ceil(uyan.length / SAYFA)))
    return {
      kayitlar: uyan.slice((sayfa - 1) * SAYFA, sayfa * SAYFA).map(({ kalemler, ...x }) => ({ ...x, kalemSayisi: kalemler.length })),
      toplam: uyan.length, tutar: toplami(uyan), sayfa, sayfaBoyutu: SAYFA,
    }
  },
  async detay(id) { return bul(id) },
  async ekle(f, yineDe) {
    denetle(f)
    const ayni = yineDe ? undefined : depo.fisler.find((x) => kucuk(x.magaza) === kucuk(f.magaza) && x.tarih === f.tarih && x.toplam === f.toplam)
    if (ayni) throw new AyniFisHatasi('Bu fiş daha önce eklenmiş görünüyor: mağaza, tarih ve toplam aynı.', ayni.id)
    const yeni = { ...f, id: depo.sonId + 1 }
    yaz({ sonId: yeni.id, fisler: [...depo.fisler, yeni] })
    return yeni
  },
  async degistir(id, f) {
    denetle(f)
    bul(id)
    const yeni = { ...f, id }
    yaz({ fisler: depo.fisler.map((x) => (x.id === id ? yeni : x)) })
    return yeni
  },
  async sil(id) {
    bul(id)
    yaz({ fisler: depo.fisler.filter((x) => x.id !== id) })
  },
  async butceler() { return KATEGORILER.flatMap((k) => depo.butceler.find((b) => b.kategori === k) ?? []) },
  async butceYaz(k, aylikSinir) {
    const kalan = depo.butceler.filter((b) => b.kategori !== k)
    yaz({ butceler: aylikSinir === null ? kalan : [...kalan, { kategori: k, aylikSinir }] })
  },
}
