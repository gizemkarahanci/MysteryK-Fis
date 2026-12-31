import { useState, type FormEvent } from 'react'
import { Hata, SinirCubugu, useVeri, Yukleniyor } from '../parcalar'
import { paraKisa, paraKutuya, paraOku } from '../para'
import { ayYaz, buAy } from '../tarih'
import { KATEGORI_ADI, KATEGORILER, type Kategori } from '../tipler'
import { veri } from '../veri'

export default function Butce() {
  const { veri: o, hata, yenile } = useVeri(() => veri.ozet(), 'butce')
  if (hata) return <Hata mesaj={hata} yenile={yenile} />
  if (!o) return <Yukleniyor />
  return (
    <div className="dar">
      <div><h1>Bütçe</h1><p className="soluk">Kategorilere aylık sınır koy. {ayYaz(buAy())} harcaman yanında yazar.</p></div>
      <ul className="kutu butce-liste">{KATEGORILER.map((k) => {
        const b = o.kategoriler.find((x) => x.kategori === k)
        return <SinirSatiri key={`${k}-${b?.sinir ?? ''}`} kategori={k} toplam={b?.toplam ?? 0} sinir={b?.sinir ?? null} bitti={yenile} />
      })}</ul>
    </div>
  )
}

function SinirSatiri({ kategori, toplam, sinir, bitti }: { kategori: Kategori; toplam: number; sinir: number | null; bitti: () => void }) {
  const ilk = sinir === null ? '' : paraKutuya(sinir)
  const [metin, setMetin] = useState(ilk)
  const [hata, setHata] = useState('')
  const [bekle, setBekle] = useState(false)
  const yaz = async (yeni: number | null) => {
    setBekle(true); setHata('')
    try { await veri.butceYaz(kategori, yeni); bitti() } catch (h) { setHata((h as Error).message) }
    setBekle(false)
  }
  const gonder = (e: FormEvent) => {
    e.preventDefault()
    if (!metin.trim()) return yaz(null)
    const s = paraOku(metin)
    if (s === null || s < 1 || s >= 1e7) return setHata('Sınırı 5.000 gibi yaz.')
    if (s === sinir) return setMetin(ilk)
    return yaz(s)
  }
  return (
    <li>
      <div className="butce-ad"><b>{KATEGORI_ADI[kategori]}</b><span>Bu ay {paraKisa(toplam)}</span></div>
      <form onSubmit={gonder}>
        <input className="para" inputMode="decimal" placeholder="Sınır yok" aria-label={`${KATEGORI_ADI[kategori]} aylık sınırı (TL)`} value={metin} onChange={(e) => setMetin(e.target.value)} />
        {metin !== ilk ? <button className="btn kucuk" disabled={bekle}>Kaydet</button> : sinir !== null && <button type="button" className="btn ikincil kucuk" disabled={bekle} onClick={() => yaz(null)}>Kaldır</button>}
      </form>
      {hata && <small className="alan-hata" role="alert">{hata}</small>}
      {sinir !== null && <SinirCubugu toplam={toplam} sinir={sinir} />}
    </li>
  )
}
