import { useEffect, useState } from 'react'
import { HashRouter, Link, Navigate, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import Butce from './sayfalar/Butce'
import Detay, { Duzenle } from './sayfalar/Detay'
import Ekle from './sayfalar/Ekle'
import Fisler from './sayfalar/Fisler'
import Ozet from './sayfalar/Ozet'
import { Simge } from './Simge'
import { DEMO, demoSifirla } from './veri'

function useTema() {
  const [tema, setTema] = useState(() => {
    try { const t = localStorage.getItem('mysteryfis-tema'); if (t === 'light' || t === 'dark') return t } catch { /* depolama kapalı */ }
    return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  })
  useEffect(() => {
    document.documentElement.dataset.theme = tema
    try { localStorage.setItem('mysteryfis-tema', tema) } catch { /* depolama kapalı */ }
  }, [tema])
  return [tema, () => setTema(tema === 'dark' ? 'light' : 'dark')] as const
}

function Kabuk() {
  const [tema, temaDegistir] = useTema()
  const { pathname } = useLocation()
  useEffect(() => { scrollTo(0, 0) }, [pathname])
  return (
    <>
      <header className="kasa">
        <Link to="/" className="marka">Mystery<b>Fiş</b></Link>
        <nav aria-label="Ana menü">
          <NavLink to="/" end><Simge ad="ozet" />Özet</NavLink><NavLink to="/fisler"><Simge ad="liste" />Fişlerim</NavLink><NavLink to="/butce"><Simge ad="butce" />Bütçe</NavLink>
          <NavLink to="/ekle" className="ekle"><Simge ad="arti" />Fiş ekle</NavLink>
        </nav>
        <button className="tema" onClick={temaDegistir} aria-label={tema === 'dark' ? 'Açık temaya geç' : 'Koyu temaya geç'}><Simge ad={tema === 'dark' ? 'gunes' : 'ay'} /></button>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<Ozet />} /><Route path="/fisler" element={<Fisler />} /><Route path="/fisler/:id" element={<Detay />} /><Route path="/fisler/:id/duzenle" element={<Duzenle />} />
          <Route path="/ekle" element={<Ekle />} /><Route path="/butce" element={<Butce />} /><Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        {DEMO && <p className="demo">Deneme sürümü: hazır fişler uydurmadır, eklediklerin yalnızca bu tarayıcıda kalır. <button className="baglanti" onClick={async () => { await demoSifirla(); location.hash = '#/'; location.reload() }}>Baştan başlat</button></p>}
      </main>
    </>
  )
}

export default function App() { return <HashRouter><Kabuk /></HashRouter> }
