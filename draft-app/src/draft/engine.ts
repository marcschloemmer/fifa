import type { Player } from '../data/types.ts'
import { BENCH_GROUPS, candidateTiers } from './eligibility.ts'
import type { BenchGroup, DraftTarget } from './eligibility.ts'
import { FORMATIONS, getFormation } from './formations.ts'
import { sample, shuffle } from './rng.ts'

export interface DraftConfig {
  edition: string        // z. B. "fc27"
  minOverall: number     // Standard 80, erlaubt 70–90
  includeWomen: boolean  // Standard false
  benchSize: number      // Standard 7, erlaubt 0–12
  seed: number           // uint32
  jokers?: number        // Joker pro Teilnehmer, 0–3 (fehlt in alten Sessions = 0)
}
export interface Participant {
  id: string
  name: string
  formationId: string | null
  lineup: Record<string, string>   // slotId -> playerId
  bench: string[]                  // playerIds in Wahlreihenfolge
  jokersUsed?: number
}
export type Phase = 'formation' | 'target' | 'player' | 'finished'
export interface DraftState {
  version: 1
  config: DraftConfig
  participants: Participant[]
  phase: Phase
  round: number
  turn: number
  formationOffers: string[]
  target: DraftTarget | null
  offers: string[]
  drafted: string[]
  rng: number
}
export const STARTING_ROUNDS = 11
export const OFFER_SIZE = 5
const MAX_UNDO = 30

export function totalRounds(state: DraftState): number {
  return STARTING_ROUNDS + state.config.benchSize
}

export function createDraft(config: DraftConfig, names: string[]): DraftState {
  if (names.length < 2 || names.length > 10) throw new Error('Es müssen 2 bis 10 Teilnehmer teilnehmen.')
  const participants: Participant[] = names.map((n, i) => ({
    id: `p${i + 1}`,
    name: n.trim() || `Spieler ${i + 1}`,
    formationId: null,
    lineup: {},
    bench: [],
    jokersUsed: 0,
  }))
  const [shuffled, s1] = shuffle(participants, config.seed >>> 0)
  const [offers, s2] = sample(FORMATIONS.map((f) => f.id), OFFER_SIZE, s1)
  return {
    version: 1, config: { ...config }, participants: shuffled, phase: 'formation', round: 0, turn: 0,
    formationOffers: offers, target: null, offers: [], drafted: [], rng: s2,
  }
}

export function currentParticipantIndex(state: DraftState): number {
  const n = state.participants.length
  if (state.phase === 'formation') return state.turn
  return state.round % 2 === 1 ? state.turn : n - 1 - state.turn
}

export function currentParticipant(state: DraftState): Participant {
  return state.participants[currentParticipantIndex(state)]!
}

export function chooseFormation(state: DraftState, formationId: string): DraftState {
  if (state.phase !== 'formation') throw new Error('Gerade wird keine Formation gewählt.')
  if (!state.formationOffers.includes(formationId)) throw new Error('Diese Formation steht nicht zur Auswahl.')
  const idx = currentParticipantIndex(state)
  const participants = state.participants.map((p, i) => (i === idx ? { ...p, formationId } : p))
  const turn = state.turn + 1
  if (turn >= participants.length) {
    return { ...state, participants, phase: 'target', round: 1, turn: 0, formationOffers: [] }
  }
  const [offers, rng] = sample(FORMATIONS.map((f) => f.id), OFFER_SIZE, state.rng)
  return { ...state, participants, turn, formationOffers: offers, rng }
}

export function availableTargets(state: DraftState): DraftTarget[] {
  if (state.round > STARTING_ROUNDS) {
    return (Object.keys(BENCH_GROUPS) as BenchGroup[]).map((group) => ({ kind: 'bench', group }))
  }
  const p = currentParticipant(state)
  if (!p.formationId) return []
  return getFormation(p.formationId).slots
    .filter((s) => !(s.id in p.lineup))
    .map((s) => ({ kind: 'slot', slotId: s.id, position: s.position }))
}

export function poolFor(state: DraftState, allPlayers: readonly Player[]): Player[] {
  const drafted = new Set(state.drafted)
  return allPlayers.filter(
    (p) => p.overall >= state.config.minOverall && !drafted.has(p.id) && (state.config.includeWomen || p.gender === 'M'),
  )
}

export function chooseTarget(state: DraftState, target: DraftTarget, allPlayers: readonly Player[]): DraftState {
  if (state.phase !== 'target') throw new Error('Gerade wird keine Position gewählt.')
  const match = availableTargets(state).find((t) =>
    t.kind === 'slot' ? target.kind === 'slot' && target.slotId === t.slotId : target.kind === 'bench' && target.group === t.group,
  )
  if (!match) throw new Error('Diese Position ist nicht verfügbar.')

  const [offers, rng] = drawOffers(state, match, allPlayers, new Set())
  return { ...state, phase: 'player', target: match, offers, rng }
}

export function jokersLeft(state: DraftState, p: Participant): number {
  return Math.max(0, (state.config.jokers ?? 0) - (p.jokersUsed ?? 0))
}

export function rerollOffers(state: DraftState, allPlayers: readonly Player[]): DraftState {
  if (state.phase !== 'player' || !state.target) throw new Error('Gerade wird kein Spieler gewählt.')
  if (jokersLeft(state, currentParticipant(state)) <= 0) throw new Error('Kein Joker mehr übrig.')
  const [offers, rng] = drawOffers(state, state.target, allPlayers, new Set(state.offers))
  const idx = currentParticipantIndex(state)
  const participants = state.participants.map((p, i) => (i === idx ? { ...p, jokersUsed: (p.jokersUsed ?? 0) + 1 } : p))
  return { ...state, participants, offers, rng }
}

function drawOffers(state: DraftState, match: DraftTarget, allPlayers: readonly Player[], exclude: ReadonlySet<string>): [string[], number] {
  let rng = state.rng
  const chosen: Player[] = []
  const take = (list: Player[]) => {
    const [picked, next] = sample(list, OFFER_SIZE - chosen.length, rng)
    rng = next
    chosen.push(...picked)
  }
  const [tier1, tier2 = []] = candidateTiers(match, poolFor(state, allPlayers).filter((p) => !exclude.has(p.id)))
  take(tier1!)
  if (chosen.length < OFFER_SIZE) take(tier2)

  if (chosen.length < OFFER_SIZE) {
    // Fallback: beste passende Spieler unterhalb von minOverall
    const drafted = new Set(state.drafted)
    const taken = new Set(chosen.map((p) => p.id))
    const below = allPlayers.filter(
      (p) => p.overall < state.config.minOverall && !drafted.has(p.id) && !taken.has(p.id) && !exclude.has(p.id) && (state.config.includeWomen || p.gender === 'M'),
    )
    const best = (a: Player, b: Player) => b.overall - a.overall || a.id.localeCompare(b.id)
    for (const tier of candidateTiers(match, below)) {
      chosen.push(...[...tier].sort(best).slice(0, OFFER_SIZE - chosen.length))
      if (chosen.length >= OFFER_SIZE) break
    }
  }
  if (chosen.length === 0) throw new Error('Keine passenden Spieler mehr verfügbar')
  const offers = chosen.sort((a, b) => b.overall - a.overall || a.id.localeCompare(b.id)).map((p) => p.id)
  return [offers, rng]
}

export function choosePlayer(state: DraftState, playerId: string): DraftState {
  if (state.phase !== 'player' || !state.target) throw new Error('Gerade wird kein Spieler gewählt.')
  if (!state.offers.includes(playerId)) throw new Error('Dieser Spieler steht nicht zur Auswahl.')
  const idx = currentParticipantIndex(state)
  const target = state.target
  const participants = state.participants.map((p, i) => {
    if (i !== idx) return p
    return target.kind === 'slot'
      ? { ...p, lineup: { ...p.lineup, [target.slotId]: playerId } }
      : { ...p, bench: [...p.bench, playerId] }
  })
  let turn = state.turn + 1
  let round = state.round
  if (turn >= participants.length) { round += 1; turn = 0 }
  const phase: Phase = round > totalRounds(state) ? 'finished' : 'target'
  return { ...state, participants, drafted: [...state.drafted, playerId], turn, round, phase, offers: [], target: null }
}

export function startingXiAverage(p: Participant, byId: Map<string, Player>): number {
  const overalls = Object.values(p.lineup).map((id) => byId.get(id)?.overall).filter((o): o is number => o !== undefined)
  if (overalls.length === 0) return 0
  return Math.round((overalls.reduce((a, b) => a + b, 0) / overalls.length) * 10) / 10
}

export interface DraftSession { current: DraftState; past: DraftState[] }

export function apply(session: DraftSession, next: DraftState): DraftSession {
  return { current: next, past: [...session.past, session.current].slice(-MAX_UNDO) }
}

export function undo(session: DraftSession): DraftSession {
  if (session.past.length === 0) return session
  return { current: session.past[session.past.length - 1]!, past: session.past.slice(0, -1) }
}
