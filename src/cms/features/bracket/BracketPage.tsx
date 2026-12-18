import { useEffect, useState } from 'react'
import {
  fetchBracketData,
  fetchCompetitions,
  type DashboardCompetition,
} from '../dashboard/dashboardApi'

type CompetitionState = {
  key: number
  competitions: DashboardCompetition[]
  total: number
  error?: string
}

type BracketData = Awaited<ReturnType<typeof fetchBracketData>>

type BracketState = {
  key: string
  data?: BracketData
  error?: string
}

const statusLabels: Record<string, string> = {
  scheduled: 'Terjadwal',
  ongoing: 'Berlangsung',
  finished: 'Selesai',
  cancelled: 'Dibatalkan',
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Gagal memuat data bagan dari Cakfest API.'
}

function getStatusStyle(status: string): string {
  if (status === 'ongoing') return 'text-lime-200'
  if (status === 'finished') return 'text-slate-400'
  if (status === 'cancelled') return 'text-red-300'
  return 'text-sky-200'
}

function formatDateTime(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Jakarta',
  })
}

export default function BracketPage() {
  const [reloadKey, setReloadKey] = useState(0)
  const [competitionState, setCompetitionState] = useState<CompetitionState | null>(null)
  const [selectedCompetitionId, setSelectedCompetitionId] = useState('')
  const [bracketState, setBracketState] = useState<BracketState | null>(null)

  const competitions = competitionState?.competitions ?? []
  const competitionsLoading = competitionState?.key !== reloadKey
  const competitionError =
    competitionState?.key === reloadKey ? competitionState.error : undefined
  const bracketKey = `${selectedCompetitionId}:${reloadKey}`
  const bracketLoading = Boolean(selectedCompetitionId) && bracketState?.key !== bracketKey
  const bracketData = bracketState?.key === bracketKey ? bracketState.data : undefined
  const bracketError = bracketState?.key === bracketKey ? bracketState.error : undefined
  const selectedCompetition = competitions.find(
    (competition) => competition.id === selectedCompetitionId,
  )

  useEffect(() => {
    const controller = new AbortController()
    const requestKey = reloadKey

    fetchCompetitions(controller.signal)
      .then((result) => {
        setCompetitionState({
          key: requestKey,
          competitions: result.competitions,
          total: result.total,
        })
        setSelectedCompetitionId((current) =>
          result.competitions.some((competition) => competition.id === current)
            ? current
            : result.competitions[0]?.id ?? '',
        )
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        setCompetitionState({
          key: requestKey,
          competitions: [],
          total: 0,
          error: getErrorMessage(error),
        })
      })

    return () => controller.abort()
  }, [reloadKey])

  useEffect(() => {
    if (!selectedCompetitionId) return
    const controller = new AbortController()
    const requestKey = `${selectedCompetitionId}:${reloadKey}`

    fetchBracketData(selectedCompetitionId, controller.signal)
      .then((data) => setBracketState({ key: requestKey, data }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        setBracketState({ key: requestKey, error: getErrorMessage(error) })
      })

    return () => controller.abort()
  }, [reloadKey, selectedCompetitionId])

  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-lime-300">Kompetisi</p>
          <h2 className="mt-2 text-3xl font-bold">Bagan pertandingan</h2>
          <p className="mt-3 max-w-2xl leading-7 text-slate-400">
            Bagan dirangkai dari stage dan pertandingan yang tercatat di Cakfest API.
          </p>
        </div>
        <button
          className="rounded-lg border border-slate-700 px-4 py-2 text-sm font-semibold text-slate-200 transition hover:border-lime-300/60 hover:text-lime-200 disabled:cursor-wait disabled:opacity-60"
          disabled={competitionsLoading || bracketLoading}
          onClick={() => setReloadKey((key) => key + 1)}
          type="button"
        >
          {competitionsLoading || bracketLoading ? 'Memuat...' : 'Muat ulang'}
        </button>
      </div>

      {competitionError && (
        <p className="mt-6 rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-100" role="alert">
          {competitionError}
        </p>
      )}

      <section className="mt-7 max-w-xl">
        <label className="mb-2 block text-sm font-semibold text-slate-200" htmlFor="bracket-competition">
          Pilih kompetisi
        </label>
        <select
          className="h-12 w-full rounded-xl border border-slate-700 bg-slate-900 px-4 text-sm text-white outline-none focus:border-lime-300/70 focus:ring-4 focus:ring-lime-300/10"
          disabled={competitionsLoading || competitions.length === 0}
          id="bracket-competition"
          onChange={(event) => setSelectedCompetitionId(event.currentTarget.value)}
          value={selectedCompetitionId}
        >
          <option value="">
            {competitionsLoading ? 'Memuat kompetisi...' : 'Tidak ada kompetisi'}
          </option>
          {competitions.map((competition) => (
            <option key={competition.id} value={competition.id}>
              {competition.title}
            </option>
          ))}
        </select>
        {competitionState?.key === reloadKey &&
          !competitionError &&
          competitionState.total > competitions.length && (
            <p className="mt-2 text-xs text-amber-200">
              Menampilkan {competitions.length} dari {competitionState.total} kompetisi. API
              membatasi permintaan ini hingga 100 data.
            </p>
          )}
      </section>

      {selectedCompetition?.scoringType === 'judged' ? (
        <p className="mt-7 rounded-xl border border-sky-400/30 bg-sky-400/10 px-4 py-4 text-sm leading-6 text-sky-100">
          Kompetisi ini menggunakan penilaian juri, bukan sistem pertandingan head-to-head, sehingga
          tidak memiliki bagan.
        </p>
      ) : bracketLoading ? (
        <div className="mt-8 flex gap-4 overflow-hidden" aria-label="Memuat bagan">
          {[0, 1, 2].map((item) => (
            <div className="h-64 min-w-64 animate-pulse rounded-2xl border border-slate-800 bg-slate-900" key={item} />
          ))}
        </div>
      ) : bracketError ? (
        <p className="mt-7 rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-100" role="alert">
          {bracketError}
        </p>
      ) : bracketData && bracketData.stages.length > 0 ? (
        <>
          {bracketData.matchesTotal > bracketData.matches.length && (
            <p className="mt-6 rounded-xl border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-sm text-amber-100">
              Bagan menampilkan {bracketData.matches.length} dari {bracketData.matchesTotal} pertandingan.
              API membatasi permintaan hingga 100 data.
            </p>
          )}
          <div className="mt-7 overflow-x-auto pb-4">
            <div className="flex min-w-max items-stretch gap-5">
              {bracketData.stages.map((stage) => {
                const stageMatches = bracketData.matches
                  .filter((match) => match.stageId === stage.id)
                  .sort((a, b) => Date.parse(a.startTime) - Date.parse(b.startTime))

                return (
                  <section
                    aria-label={`Stage ${stage.name}`}
                    className="w-[min(320px,82vw)] rounded-2xl border border-slate-800 bg-slate-900/70 p-4"
                    key={stage.id}
                  >
                    <div className="mb-4 border-b border-slate-800 pb-3">
                      <p className="font-mono text-[10px] font-bold uppercase tracking-[.18em] text-fuchsia-300">
                        Babak {stage.order}
                      </p>
                      <h3 className="mt-1 text-lg font-bold">{stage.name}</h3>
                    </div>

                    {stageMatches.length ? (
                      <div className="space-y-4">
                        {stageMatches.map((match) => (
                          <article className="rounded-xl border border-slate-700 bg-slate-950/80 p-4" key={match.id}>
                            <div className="mb-3 flex items-center justify-between gap-2 text-[11px]">
                              <span className="text-slate-500">{formatDateTime(match.startTime)}</span>
                              <span className={getStatusStyle(match.status)}>
                                {statusLabels[match.status] ?? match.status}
                              </span>
                            </div>
                            {[
                              {
                                id: match.leftTeamId,
                                name: match.leftTeamName ?? 'Tim kiri',
                                score: match.leftScore,
                              },
                              {
                                id: match.rightTeamId,
                                name: match.rightTeamName ?? 'Tim kanan',
                                score: match.rightScore,
                              },
                            ].map((team) => (
                              <div
                                className={`flex items-center justify-between gap-3 border-t border-slate-800 py-2.5 text-sm ${
                                  match.winnerTeamId === team.id ? 'font-bold text-lime-200' : 'text-slate-200'
                                }`}
                                key={team.id}
                              >
                                <span className="truncate">{team.name}</span>
                                <span className="font-mono text-base">{team.score}</span>
                              </div>
                            ))}
                            <p className="mt-2 truncate text-xs text-slate-500">{match.location}</p>
                          </article>
                        ))}
                      </div>
                    ) : (
                      <p className="rounded-xl border border-dashed border-slate-700 px-3 py-6 text-center text-xs text-slate-500">
                        Belum ada pertandingan di babak ini.
                      </p>
                    )}
                  </section>
                )
              })}
            </div>
          </div>
        </>
      ) : competitionsLoading ? (
        <p className="mt-7 text-sm text-slate-400">Memuat daftar kompetisi...</p>
      ) : competitionError ? null : competitions.length === 0 ? (
        <p className="mt-7 rounded-xl border border-dashed border-slate-700 px-4 py-10 text-center text-sm text-slate-400">
          Belum ada kompetisi di Cakfest API.
        </p>
      ) : bracketData ? (
        <p className="mt-7 rounded-xl border border-dashed border-slate-700 px-4 py-10 text-center text-sm text-slate-400">
          Belum ada stage atau pertandingan untuk kompetisi ini.
        </p>
      ) : null}
    </div>
  )
}
