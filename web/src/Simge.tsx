const YOL = {
  ozet: 'M5 3h14v18l-2.3-2-2.4 2-2.3-2-2.3 2-2.4-2L5 21zM9 8h6M9 12h6',
  liste: 'M4 6h16M4 12h16M4 18h16',
  butce: 'M4 18a8.5 8.5 0 1 1 16 0M12 15l4-5M12 16.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3',
  arti: 'M12 5v14M5 12h14',
  kamera: 'M4 8h4l1.6-3h4.8L16 8h4v11H4zM12 16.5a3.3 3.3 0 1 0 0-6.6 3.3 3.3 0 0 0 0 6.6',
  kalem: 'M4 20l1-4L16.5 4.5l3 3L8 19zM14 7l3 3',
  sil: 'M5 7h14M9.5 7V4h5v3M7 7l1 13h8l1-13',
  kapat: 'M6 6l12 12M18 6 6 18',
  sol: 'M14.5 5.5 8 12l6.5 6.5',
  sag: 'M9.5 5.5 16 12l-6.5 6.5',
  tamam: 'M4.5 12.5 9.5 17.5 19.5 6.5',
  dikkat: 'M12 4 2.8 20h18.4zM12 10v4.5M12 17v.4',
  gunes: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8M12 2.5V5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3 7 7M17 17l1.7 1.7M5.3 18.7 7 17M17 7l1.7-1.7',
  ay: 'M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5',
}
export const Simge = ({ ad }: { ad: keyof typeof YOL }) => <svg className="simge" viewBox="0 0 24 24" aria-hidden><path d={YOL[ad]} /></svg>
