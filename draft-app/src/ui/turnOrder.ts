import type { DraftState, Participant } from '../draft/engine.ts'

export interface TurnEntry { index: number; participant: Participant; status: 'done' | 'active' | 'waiting' }

/** Reihenfolge der Teilnehmer in der aktuellen Phase/Runde samt Status. */
export function turnOrder(state: DraftState): { forward: boolean; entries: TurnEntry[] } {
  const forward = state.phase === 'formation' || state.round % 2 === 1
  const order = state.participants.map((_, i) => i)
  if (!forward) order.reverse()
  const finished = state.phase === 'finished'
  const entries = order.map((index, k): TurnEntry => ({
    index,
    participant: state.participants[index]!,
    status: finished || k < state.turn ? 'done' : k === state.turn ? 'active' : 'waiting',
  }))
  return { forward, entries }
}
