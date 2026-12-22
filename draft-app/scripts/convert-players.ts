import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { parseArgs } from 'node:util'
import Papa from 'papaparse'
import type { Dataset, DatasetIndexEntry, Player } from '../src/data/types.ts'
import { EA_IMAGE_TEMPLATE, mapEaRow } from '../src/data/mappings/ea.ts'
import { mapFc26Row } from '../src/data/mappings/fc26.ts'

const mappings: Record<string, (row: Record<string, string>) => Player | null> = {
  ea: mapEaRow,
  fc26: mapFc26Row,
}

const { values } = parseArgs({
  options: {
    edition: { type: 'string' },
    label: { type: 'string' },
    input: { type: 'string' },
    mapping: { type: 'string' },
    source: { type: 'string', default: '' },
    snapshot: { type: 'string', default: '' },
    'image-template': { type: 'string' },
  },
})

const { edition, label, input, mapping } = values
if (!edition || !label || !input || !mapping || !(mapping in mappings)) {
  console.error('usage: --edition <id> --label <text> --input <csv> --mapping <ea|fc26> [--source] [--snapshot] [--image-template <url|none>]')
  process.exit(1)
}
const mapRow = mappings[mapping]

const text = readFileSync(resolve(input), 'utf8').replace(/^\uFEFF/, '')
const parsed = Papa.parse<Record<string, string>>(text, { header: true, skipEmptyLines: true, delimiter: '' })
console.log('columns:', (parsed.meta.fields ?? []).join(', '))

const seen = new Set<string>()
const players: Player[] = []
for (const row of parsed.data) {
  const p = mapRow(row)
  if (!p || seen.has(p.id)) continue
  seen.add(p.id)
  players.push(p)
}
players.sort((a, b) => b.overall - a.overall)

const imageArg = values['image-template']
const imageTemplate = imageArg === 'none' ? null : (imageArg ?? EA_IMAGE_TEMPLATE)

const ds: Dataset = {
  edition, label, source: values.source ?? '', snapshot: values.snapshot ?? '', imageTemplate, players,
}
const outDir = resolve('public/data')
mkdirSync(outDir, { recursive: true })
writeFileSync(resolve(outDir, `${edition}.json`), JSON.stringify(ds))

const indexPath = resolve(outDir, 'index.json')
const index: DatasetIndexEntry[] = existsSync(indexPath) ? JSON.parse(readFileSync(indexPath, 'utf8')) : []
const entry: DatasetIndexEntry = {
  edition, label, file: `${edition}.json`, playerCount: players.length, snapshot: ds.snapshot,
}
const at = index.findIndex((e) => e.edition === edition)
if (at >= 0) index[at] = entry
else index.push(entry)
index.sort((a, b) => b.edition.localeCompare(a.edition))
writeFileSync(indexPath, JSON.stringify(index, null, 2) + '\n')

const perPos: Record<string, number> = {}
for (const p of players) perPos[p.positions[0]] = (perPos[p.positions[0]] ?? 0) + 1
console.log(`total: ${players.length}`)
console.log(`gender M, overall >= 80: ${players.filter((p) => p.gender === 'M' && p.overall >= 80).length}`)
console.log('per main position:', JSON.stringify(perPos))
