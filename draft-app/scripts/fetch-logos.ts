import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type { LogoFile } from '../src/data/types.ts'

const SOURCE = 'https://drop-api.ea.com/rating/ea-sports-fc/filters?locale=en'

interface ApiFilters {
  nationality: { label: string; imageUrl: string }[]
  teamGroups: { label: string; teams: { label: string; imageUrl: string }[] }[]
}

const res = await fetch(SOURCE)
if (res.status !== 200) {
  console.error(`Logos konnten nicht geladen werden (${SOURCE}: HTTP ${res.status})`)
  process.exit(1)
}
const api = (await res.json()) as ApiFilters

const file: LogoFile = {
  source: SOURCE,
  fetchedAt: new Date().toISOString().slice(0, 10),
  nations: Object.fromEntries(api.nationality.map((n) => [n.label, n.imageUrl])),
  clubs: api.teamGroups.flatMap((g) => g.teams.map((t) => ({ name: t.label, league: g.label, url: t.imageUrl }))),
}

const out = resolve('public/data/logos.json')
mkdirSync(resolve('public/data'), { recursive: true })
writeFileSync(out, JSON.stringify(file, null, 2) + '\n')
console.log(`${out}: ${Object.keys(file.nations).length} Nationen, ${file.clubs.length} Vereine`)
