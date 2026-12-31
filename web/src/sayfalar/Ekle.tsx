import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { FisFormu, type Taslak } from '../FisFormu'
import { anahtarOku, anahtarYaz, fisOku, modeller } from '../oku/gemini'
import { base64, resmiHazirla } from '../oku/resim'
import { FisKagidi } from '../parcalar'
import { Simge } from '../Simge'
import { bugun } from '../tarih'
import type { FisGirdisi } from '../tipler'
import { veri } from '../veri'

const BOS: Taslak = { magaza: null, tarih: null, toplam: null, kategori: null, kalemler: [] }
const ornekFis = (): FisGirdisi => ({
  magaza: 'Yeşil Tezgâh Manav', tarih: bugun(), toplam: 287.5, kategori: 'Market',
  kalemler: [{ ad: 'Domates 1 kg', tutar: 64.5 }, { ad: 'Muz 1 kg', tutar: 98 }, { ad: 'Yumurta 15’li', tutar: 125 }, { ad: 'Maden suyu 6’lı', tutar: 25 }, { ad: 'Sadakat indirimi', tutar: -25 }],
})
type Adim = { ad: 'sec' } | { ad: 'okuyor'; resim?: string; ornek?: FisGirdisi } | { ad: 'form'; taslak: Taslak; resim?: string; ornek?: FisGirdisi; okundu?: boolean }

export default function Ekle() {
  const git = useNavigate()
  const [adim, setAdim] = useState<Adim>({ ad: 'sec' })
  const [hata, setHata] = useState('')
  const [anahtar, setAnahtar] = useState(anahtarOku)
  const [anahtarAc, setAnahtarAc] = useState(false)
  const [uzerinde, setUzerinde] = useState(false)
  const iptal = useRef<AbortController | null>(null)
  const resim = 'resim' in adim ? adim.resim : undefined
  useEffect(() => () => { if (resim) URL.revokeObjectURL(resim) }, [resim])
  useEffect(() => () => iptal.current?.abort(), [])

  const basaDon = () => { iptal.current?.abort(); setAdim({ ad: 'sec' }) }
  const oku = async (dosya?: File) => {
    if (!dosya) return
    setHata('')
    if (!anahtar) { setAnahtarAc(true); return }
    iptal.current?.abort()
    const k = (iptal.current = new AbortController())
    try {
      const jpeg = await resmiHazirla(dosya)
      if (k.signal.aborted) return
      const adres = URL.createObjectURL(jpeg)
      setAdim({ ad: 'okuyor', resim: adres })
      const taslak = await fisOku(await base64(jpeg), anahtar, k.signal)
      if (!k.signal.aborted) setAdim({ ad: 'form', taslak, resim: adres, okundu: true })
    } catch (h) {
      if (k.signal.aborted) return
      setHata((h as Error).message); setAdim({ ad: 'sec' })
    }
  }
  const ornekOku = () => {
    setHata('')
    const ornek = ornekFis()
    iptal.current?.abort()
    const k = (iptal.current = new AbortController())
    setAdim({ ad: 'okuyor', ornek })
    setTimeout(() => { if (!k.signal.aborted) setAdim({ ad: 'form', taslak: ornek, ornek, okundu: true }) }, 1600)
  }

  if (adim.ad === 'sec') return (
    <div className="dar">
      <h1>Fiş ekle</h1>
      {hata && <div className="hata" role="alert"><p>{hata}</p></div>}
      <label className={`birak ${uzerinde ? 'uzerinde' : ''}`} onDragOver={(e) => { e.preventDefault(); setUzerinde(true) }} onDragLeave={() => setUzerinde(false)}
        onDrop={(e) => { e.preventDefault(); setUzerinde(false); oku(e.dataTransfer.files[0]) }} onClick={(e) => { if (!anahtar) { e.preventDefault(); setAnahtarAc(true) } }}>
        <input type="file" accept="image/*" onChange={(e) => { oku(e.target.files?.[0]); e.target.value = '' }} />
        <Simge ad="kamera" /><strong>Fişin fotoğrafını çek veya seç</strong><span>Yapay zekâ mağazayı, tarihi, ürünleri ve toplamı okur. Kaydetmeden önce sen kontrol edersin.</span>
      </label>
      {anahtar && !anahtarAc ? <p className="soluk">Fotoğraf okunması için Google Gemini’ye gönderilir, MysteryK Fiş’te saklanmaz. <button className="baglanti" onClick={() => setAnahtarAc(true)}>Anahtarı değiştir</button></p>
        : anahtarAc && <AnahtarFormu simdiki={anahtar} bitti={(a) => { setAnahtar(a); setAnahtarAc(false) }} />}
      <div className="secenekler">
        <button className="btn ikincil" onClick={() => { setHata(''); setAdim({ ad: 'form', taslak: BOS }) }}><Simge ad="kalem" /> Elle yaz</button>
        <button className="btn ikincil" onClick={ornekOku}><Simge ad="ozet" /> Örnek fişle dene</button>
      </div>
    </div>
  )

  const gorsel = adim.ornek ? <FisKagidi fis={adim.ornek} /> : adim.resim ? <img src={adim.resim} alt="Çektiğin fiş" /> : null
  if (adim.ad === 'okuyor') return (
    <div className="dar okuyor"><h1 role="status">Fiş okunuyor…</h1><div className="tarama">{gorsel}</div><button className="btn ikincil" onClick={basaDon}>Vazgeç</button></div>
  )
  return (
    <>
      <div className="baslik"><div><h1>{adim.okundu ? 'Kontrol et' : 'Fişi yaz'}</h1>
        {adim.ornek ? <p className="soluk">Bu bir örnek: cevabı hazır, yapay zekâ çalışmadı.</p> : adim.okundu && <p className="soluk">Yapay zekâ yanlış okuyabilir. Tarihi ve toplamı fişle karşılaştır.</p>}</div>
        <button className="btn ikincil" onClick={basaDon}><Simge ad="sol" /> Baştan başla</button></div>
      <div className={gorsel ? 'yanyana' : 'dar'}>
        {gorsel && <div className="gorsel">{gorsel}</div>}
        <FisFormu ilk={adim.taslak} okundu={adim.okundu} dugme="Fişi kaydet" vazgec="/fisler" kaydet={async (f, yineDe) => { const y = await veri.ekle(f, yineDe); git(`/fisler/${y.id}`, { replace: true }) }} />
      </div>
    </>
  )
}

function AnahtarFormu({ simdiki, bitti }: { simdiki: string; bitti: (a: string) => void }) {
  const [a, setA] = useState('')
  const [hata, setHata] = useState('')
  const [bekle, setBekle] = useState(false)
  const gonder = async (e: FormEvent) => {
    e.preventDefault()
    const temiz = a.trim()
    if (!temiz) { setHata('Anahtarı yapıştır.'); return }
    setBekle(true); setHata('')
    try { await modeller(temiz); anahtarYaz(temiz); bitti(temiz) } catch (h) { setHata((h as Error).message); setBekle(false) }
  }
  return (
    <form className="kutu anahtar" onSubmit={gonder}>
      <h2>Fotoğraf okutmak için anahtar gerekiyor</h2>
      <p>Fişi Google’ın yapay zekâsı Gemini okuyor. <a href="https://aistudio.google.com/api-keys" target="_blank" rel="noreferrer">Google AI Studio</a>’dan kendi anahtarını al ve buraya yapıştır. Anahtarsız devam etmek istersen fişi elle yazabilirsin.</p>
      <p className="alan-uyari"><Simge ad="dikkat" /> Fotoğraf Google’a gönderilir. Üstünde kart numarası, ad veya sağlık bilgisi olan fişi okutma.</p>
      <label>Gemini anahtarı<input type="password" autoComplete="off" autoFocus value={a} onChange={(e) => setA(e.target.value)} />{hata && <small className="alan-hata" role="alert">{hata}</small>}</label>
      <p className="soluk">Anahtar yalnızca bu tarayıcıda saklanır ve yalnızca Google’a gönderilir. Başkasının da kullandığı bir bilgisayarda girme.</p>
      <div className="form-alt"><button className="btn" disabled={bekle}>{bekle ? 'Deneniyor…' : 'Anahtarı kaydet'}</button>
        {simdiki ? <button type="button" className="btn ikincil" onClick={() => { anahtarYaz(''); bitti('') }}>Kayıtlı anahtarı sil</button> : null}
        <button type="button" className="btn ikincil" onClick={() => bitti(simdiki)}>Vazgeç</button></div>
    </form>
  )
}
