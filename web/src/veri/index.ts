import type { VeriKaynagi } from '../tipler'
import { api } from './api'

export const DEMO = import.meta.env.VITE_DEMO === '1'
// Örnek kayıtlar yalnızca deneme sürümünde indirilir.
const demoModulu = DEMO ? import('./demo') : null

export const veri: VeriKaynagi = demoModulu
  ? {
      ozet: async (ay) => (await demoModulu).demo.ozet(ay),
      listele: async (f) => (await demoModulu).demo.listele(f),
      detay: async (id) => (await demoModulu).demo.detay(id),
      ekle: async (f, y) => (await demoModulu).demo.ekle(f, y),
      degistir: async (id, f) => (await demoModulu).demo.degistir(id, f),
      sil: async (id) => (await demoModulu).demo.sil(id),
      butceler: async () => (await demoModulu).demo.butceler(),
      butceYaz: async (k, s) => (await demoModulu).demo.butceYaz(k, s),
    }
  : api
export const demoSifirla = async () => (await demoModulu)?.demoSifirla()
