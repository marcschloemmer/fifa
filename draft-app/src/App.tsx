import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { loadLogos } from './app/datasets.ts'
import { LogoContext } from './app/LogoContext.ts'
import { EMPTY_LOGOS, buildLogoLookup } from './data/logos.ts'
import type { LogoLookup } from './data/logos.ts'
import { useDraft } from './app/useDraft.ts'
import type { DraftApi } from './app/useDraft.ts'
import { useOnlineDraft } from './app/useOnlineDraft.ts'
import type { OnlineInfo } from './app/useOnlineDraft.ts'
import { Draw } from './components/Draw.tsx'
import type { DrawItem } from './components/Draw.tsx'
import { firebaseStore } from './net/firebaseStore.ts'
import { parseHash } from './net/room.ts'
import { DraftHeader } from './components/DraftHeader.tsx'
import { TeamsOverlay } from './components/TeamsOverlay.tsx'
import { currentParticipantIndex } from './draft/engine.ts'
import { Toast } from './components/Toast.tsx'
import { TurnIntro } from './components/TurnIntro.tsx'
import { FinishScreen } from './screens/FinishScreen.tsx'
import { FormationScreen } from './screens/FormationScreen.tsx'
import { LobbyScreen } from './screens/LobbyScreen.tsx'
import { SetupScreen } from './screens/SetupScreen.tsx'
import { TeamScreen } from './screens/TeamScreen.tsx'
import type { ReactNode } from 'react'

const BG = 'min-h-screen bg-slate-950 bg-[radial-gradient(ellipse_at_top,_#1e3a8a55,_transparent_60%),radial-gradient(ellipse_at_bottom,_#065f4655,_transparent_60%)] text-white'

// nur Opacity: ein transform am Elternelement würde position:fixed im PackReveal brechen
function Fade({ children }: { children: ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
      {children}
    </motion.div>
  )
}

function Message({ children }: { children: ReactNode }) {
  return <div className="grid min-h-[60vh] place-items-center px-4 text-center text-xl font-semibold text-white/80">{children}</div>
}

const BTN = 'rounded-xl bg-gold px-6 py-3 font-bold text-slate-950'

// Gemeinsame Darstellung für lokalen und Online-Modus
function DraftView({ api, online }: { api: DraftApi; online?: OnlineInfo }) {
  const [logos, setLogos] = useState<LogoLookup>(EMPTY_LOGOS)
  useEffect(() => {
    loadLogos().then((f) => setLogos(buildLogoLookup(f))).catch(() => {})
  }, [])
  const { session, dataset } = api
  const state = session?.current ?? null

  // Online: Auslosung einmalig zeigen, wenn die Lobby live miterlebt wurde
  const inLobby = !!online?.room && online.room.sessionJson === null
  const [lobbySeen, setLobbySeen] = useState(false)
  const [draw, setDraw] = useState<DrawItem[] | 'done' | null>(null)
  if (inLobby && !lobbySeen) setLobbySeen(true)
  if (online && lobbySeen && state && draw === null) setDraw(state.participants.map((p) => ({ id: p.id, name: p.name })))
  const drawing = Array.isArray(draw)
  const [teamsTab, setTeamsTab] = useState<number | null>(null)

  const copy = (text: string, okMessage: string) => {
    navigator.clipboard.writeText(text).then(() => api.notify(okMessage), () => api.notify('Kopieren nicht möglich – Zwischenablage blockiert'))
  }

  let screen: { id: string; node: ReactNode }
  if (online && !online.loaded) {
    screen = { id: 'connecting', node: <Message>Verbinde mit dem Draft …</Message> }
  } else if (online && !online.room) {
    screen = {
      id: 'missing',
      node: (
        <Message>
          <div className="flex flex-col items-center gap-4">
            <div>Diesen Draft gibt es nicht (mehr).</div>
            <button type="button" onClick={online.leave} className={BTN}>Zur Startseite</button>
          </div>
        </Message>
      ),
    }
  } else if (online && inLobby) {
    screen = { id: 'lobby', node: <LobbyScreen online={online} onCopy={copy} /> }
  } else if (api.loadError) {
    screen = {
      id: 'error',
      node: <Message><div className="rounded-2xl border border-alert/50 bg-alert/10 p-8">Keine Spielerdaten gefunden – siehe README (npm run data:fc27)<div className="mt-2 text-sm text-white/50">{api.loadError}</div></div></Message>,
    }
  } else if (!state) {
    screen = { id: 'setup', node: <SetupScreen api={api} /> }
  } else if (!dataset) {
    screen = {
      id: 'loading',
      node: api.datasetFailed
        ? (
          <Message>
            <div className="flex flex-col items-center gap-4">
              <div>Spielerdaten konnten nicht geladen werden.</div>
              <div className="flex gap-3">
                <button type="button" onClick={api.retryDataset} className="rounded-xl bg-gold px-6 py-3 font-bold text-slate-950">Erneut versuchen</button>
                <button type="button" onClick={() => { if (confirm('Laufenden Draft wirklich verwerfen?')) api.reset() }} className="rounded-xl border border-alert/60 px-4 py-3 font-bold text-alert hover:bg-alert/15">Draft verwerfen</button>
              </div>
            </div>
          </Message>
        )
        : <Message>Lade Spielerdaten …</Message>,
    }
  } else if (state.phase === 'finished') {
    screen = { id: 'finish', node: <FinishScreen state={state} dataset={dataset} byId={api.playersById} api={api} online={!!online} /> }
  } else {
    screen = {
      id: state.phase === 'formation' ? 'formation' : 'team',
      node: state.phase === 'formation'
        ? <FormationScreen state={state} onPick={api.pickFormation} canAct={api.canAct ?? true} />
        : <TeamScreen state={state} dataset={dataset} byId={api.playersById} api={api} />,
    }
  }

  const showHeader = state && dataset && state.phase !== 'finished' && !(online && inLobby)
  const meId = online && online.mySeat !== null ? `p${online.mySeat + 1}` : null
  const spectator = !!online?.room && online.mySeat === null && state !== null
  return (
    <LogoContext value={logos}>
    <div className={BG}>
      {showHeader && (
        <DraftHeader state={state} editionLabel={dataset.label} canUndo={api.canUndo ?? (session?.past.length ?? 0) > 0} onUndo={api.undo}
          meId={meId} onShowTeam={setTeamsTab} onShowTeams={() => setTeamsTab(currentParticipantIndex(state))}
          onlineLabel={online ? `Online · Raum ${online.roomId}` : undefined}
          onCopyLink={online ? () => copy(online.link, 'Link kopiert – jetzt in Teams schicken') : undefined} />
      )}
      {spectator && (
        <div className="mx-auto mt-4 max-w-3xl rounded-xl border border-white/15 bg-slate-900/80 px-4 py-2 text-center font-bold text-white/80">
          Alle Plätze sind belegt. Zuschauen ist möglich.
        </div>
      )}
      <AnimatePresence>
        {showHeader && teamsTab !== null && (
          <TeamsOverlay key="teams" state={state} dataset={dataset} byId={api.playersById} tab={teamsTab} onTab={setTeamsTab}
            onClose={() => setTeamsTab(null)} meId={meId} />
        )}
      </AnimatePresence>
      <AnimatePresence mode="wait">
        <Fade key={screen.id}>{screen.node}</Fade>
      </AnimatePresence>
      <TurnIntro state={dataset && !drawing && !(online && inLobby) ? state : null} pastLength={session?.past.length ?? 0}
        mySeatParticipantId={online && online.mySeat !== null ? `p${online.mySeat + 1}` : null}
        suppressInitial={!!online && !lobbySeen} />
      <AnimatePresence>
        {Array.isArray(draw) && <Draw final={draw} onDone={() => setDraw('done')} />}
      </AnimatePresence>
      <Toast message={api.error} onClose={api.clearError} />
    </div>
    </LogoContext>
  )
}

function LocalApp() {
  const api = useDraft()
  return <DraftView api={api} />
}

function OnlineApp({ roomId, token }: { roomId: string; token: string | null }) {
  const [store] = useState(() => firebaseStore())
  const api = useOnlineDraft(roomId, token, store)
  return <DraftView api={api} online={api.online} />
}

function App() {
  const [hash, setHash] = useState(() => location.hash)
  useEffect(() => {
    const onHash = () => setHash(location.hash)
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])
  const room = parseHash(hash)
  return room ? <OnlineApp key={`${room.roomId}:${room.token ?? ''}`} roomId={room.roomId} token={room.token} /> : <LocalApp />
}

export default App
