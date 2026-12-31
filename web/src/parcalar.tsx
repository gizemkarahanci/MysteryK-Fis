import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { Simge } from './Simge'
import { paraKisa, paraYaz } from './para'
import { gunYaz } from './tarih'
import { KATEGORI_ADI, type FisGirdisi } from './tipler'

/** Veriyi yükler; bağımlılık değişince yeniler ve geç gelen eski yanıtı yok sayar. */
export function useVeri<T>(yukle: () => Promise<T>, bagimlilik: string) {
  const [d, setD] = useState<{ veri?: T; hata?: string }>({})
  const [tur, setTur] = useState(0)
  useEffect(() => {
    let gecerli = true
    yukle().then((veri) => gecerli && setD({ veri }), (e: Error) => gecerli && setD({ hata: e.message }))
    return () => { gecerli = false }
    // yukle her çizimde yeni bir işlevdir; ne zaman yenileneceğini bagimlilik belirler.
  }, [bagimlilik, tur])
  return { ...d, yenile: useCallback(() => setTur((t) => t + 1), []) }
}

export const Hata = ({ mesaj, yenile }: { mesaj: string; yenile?: () => void }) => (
  <div className="kutu bos" role="alert"><p>{mesaj}</p>{yenile && <button className="btn ikincil" onClick={yenile}>Tekrar dene</button>}</div>
)
export const Yukleniyor = () => <p className="bos soluk" role="status">Yükleniyor…</p>

/** Yazar kasadan çıkmış kâğıt: alt kenarı yırtık. */
export const Kagit = ({ children, className = '' }: { children: ReactNode; className?: string }) => (
  <div className={`kagit ${className}`}><div className="kagit-ic">{children}</div></div>
)

/** Adı ile tutarı arasında noktalar olan fiş satırı. */
export const Satir = ({ ad, tutar, className = '' }: { ad: ReactNode; tutar: ReactNode; className?: string }) => (
  <div className={`fs ${className}`}><span className="fs-ad">{ad}</span><i aria-hidden /><span className="fs-tutar">{tutar}</span></div>
)

export const FisKagidi = ({ fis }: { fis: FisGirdisi }) => (
  <Kagit className="fis">
    <h2 className="fis-ad">{fis.magaza}</h2>
    <p className="fis-orta">{gunYaz(fis.tarih, true)}<br />{KATEGORI_ADI[fis.kategori]}</p>
    <hr />
    {fis.kalemler.length ? fis.kalemler.map((k, i) => <Satir key={i} ad={k.ad} tutar={paraYaz(k.tutar)} />) : <p className="fis-orta soluk">Ürünler yazılmamış</p>}
    <hr />
    <Satir className="toplam" ad="TOPLAM" tutar={paraYaz(fis.toplam)} />
  </Kagit>
)

export type SinirDurumu = 'iyi' | 'yakin' | 'asti'
export const sinirDurumu = (toplam: number, sinir: number): SinirDurumu => (toplam > sinir ? 'asti' : toplam >= sinir * 0.8 ? 'yakin' : 'iyi')

export function SinirCubugu({ toplam, sinir }: { toplam: number; sinir: number }) {
  const d = sinirDurumu(toplam, sinir)
  return (
    <div className={`sinir ${d}`}>
      <div className="sinir-yol"><span style={{ width: `${Math.min(100, (toplam / sinir) * 100)}%` }} /></div>
      <p>
        {d !== 'iyi' && <Simge ad="dikkat" />}
        {d === 'asti' ? <>Sınırı <b>{paraKisa(toplam - sinir)}</b> aştın</> : d === 'yakin' ? <>Sınıra yaklaştın, <b>{paraKisa(sinir - toplam)}</b> kaldı</> : <>{paraKisa(sinir - toplam)} kaldı</>}
      </p>
    </div>
  )
}
