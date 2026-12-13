export interface Verse {
  /** Identifiant stable, ex. « JOH14.27 » ou « PHI4.6-7 ». */
  id: string;
  /** Référence lisible, ex. « Jean 14:27 ». */
  ref: string;
  /** Texte Louis Segond 1910, mot pour mot. */
  text: string;
  theme?: string;
}

export interface Theme {
  id: string;
  name: string;
}
