import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { FisFormu } from '../FisFormu'
import { FisKagidi, Hata, useVeri, Yukleniyor } from '../parcalar'
import { Simge } from '../Simge'
import { veri } from '../veri'

function useFis() {
  const { id = '' } = useParams()
  const no = /^\d{1,9}$/.test(id) ? Number(id) : 0
  return { no, ...useVeri(() => veri.detay(no), id) }
}

export default function Detay() {
  const { no, veri: f, hata, yenile } = useFis()
  const git = useNavigate()
  const [sor, setSor] = useState(false)
  const [silHatasi, setSilHatasi] = useState('')
  if (hata) return <Hata mesaj={hata} yenile={yenile} />
  if (!f) return <Yukleniyor />
  const sil = async () => {
    try { await veri.sil(no); git('/fisler', { replace: true }) } catch (h) { setSilHatasi((h as Error).message); setSor(false) }
  }
  return (
    <div className="detay">
      <Link className="geri" to="/fisler"><Simge ad="sol" /> Fişlerim</Link>
      <h1 className="gizli">{f.magaza} fişi</h1>
      <FisKagidi fis={f} />
      {silHatasi && <p className="hata" role="alert">{silHatasi}</p>}
      {sor ? (
        <div className="kutu sor" role="alertdialog" aria-label="Fişi sil"><p>Bu fiş silinsin mi? Geri getirilemez.</p><div className="form-alt"><button className="btn tehlike" autoFocus onClick={sil}>Fişi sil</button><button className="btn ikincil" onClick={() => setSor(false)}>Kalsın</button></div></div>
      ) : (
        <div className="form-alt"><Link className="btn" to={`/fisler/${no}/duzenle`}><Simge ad="kalem" /> Düzenle</Link><button className="btn ikincil" onClick={() => setSor(true)}><Simge ad="sil" /> Sil</button></div>
      )}
    </div>
  )
}

export function Duzenle() {
  const { no, veri: f, hata, yenile } = useFis()
  const git = useNavigate()
  if (hata) return <Hata mesaj={hata} yenile={yenile} />
  if (!f) return <Yukleniyor />
  return (
    <div className="dar"><h1>Fişi düzenle</h1>
      <FisFormu ilk={f} dugme="Değişiklikleri kaydet" vazgec={`/fisler/${no}`} kaydet={async (g) => { await veri.degistir(no, g); git(`/fisler/${no}`, { replace: true }) }} />
    </div>
  )
}
