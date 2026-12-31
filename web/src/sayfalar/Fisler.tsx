import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Hata, Kagit, useVeri, Yukleniyor } from '../parcalar'
import { paraYaz } from '../para'
import { ayEkle, ayGecerli, ayYaz, buAy, gunYaz } from '../tarih'
import { KATEGORI_ADI, KATEGORILER } from '../tipler'
import { veri } from '../veri'

export default function Fisler() {
  // Filtreler adreste durur: geri tuşu çalışır.
  const [p, setP] = useSearchParams()
  const [ara, setAra] = useState(p.get('ara') ?? '')
  const kategori = KATEGORILER.find((k) => k === p.get('kategori')) ?? ''
  const ay = ayGecerli(p.get('ay')) ? p.get('ay')! : ''
  const { veri: s, hata, yenile } = useVeri(() => veri.listele({ ara: p.get('ara') ?? '', kategori, ay, sayfa: Math.trunc(Number(p.get('sayfa'))) || 1 }), p.toString())

  // Gecikmeli arama, beklerken değişen öbür filtreleri ezmesin diye hep güncel adresi okur.
  const guncel = useRef(p)
  guncel.current = p
  const zamanlayici = useRef<number | undefined>(undefined)
  const degistir = (ad: string, deger: string) => {
    const y = new URLSearchParams(guncel.current)
    if (deger) y.set(ad, deger); else y.delete(ad)
    if (ad !== 'sayfa') y.delete('sayfa')
    setP(y, { replace: ad === 'ara' })
  }
  const aramaIptal = () => { clearTimeout(zamanlayici.current); zamanlayici.current = undefined }
  const aramaYaz = (metin: string) => {
    setAra(metin)
    aramaIptal()
    zamanlayici.current = window.setTimeout(() => { zamanlayici.current = undefined; degistir('ara', metin) }, 300)
  }
  useEffect(() => { if (zamanlayici.current === undefined) setAra(p.get('ara') ?? '') }, [p])
  useEffect(() => aramaIptal, [])

  const aylar = Array.from({ length: 24 }, (_, i) => ayEkle(buAy(), -i))
  if (ay && !aylar.includes(ay)) aylar.push(ay)
  const sayfaSayisi = s ? Math.max(1, Math.ceil(s.toplam / s.sayfaBoyutu)) : 1
  return (
    <>
      <div className="baslik"><h1>Fişlerim</h1><p aria-live="polite">{s && <>{s.toplam} fiş, <b>{paraYaz(s.tutar)}</b></>}</p></div>
      <div className="filtreler">
        <input type="search" placeholder="Mağaza veya ürün ara" aria-label="Fiş ara" value={ara} onChange={(e) => aramaYaz(e.target.value)} />
        <select aria-label="Ay" value={ay} onChange={(e) => degistir('ay', e.target.value)}><option value="">Bütün aylar</option>{aylar.map((a) => <option key={a} value={a}>{ayYaz(a)}</option>)}</select>
        <select aria-label="Kategori" value={kategori} onChange={(e) => degistir('kategori', e.target.value)}><option value="">Bütün kategoriler</option>{KATEGORILER.map((k) => <option key={k} value={k}>{KATEGORI_ADI[k]}</option>)}</select>
        {p.size > 0 && <button className="btn ikincil" onClick={() => { aramaIptal(); setAra(''); setP({}) }}>Temizle</button>}
      </div>
      {hata ? <Hata mesaj={hata} yenile={yenile} /> : !s ? <Yukleniyor /> : s.toplam === 0 ? (
        <div className="kutu bos">{p.size > 0 ? <p>Bu aramaya uyan fiş yok.</p> : <><p>Henüz fiş eklemedin.</p><Link className="btn" to="/ekle">İlk fişini ekle</Link></>}</div>
      ) : (
        <>
          <ul className="fis-duvari">{s.kayitlar.map((f) => (
            <li key={f.id}><Link to={`/fisler/${f.id}`}><Kagit className="mini">
              <strong>{f.magaza}</strong>
              <span className="mini-alt">{gunYaz(f.tarih, f.tarih.slice(0, 4) !== buAy().slice(0, 4))}, {KATEGORI_ADI[f.kategori]}</span>
              <hr />
              <span className="mini-toplam"><small>{f.kalemSayisi ? `${f.kalemSayisi} ürün` : ' '}</small><b>{paraYaz(f.toplam)}</b></span>
            </Kagit></Link></li>
          ))}</ul>
          {sayfaSayisi > 1 && (
            <nav className="sayfalama" aria-label="Sayfalar">
              <button className="btn ikincil" disabled={s.sayfa <= 1} onClick={() => degistir('sayfa', String(s.sayfa - 1))}>Önceki</button>
              <span>{s.sayfa} / {sayfaSayisi}</span>
              <button className="btn ikincil" disabled={s.sayfa >= sayfaSayisi} onClick={() => degistir('sayfa', String(s.sayfa + 1))}>Sonraki</button>
            </nav>
          )}
        </>
      )}
    </>
  )
}
