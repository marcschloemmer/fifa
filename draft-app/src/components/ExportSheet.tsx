import { forwardRef } from 'react'
import type { Player } from '../data/types.ts'
import { startingXiAverage } from '../draft/engine.ts'
import type { Participant } from '../draft/engine.ts'
import { getFormation } from '../draft/formations.ts'

interface Props { participants: Participant[]; byId: Map<string, Player>; editionLabel: string; dateLabel: string }

/** Kompakte Übersicht ohne Spielerfotos (EA-Bilder haben keine CORS-Header). */
export const ExportSheet = forwardRef<HTMLDivElement, Props>(function ExportSheet({ participants, byId, editionLabel, dateLabel }, ref) {
  return (
    <div ref={ref} style={{ position: 'fixed', left: -10000, top: 0, width: Math.max(2, participants.length) * 300 + 48, background: '#020617', color: '#f8fafc', padding: 24, fontFamily: 'system-ui, sans-serif' }}
      aria-hidden="true">
      <div style={{ fontSize: 26, fontWeight: 900, color: '#f5c542', marginBottom: 16, textTransform: 'uppercase' }}>
        FC Draft – {editionLabel} – {dateLabel}
      </div>
      <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start' }}>
        {participants.map((p) => {
          const f = p.formationId ? getFormation(p.formationId) : null
          const bench = p.bench.map((id) => byId.get(id)).filter((x): x is Player => !!x)
          return (
            <div key={p.id} style={{ width: 284, border: '2px solid #334155', borderRadius: 12, padding: 14, background: '#0f172a' }}>
              <div style={{ fontSize: 20, fontWeight: 900, color: '#f5c542' }}>{p.name}</div>
              <div style={{ fontSize: 13, color: '#94a3b8', marginBottom: 10 }}>{f?.name ?? '–'} · Ø {startingXiAverage(p, byId)}</div>
              {f?.slots.map((s) => {
                const pl = byId.get(p.lineup[s.id] ?? '')
                return (
                  <div key={s.id} style={{ display: 'flex', gap: 8, fontSize: 14, lineHeight: '22px' }}>
                    <span style={{ width: 34, color: '#39ff88', fontWeight: 700 }}>{s.position}</span>
                    <span style={{ flex: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{pl?.name ?? '–'}</span>
                    <span style={{ fontWeight: 700 }}>{pl?.overall ?? ''}</span>
                  </div>
                )
              })}
              <div style={{ marginTop: 10, paddingTop: 8, borderTop: '1px solid #334155', fontSize: 12, color: '#cbd5e1' }}>
                <b>Bank:</b> {bench.map((b) => `${b.name} (${b.overall})`).join(', ') || '–'}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
})
