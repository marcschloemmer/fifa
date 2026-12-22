import type { LogoFile } from './types.ts'

export interface LogoLookup {
  club: (name: string, league: string) => string | null
  nation: (name: string) => string | null
}

export const EMPTY_LOGOS: LogoLookup = { club: () => null, nation: () => null }

export function buildLogoLookup(file: LogoFile): LogoLookup {
  const byBoth = new Map<string, string>()
  const byName = new Map<string, string>()
  for (const c of file.clubs) {
    const key = `${c.name}|${c.league}`
    if (!byBoth.has(key)) byBoth.set(key, c.url)
    if (!byName.has(c.name)) byName.set(c.name, c.url)
  }
  return {
    club: (name, league) => byBoth.get(`${name}|${league}`) ?? byName.get(name) ?? null,
    nation: (name) => Object.hasOwn(file.nations, name) ? file.nations[name] : null,
  }
}
