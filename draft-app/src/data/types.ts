export const POSITIONS = ['GK', 'CB', 'LB', 'RB', 'CDM', 'CM', 'CAM', 'LM', 'RM', 'LW', 'RW', 'ST'] as const
export type Position = (typeof POSITIONS)[number]

export interface FaceStats { pac: number; sho: number; pas: number; dri: number; def: number; phy: number }
export interface GkStats { div: number; han: number; kic: number; ref: number; spd: number; pos: number }

export interface Player {
  id: string
  name: string          // Kartenname, kurz (z. B. "Mbappé")
  fullName: string      // "Kylian Mbappé"
  overall: number
  positions: Position[] // [Hauptposition, ...Alternativen], ohne Duplikate, mind. 1 Eintrag
  club: string
  league: string
  nation: string
  gender: 'M' | 'W'
  weakFoot: number | null
  skillMoves: number | null
  face: FaceStats | null // für Feldspieler
  gk: GkStats | null     // nur wenn positions[0] === 'GK'
}

export interface Dataset {
  edition: string        // "fc27"
  label: string          // "EA SPORTS FC 27"
  source: string         // Herkunfts-URL / Beschreibung
  snapshot: string       // z. B. "2026-09-12"
  imageTemplate: string | null // URL mit Platzhalter {id}
  players: Player[]
}

export interface DatasetIndexEntry {
  edition: string; label: string; file: string; playerCount: number; snapshot: string
}

export interface LogoFile {
  source: string
  fetchedAt: string // ISO-Datum (YYYY-MM-DD)
  nations: Record<string, string> // label -> imageUrl
  clubs: { name: string; league: string; url: string }[]
}
