import { describe, expect, it } from 'vitest'
import { EMPTY_LOGOS, buildLogoLookup } from './logos.ts'
import type { LogoFile } from './types.ts'

const file: LogoFile = {
  source: 'x',
  fetchedAt: '2026-12-22',
  nations: { Finland: 'fi.png' },
  clubs: [
    { name: 'Arsenal', league: 'Women', url: 'arsenal-w.png' },
    { name: 'Arsenal', league: 'Premier League', url: 'arsenal-m.png' },
    { name: 'Liverpool', league: 'Premier League', url: 'liv.png' },
  ],
}

describe('buildLogoLookup', () => {
  const l = buildLogoLookup(file)
  it('bevorzugt Verein+Liga vor gleichnamigem Verein', () => {
    expect(l.club('Arsenal', 'Premier League')).toBe('arsenal-m.png')
  })
  it('fällt auf den Vereinsnamen zurück', () => {
    expect(l.club('Liverpool', 'Andere Liga')).toBe('liv.png')
    expect(l.club('Arsenal', 'Unbekannt')).toBe('arsenal-w.png')
  })
  it('liefert null für Unbekanntes', () => {
    expect(l.club('Nirgendwo', 'X')).toBeNull()
    expect(l.nation('Atlantis')).toBeNull()
    expect(l.nation('Finland')).toBe('fi.png')
  })
  it('EMPTY_LOGOS liefert null', () => {
    expect(EMPTY_LOGOS.club('Arsenal', 'Premier League')).toBeNull()
    expect(EMPTY_LOGOS.nation('Finland')).toBeNull()
  })
})
