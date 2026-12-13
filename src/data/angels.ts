/**
 * Les 72 anges de la tradition kabbalistique (Shem HaMephorash), dans l'ordre.
 * Tradition populaire des heures miroirs : chaque ange « veille » 20 minutes,
 * en commençant par Vehuiah à 00h00 (72 × 20 min = 24 h).
 */
export const ANGELS_72 = [
  'Vehuiah', 'Jeliel', 'Sitael', 'Elemiah', 'Mahasiah', 'Lelahel', 'Achaiah', 'Cahetel', 'Haziel',
  'Aladiah', 'Lauviah', 'Hahaiah', 'Iezalel', 'Mebahel', 'Hariel', 'Hekamiah', 'Lauviah', 'Caliel',
  'Leuviah', 'Pahaliah', 'Nelchael', 'Ieiaiel', 'Melahel', 'Haheuiah', 'Nith-Haiah', 'Haaiah',
  'Ierathel', 'Seheiah', 'Reiyel', 'Omael', 'Lecabel', 'Vasariah', 'Iehuiah', 'Lehahiah',
  'Chavakiah', 'Menadel', 'Aniel', 'Haamiah', 'Rehael', 'Ieiazel', 'Hahahel', 'Mikael', 'Veuliah',
  'Ielahiah', 'Sealiah', 'Ariel', 'Asaliah', 'Mihael', 'Vehuel', 'Daniel', 'Hahasiah', 'Imamiah',
  'Nanael', 'Nithael', 'Mebahiah', 'Poyel', 'Nemamiah', 'Ieialel', 'Harahel', 'Mitzrael', 'Umabel',
  'Iah-Hel', 'Anauel', 'Mehiel', 'Damabiah', 'Manakel', 'Eyael', 'Habuhiah', 'Rochel', 'Jabamiah',
  'Haiaiel', 'Mumiah',
] as const;

/** Rang (1 à 72) de l'ange qui veille à l'instant donné (heures/minutes locales). */
export function angelRankAt(hour: number, minute: number): number {
  return Math.floor((hour * 60 + minute) / 20) + 1;
}

/** Plage de veille d'un ange, ex. rang 37 → « 12h00 – 12h20 ». */
export function angelWindow(rank: number): { from: string; to: string } {
  const start = (rank - 1) * 20;
  const end = start + 20;
  const fmt = (m: number) => {
    const mm = m % (24 * 60);
    return `${String(Math.floor(mm / 60)).padStart(2, '0')}h${String(mm % 60).padStart(2, '0')}`;
  };
  return { from: fmt(start), to: fmt(end) };
}
