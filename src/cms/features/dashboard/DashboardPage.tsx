import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  fetchDashboardData,
  type DashboardData,
  type DashboardMatch,
} from './dashboardApi'

const dateTimeFormatter = new Intl.DateTimeFormat('id-ID', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Asia/Jakarta',
})

const numberFormatter = new Intl.NumberFormat('id-ID')

const matchStatusLabels: Record<string, string> = {
  scheduled: 'Terjadwal',
  ongoing: 'Sedang berlangsung',
  finished: 'Selesai',
  cancelled: 'Dibatalkan',
}

function formatDateTime(value: string): string {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : dateTimeFormatter.format(date)
}

function matchStatusStyle(status: string): string {
  if (status === 'ongoing') return 'border-lime-300/30 bg-lime-300/10 text-lime-200'
  if (status === 'finished') return 'border-slate-600 bg-slate-800 text-slate-300'
  if (status === 'cancelled') return 'border-red-400/30 bg-red-400/10 text-red-200'
  return 'border-sky-400/30 bg-sky-400/10 text-sky-200'
}

function MatchRow({ match }: { match: DashboardMatch }) {
  return (
    <article className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs text-slate-500">
            {[match.competitionTitle, match.stageName].filter(Boolean).join(' · ') || 'Pertandingan'}
          </p>
          <h4 className="mt-1 font-semibold text-slate-100">
            {match.leftTeamName ?? 'Tim kiri'} <span className="text-slate-500">vs</span>{' '}
            {match.rightTeamName ?? 'Tim kanan'}
          </h4>
        </div>
        <span className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${matchStatusStyle(match.status)}`}>
          {matchStatusLabels[match.status] ?? match.status}
        </span>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
        <span className="font-mono text-lg font-bold text-white">
          {match.leftScore} <span className="text-slate-600">:</span> {match.rightScore}
        </span>
        <span>{formatDateTime(match.startTime)}</span>
      </div>
      <p className="mt-1 text-xs text-slate-500">{match.location}</p>
    </article>
  )
}

function UpcomingMatchRow({ match }: { match: DashboardMatch }) {
  return (
    <li className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 py-4 last:border-b-0">
      <div>
        <p className="text-xs text-slate-500">
          {[match.competitionTitle, match.stageName].filter(Boolean).join(' · ') || 'Pertandingan'}
        </p>
        <h4 className="mt-1 font-semibold text-slate-100">
          {match.leftTeamName ?? 'Tim kiri'} <span className="text-slate-500">vs</span>{' '}
          {match.rightTeamName ?? 'Tim kanan'}
        </h4>
        {match.location && <p className="mt-1 text-xs text-slate-500">{match.location}</p>}
      </div>
      <time className="text-sm text-slate-300" dateTime={match.startTime}>
        {formatDateTime(match.startTime)}
      </time>
    </li>
  )
}

function StatCard({
  label,
  value,
  detail,
  accent,
}: {
  label: string
  value: number
  detail: string
  accent: string
}) {
  return (
    <article className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
      <p className="text-sm text-slate-400">{label}</p>
      <p className={`mt-3 font-mono text-3xl font-bold ${accent}`}>{numberFormatter.format(value)}</p>
      <p className="mt-2 text-xs text-slate-500">{detail}</p>
    </article>
  )
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null)
  const [loadedKey, setLoadedKey] = useState<number | null>(null)
  const [loadError, setLoadError] = useState<{ key: number; message: string } | null>(null)
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const loading = loadedKey !== reloadKey
  const error = loadError?.key === reloadKey ? loadError.message : null

  useEffect(() => {
    const controller = new AbortController()
    const requestKey = reloadKey

    fetchDashboardData(controller.signal)
      .then((result) => {
        setData(result)
        setLastUpdated(new Date())
      })
      .catch((loadError: unknown) => {
        if (controller.signal.aborted) return
        setLoadError({
          key: requestKey,
          message:
            loadError instanceof Error
              ? loadError.message
              : 'Gagal memuat ringkasan dari Cakfest API.',
        })
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadedKey(requestKey)
      })

    return () => controller.abort()
  }, [reloadKey])

  const ongoingMatches = data?.matches.filter((match) => match.status === 'ongoing').length ?? 0
  const displayedMatches = data?.matches.slice(0, 5) ?? []
  const displayedTimelines = data?.timelines
    .slice()
    .sort((a, b) => Date.parse(a.startDate) - Date.parse(b.startDate))
    .slice(0, 5) ?? []

  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-lime-300">Ringkasan pengelolaan</p>
          <h2 className="mt-2 text-3xl font-bold">Dashboard</h2>
          <p className="mt-3 max-w-2xl leading-7 text-slate-400">
            Ringkasan kompetisi, jumlah tim, jadwal pertandingan, dan timeline dari Cakfest API.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {lastUpdated && (
            <p className="text-xs text-slate-500">
              Diperbarui {lastUpdated.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
            </p>
          )}
          <button
            className="rounded-lg border border-slate-700 px-4 py-2 text-sm font-semibold text-slate-200 transition hover:border-lime-300/60 hover:text-lime-200 disabled:cursor-wait disabled:opacity-60"
            disabled={loading}
            onClick={() => setReloadKey((key) => key + 1)}
            type="button"
          >
            {loading ? 'Memuat...' : 'Muat ulang'}
          </button>
        </div>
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

      {loading && !data ? (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Memuat data dashboard">
          {Array.from({ length: 4 }, (_, index) => (
            <div className="h-32 animate-pulse rounded-2xl border border-slate-800 bg-slate-900" key={index} />
          ))}
        </div>
      ) : data ? (
        <>
          <section className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Statistik CAKFEST">
            <StatCard
              accent="text-fuchsia-300"
              detail="Terdaftar di Cakfest API"
              label="Kompetisi"
              value={data.competitionsCount}
            />
            <StatCard
              accent="text-sky-300"
              detail="Agenda festival"
              label="Timeline"
              value={data.timelinesCount}
            />
            <StatCard
              accent="text-white"
              detail={`${numberFormatter.format(data.matches.length)} pertandingan dimuat`}
              label="Total pertandingan"
              value={data.matchesTotal}
            />
            <StatCard
              accent="text-lime-300"
              detail="Dari pertandingan yang dimuat"
              label="Sedang berlangsung"
              value={ongoingMatches}
            />
          </section>

          <div className="mt-8 grid gap-6 xl:grid-cols-2">
            <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 sm:p-6">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h3 className="text-lg font-bold">Timeline festival</h3>
                  <p className="mt-1 text-xs text-slate-500">Agenda yang dibaca dari endpoint landing</p>
                </div>
                <span className="rounded-full border border-slate-700 px-3 py-1 text-xs text-slate-300">
                  {numberFormatter.format(data.timelines.length)} dimuat
                </span>
              </div>

              {displayedTimelines.length ? (
                <ul className="mt-5 space-y-3">
                  {displayedTimelines.map((timeline) => (
                    <li className="rounded-xl border border-slate-800 bg-slate-950/60 p-4" key={timeline.id}>
                      <h4 className="font-semibold text-slate-100">{timeline.title}</h4>
                      <p className="mt-2 text-xs leading-5 text-slate-400">
                        {formatDateTime(timeline.startDate)} – {formatDateTime(timeline.endDate)}
                      </p>
                      {timeline.location && <p className="mt-1 text-xs text-slate-500">{timeline.location}</p>}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-5 rounded-xl border border-dashed border-slate-700 px-4 py-8 text-center text-sm text-slate-400">
                  Belum ada timeline festival di API.
                </p>
              )}
            </section>

            <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 sm:p-6">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h3 className="text-lg font-bold">Pertandingan</h3>
                  <p className="mt-1 text-xs text-slate-500">Skor dan status dari Cakfest API</p>
                </div>
                <div className="flex items-center gap-3">
                  <Link
                    className="text-xs font-bold text-slate-300 transition hover:text-white"
                    to="/cms/bracket"
                  >
                    Buka bagan
                  </Link>
                  <Link
                    className="text-xs font-bold text-lime-300 transition hover:text-lime-200"
                    to="/cms/live-score"
                  >
                    Live score
                  </Link>
                </div>
              </div>

              {displayedMatches.length ? (
                <div className="mt-5 space-y-3">
                  {displayedMatches.map((match) => <MatchRow key={match.id} match={match} />)}
                  {data.matchesTotal > data.matches.length && (
                    <p className="text-center text-xs text-slate-500">
                      Menampilkan {numberFormatter.format(data.matches.length)} dari{' '}
                      {numberFormatter.format(data.matchesTotal)} pertandingan.
                    </p>
                  )}
                </div>
              ) : (
                <p className="mt-5 rounded-xl border border-dashed border-slate-700 px-4 py-8 text-center text-sm text-slate-400">
                  Belum ada pertandingan di API.
                </p>
              )}
            </section>
          </div>

          <div className="mt-6 grid gap-6 xl:grid-cols-2">
            <section
              aria-labelledby="team-counts-heading"
              className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 sm:p-6"
            >
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h3 className="text-lg font-bold" id="team-counts-heading">Jumlah tim per kompetisi</h3>
                  <p className="mt-1 text-xs text-slate-500">Menghitung tim aktif dari Cakfest API</p>
                </div>
                <Link
                  className="text-xs font-bold text-lime-300 transition hover:text-lime-200"
                  to="/cms/data"
                >
                  Kelola data
                </Link>
              </div>

              {data.competitions.length ? (
                <ul className="mt-3">
                  {data.competitions.map((competition) => (
                    <li
                      className="flex items-center justify-between gap-4 border-b border-slate-800 py-4 last:border-b-0"
                      key={competition.id}
                    >
                      <div className="min-w-0">
                        <h4 className="truncate font-semibold text-slate-100">{competition.title}</h4>
                        {competition.categoryName && (
                          <p className="mt-1 text-xs text-slate-500">{competition.categoryName}</p>
                        )}
                      </div>
                      <p className="shrink-0 text-sm font-semibold text-slate-200">
                        {numberFormatter.format(data.teamCountsByCompetition[competition.id] ?? 0)} tim
                      </p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-5 rounded-xl border border-dashed border-slate-700 px-4 py-8 text-center text-sm text-slate-400">
                  Belum ada kompetisi untuk ditampilkan.
                </p>
              )}
            </section>

            <section
              aria-labelledby="upcoming-matches-heading"
              className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 sm:p-6"
            >
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h3 className="text-lg font-bold" id="upcoming-matches-heading">Pertandingan terdekat</h3>
                  <p className="mt-1 text-xs text-slate-500">Jadwal mendatang dengan status terjadwal</p>
                </div>
                <Link
                  className="text-xs font-bold text-lime-300 transition hover:text-lime-200"
                  to="/cms/live-score"
                >
                  Buka live score
                </Link>
              </div>

              {data.upcomingMatches.length ? (
                <ul className="mt-3">
                  {data.upcomingMatches.map((match) => (
                    <UpcomingMatchRow key={match.id} match={match} />
                  ))}
                </ul>
              ) : (
                <p className="mt-5 rounded-xl border border-dashed border-slate-700 px-4 py-8 text-center text-sm text-slate-400">
                  Belum ada jadwal pertandingan mendatang.
                </p>
              )}
            </section>
          </div>

          <p className="mt-5 text-xs leading-5 text-slate-500">
            Dashboard mengambil data terbaru saat dibuka atau saat tombol “Muat ulang” ditekan;
            pembaruan otomatis realtime tidak digunakan.
          </p>
        </>
      ) : !error ? (
        <p className="mt-8 text-sm text-slate-400">Menunggu respons Cakfest API...</p>
      ) : null}
    </div>
  )
}
