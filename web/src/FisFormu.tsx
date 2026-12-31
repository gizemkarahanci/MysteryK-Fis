import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { paraKutuya, paraOku, paraYaz, topla } from './para'
import { Simge } from './Simge'
import { bugun } from './tarih'
import { AyniFisHatasi, KATEGORI_ADI, KATEGORILER, type FisGirdisi, type Kategori } from './tipler'

export type Taslak = { [K in 'magaza' | 'tarih' | 'toplam' | 'kategori']: FisGirdisi[K] | null } & Pick<FisGirdisi, 'kalemler'>
interface SatirMetni { no: number; ad: string; tutar: string }

/** okundu: bilgiler yapay zekâdan geldiyse boş kalan alanlar "Okunamadı" diye işaretlenir. */
export function FisFormu({ ilk, okundu, dugme, kaydet, vazgec }: { ilk: Taslak; okundu?: boolean; dugme: string; kaydet: (f: FisGirdisi, yineDe: boolean) => Promise<void>; vazgec: string }) {
  const [magaza, setMagaza] = useState(ilk.magaza ?? '')
  const [tarih, setTarih] = useState(ilk.tarih ?? (okundu ? '' : bugun()))
  const [toplam, setToplam] = useState(ilk.toplam === null ? '' : paraKutuya(ilk.toplam))
  const [kategori, setKategori] = useState<Kategori | ''>(ilk.kategori ?? '')
  const [satirlar, setSatirlar] = useState<SatirMetni[]>(() => ilk.kalemler.map((k, i) => ({ no: i, ad: k.ad, tutar: paraKutuya(k.tutar) })))
  const [hatalar, setHatalar] = useState<Record<string, string>>({})
  const [hata, setHata] = useState('')
  const [ayni, setAyni] = useState<number | null>(null)
  const [bekle, setBekle] = useState(false)

  const dolu = satirlar.filter((s) => s.ad.trim() || s.tutar.trim())
  const tutarlar = dolu.map((s) => paraOku(s.tutar))
  const urunToplami = dolu.length && tutarlar.every((t) => t !== null) ? topla(tutarlar as number[]) : null
  const yazilan = paraOku(toplam)
  const satirYaz = (no: number, d: Partial<SatirMetni>) => setSatirlar((l) => l.map((s) => (s.no === no ? { ...s, ...d } : s)))
  const satirEkle = () => setSatirlar((l) => [...l, { no: Math.max(-1, ...l.map((s) => s.no)) + 1, ad: '', tutar: '' }])

  const gonder = async (e?: FormEvent, yineDe = false) => {
    e?.preventDefault()
    const h: Record<string, string> = {}
    if (!magaza.trim()) h.magaza = 'Mağaza adını yaz.'
    if (!tarih) h.tarih = 'Fişin tarihini seç.'
    else if (tarih > bugun()) h.tarih = 'Tarih gelecekte olamaz.'
    if (yazilan === null || yazilan <= 0) h.toplam = 'Toplamı 125,50 gibi yaz.'
    else if (yazilan >= 1e7) h.toplam = 'Toplam çok büyük.'
    if (!kategori) h.kategori = 'Bir kategori seç.'
    if (dolu.some((s) => !s.ad.trim() || paraOku(s.tutar) === null)) h.kalemler = 'Her ürünün adı ve tutarı olmalı. İstemediğin satırı silebilirsin.'
    setHatalar(h); setHata(''); setAyni(null)
    if (Object.keys(h).length) return
    setBekle(true)
    try {
      await kaydet({ magaza: magaza.trim(), tarih, toplam: yazilan!, kategori: kategori as Kategori, kalemler: dolu.map((s) => ({ ad: s.ad.trim(), tutar: paraOku(s.tutar)! })) }, yineDe)
    } catch (x) {
      setHata((x as Error).message); setAyni(x instanceof AyniFisHatasi ? x.ayniFisId : null); setBekle(false)
    }
  }
  const alan = (ad: string, bosMu: boolean) => {
    const m = hatalar[ad] ?? (okundu && bosMu ? 'Okunamadı, sen yaz.' : '')
    return { props: { 'aria-invalid': !!hatalar[ad] || undefined, 'aria-describedby': m ? `h-${ad}` : undefined }, not: m && <small className={hatalar[ad] ? 'alan-hata' : 'alan-uyari'} id={`h-${ad}`}>{m}</small> }
  }
  const M = alan('magaza', !magaza), T = alan('tarih', !tarih), P = alan('toplam', !toplam), K = alan('kategori', !kategori)
  return (
    <form className="kutu form" onSubmit={gonder} noValidate>
      <label className="tam">Mağaza<input value={magaza} maxLength={100} onChange={(e) => setMagaza(e.target.value)} {...M.props} />{M.not}</label>
      <label>Tarih<input type="date" value={tarih} max={bugun()} min="2000-01-01" onChange={(e) => setTarih(e.target.value)} {...T.props} />{T.not}</label>
      <label>Kategori<select value={kategori} onChange={(e) => setKategori(e.target.value as Kategori)} {...K.props}><option value="" disabled>Seç</option>{KATEGORILER.map((k) => <option key={k} value={k}>{KATEGORI_ADI[k]}</option>)}</select>{K.not}</label>
      <fieldset className="tam">
        <legend>Ürünler <small>(istersen boş bırak)</small></legend>
        {satirlar.map((s, i) => (
          <div className="urun" key={s.no}>
            <input aria-label={`${i + 1}. ürünün adı`} placeholder="Ürün" maxLength={120} value={s.ad} onChange={(e) => satirYaz(s.no, { ad: e.target.value })} />
            <input aria-label={`${i + 1}. ürünün tutarı`} placeholder="0,00" className="para" value={s.tutar} onChange={(e) => satirYaz(s.no, { tutar: e.target.value })} />
            <button type="button" className="ikon" aria-label={`${i + 1}. ürünü sil`} onClick={() => setSatirlar((l) => l.filter((x) => x.no !== s.no))}><Simge ad="kapat" /></button>
          </div>
        ))}
        {hatalar.kalemler && <small className="alan-hata">{hatalar.kalemler}</small>}
        {satirlar.length < 200 && <button type="button" className="btn ikincil kucuk" onClick={satirEkle}><Simge ad="arti" /> Ürün ekle</button>}
      </fieldset>
      <label className="tam">Toplam (TL)<input className="para buyuk" inputMode="decimal" placeholder="0,00" value={toplam} onChange={(e) => setToplam(e.target.value)} {...P.props} />{P.not}</label>
      {urunToplami !== null && urunToplami > 0 && urunToplami !== yazilan && (
        <p className="tam fark">Ürünlerin toplamı {paraYaz(urunToplami)}. <button type="button" className="baglanti" onClick={() => setToplam(paraKutuya(urunToplami))}>Bunu toplam yap</button></p>
      )}
      {hata && (
        <div className="tam hata" role="alert"><p>{hata}</p>
          {ayni !== null && <p><Link to={`/fisler/${ayni}`}>Kayıtlı fişe bak</Link> <button type="button" className="baglanti" disabled={bekle} onClick={() => gonder(undefined, true)}>Yine de ekle</button></p>}
        </div>
      )}
      <div className="tam form-alt"><button className="btn" disabled={bekle}>{bekle ? 'Kaydediliyor…' : dugme}</button><Link className="btn ikincil" to={vazgec}>Vazgeç</Link></div>
    </form>
  )
}
