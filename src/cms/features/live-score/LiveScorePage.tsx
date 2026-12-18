import { useEffect, useState } from 'react'
import { fetchScoreboardPage, type DashboardMatch, type MatchPageData } from '../dashboard/dashboardApi'

type StatusFilter = 'all' | 'ongoing' | 'scheduled' | 'finished' | 'cancelled'

type PageState = {
  key: string
  data?: MatchPageData
  error?: string
}

const filters: Array<{ value: StatusFilter; label: string }> = [
  { value: 'all', label: 'Semua' },
  { value: 'ongoing', label: 'Berlangsung' },
  { value: 'scheduled', label: 'Terjadwal' },
  { value: 'finished', label: 'Selesai' },
  { value: 'cancelled', label: 'Dibatalkan' },
]

const statusLabels: Record<string, string> = {
  scheduled: 'Terjadwal',
  ongoing: 'Sedang berlangsung',
  finished: 'Selesai',
  cancelled: 'Dibatalkan',
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Gagal memuat pertandingan dari Cakfest API.'
}

function statusStyle(status: string): string {
  if (status === 'ongoing') return 'border-lime-300/30 bg-lime-300/10 text-lime-200'
  if (status === 'finished') return 'border-slate-600 bg-slate-800 text-slate-300'
  if (status === 'cancelled') return 'border-red-400/30 bg-red-400/10 text-red-200'
  return 'border-sky-400/30 bg-sky-400/10 text-sky-200'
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

function ScoreCard({ match }: { match: DashboardMatch }) {
  return (
    <article className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5 transition hover:border-fuchsia-400/30">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs text-slate-500">
            {[match.competitionTitle, match.stageName].filter(Boolean).join(' · ') || 'Pertandingan'}
          </p>
          <p className="mt-1 text-xs text-slate-400">{formatDateTime(match.startTime)}</p>
        </div>
        <span className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${statusStyle(match.status)}`}>
          {statusLabels[match.status] ?? match.status}
        </span>
      </div>

      <div className="mt-5 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4">
        <span className={`truncate py-2 text-sm ${match.winnerTeamId === match.leftTeamId ? 'font-bold text-lime-200' : 'text-slate-100'}`}>
          {match.leftTeamName ?? 'Tim kiri'}
        </span>
        <span className="font-mono text-lg font-bold text-white">{match.leftScore}</span>
        <span className={`truncate border-t border-slate-800 py-2 text-sm ${match.winnerTeamId === match.rightTeamId ? 'font-bold text-lime-200' : 'text-slate-100'}`}>
          {match.rightTeamName ?? 'Tim kanan'}
        </span>
        <span className="border-t border-slate-800 py-2 font-mono text-lg font-bold text-white">
          {match.rightScore}
        </span>
      </div>

      <p className="mt-3 border-t border-slate-800 pt-3 text-xs text-slate-500">{match.location}</p>
    </article>
  )
}

export default function LiveScorePage() {
  const [page, setPage] = useState(1)
  const [reloadKey, setReloadKey] = useState(0)
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [pageState, setPageState] = useState<PageState | null>(null)
  const requestKey = `${page}:${reloadKey}`
  const loading = pageState?.key !== requestKey
  const data = pageState?.key === requestKey ? pageState.data : undefined
  const error = pageState?.key === requestKey ? pageState.error : undefined

  useEffect(() => {
    const controller = new AbortController()
    const key = `${page}:${reloadKey}`

    fetchScoreboardPage(controller.signal, page)
      .then((result) => setPageState({ key, data: result }))
      .catch((loadError: unknown) => {
        if (controller.signal.aborted) return
        setPageState({ key, error: getErrorMessage(loadError) })
      })

    return () => controller.abort()
  }, [page, reloadKey])

  const matches = data?.matches ?? []
  const filteredMatches =
    statusFilter === 'all' ? matches : matches.filter((match) => match.status === statusFilter)
  const loadedOngoingCount = matches.filter((match) => match.status === 'ongoing').length

  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-lime-300">Kompetisi</p>
          <h2 className="mt-2 text-3xl font-bold">Live Score</h2>
          <p className="mt-3 max-w-2xl leading-7 text-slate-400">
            Status dan skor pertandingan yang tersimpan di Cakfest API. Data tidak diperbarui realtime.
          </p>
        </div>
        <button
          className="rounded-lg border border-slate-700 px-4 py-2 text-sm font-semibold text-slate-200 transition hover:border-lime-300/60 hover:text-lime-200 disabled:cursor-wait disabled:opacity-60"
          disabled={loading}
          onClick={() => setReloadKey((key) => key + 1)}
          type="button"
        >
          {loading ? 'Memuat...' : 'Muat ulang'}
        </button>
      </div>

      {error && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-100" role="alert">
          <span>{error}</span>
          <button
            className="font-bold underline underline-offset-4"
            onClick={() => setReloadKey((key) => key + 1)}
            type="button"
          >
            Coba lagi
          </button>
        </div>
      )}

      {data && (
        <div className="mt-7 flex flex-wrap items-center gap-3">
          <p className="mr-2 text-sm text-slate-400">
            {loadedOngoingCount} sedang berlangsung dari {matches.length} pertandingan dimuat
          </p>
          {filters.map((filter) => {
            const count =
              filter.value === 'all'
                ? matches.length
                : matches.filter((match) => match.status === filter.value).length
            const selected = statusFilter === filter.value
            return (
              <button
                aria-pressed={selected}
                className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                  selected
                    ? 'border-lime-300 bg-lime-300 text-slate-950'
                    : 'border-slate-700 text-slate-300 hover:border-slate-500'
                }`}
                key={filter.value}
                onClick={() => setStatusFilter(filter.value)}
                type="button"
              >
                {filter.label} ({count})
              </button>
            )
          })}
        </div>
      )}

      {loading && !data ? (
        <div className="mt-7 grid gap-4 lg:grid-cols-2" aria-label="Memuat live score">
          {[0, 1, 2, 3].map((item) => (
            <div className="h-48 animate-pulse rounded-2xl border border-slate-800 bg-slate-900" key={item} />
          ))}
        </div>
      ) : filteredMatches.length ? (
        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          {filteredMatches.map((match) => <ScoreCard key={match.id} match={match} />)}
        </div>
      ) : !error ? (
        <p className="mt-7 rounded-xl border border-dashed border-slate-700 px-4 py-12 text-center text-sm text-slate-400">
          {matches.length === 0
            ? 'Belum ada pertandingan di Cakfest API.'
            : `Tidak ada pertandingan dengan status "${filters.find((filter) => filter.value === statusFilter)?.label}".`}
        </p>
      ) : null}

      {data && (
        <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-5">
          <p className="text-xs text-slate-500">
            Halaman {data.page} dari {data.totalPages || 1} · {data.matchesTotal} pertandingan total
          </p>
          <div className="flex gap-2">
            <button
              className="rounded-lg border border-slate-700 px-3 py-2 text-sm text-slate-200 hover:border-slate-500 disabled:cursor-not-allowed disabled:opacity-40"
              disabled={data.page <= 1 || loading}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              type="button"
            >
              Sebelumnya
            </button>
            <button
              className="rounded-lg border border-slate-700 px-3 py-2 text-sm text-slate-200 hover:border-slate-500 disabled:cursor-not-allowed disabled:opacity-40"
              disabled={data.page >= data.totalPages || loading}
              onClick={() => setPage((current) => current + 1)}
              type="button"
            >
              Berikutnya
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
