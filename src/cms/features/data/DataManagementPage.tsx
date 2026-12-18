import {
  useEffect,
  useRef,
  useState,
  type ChangeEventHandler,
  type FormEvent,
  type ReactNode,
} from 'react'
import useCmsAuth from '../auth/useCmsAuth'
import {
  createCakfestRecord,
  fetchManagementOptions,
  type CreateBody,
  type FormModule,
  type ManagementOptions,
} from './dataApi'

const modules: Array<{ id: FormModule; label: string; description: string }> = [
  { id: 'categories', label: 'Kategori', description: 'Buat kategori untuk mengelompokkan kompetisi.' },
  { id: 'competitions', label: 'Kompetisi', description: 'Buat lomba dan tentukan tipe penilaiannya.' },
  { id: 'stages', label: 'Stage', description: 'Buat babak untuk kompetisi head-to-head.' },
  { id: 'teams', label: 'Tim', description: 'Daftarkan tim ke kompetisi.' },
  { id: 'team-members', label: 'Anggota Tim', description: 'Tambahkan anggota ke tim yang sudah ada.' },
  { id: 'matches', label: 'Pertandingan', description: 'Buat jadwal pertandingan dan skor awal.' },
]

const fieldClass =
  'h-11 w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-lime-300/70 focus:ring-4 focus:ring-lime-300/10 disabled:cursor-not-allowed disabled:opacity-50'
const labelClass = 'mb-2 block text-sm font-semibold text-slate-200'

function toOptionalField(value: FormDataEntryValue | null): string | undefined {
  if (typeof value !== 'string') return undefined
  const trimmed = value.trim()
  return trimmed ? trimmed : undefined
}

function getRequiredField(formData: FormData, key: string, label: string): string {
  const value = toOptionalField(formData.get(key))
  if (!value) throw new Error(`Isi field ${label}.`)
  return value
}

function getNumberField(
  formData: FormData,
  key: string,
  label: string,
  { integer = false, min = 0 }: { integer?: boolean; min?: number } = {},
): number {
  const raw = getRequiredField(formData, key, label)
  const value = Number(raw)
  if (!Number.isFinite(value) || value < min || (integer && !Number.isInteger(value))) {
    throw new Error(`Nilai ${label} tidak valid.`)
  }
  return value
}

function toIsoDateTime(formData: FormData, key: string, label: string): string {
  const value = getRequiredField(formData, key, label)
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) throw new Error(`Tanggal ${label} tidak valid.`)
  return date.toISOString()
}

function buildCreateBody(module: FormModule, formData: FormData): CreateBody {
  if (module === 'categories') {
    return { name: getRequiredField(formData, 'name', 'nama kategori') }
  }

  if (module === 'competitions') {
    const body: CreateBody = {
      title: getRequiredField(formData, 'title', 'judul kompetisi'),
      description: getRequiredField(formData, 'description', 'deskripsi'),
      totalPrize: getNumberField(formData, 'totalPrize', 'total hadiah'),
      registrationPrice: getNumberField(formData, 'registrationPrice', 'biaya pendaftaran'),
      coverUrl: getRequiredField(formData, 'coverUrl', 'URL cover'),
      categoryId: getRequiredField(formData, 'categoryId', 'kategori'),
      scoringType: getRequiredField(formData, 'scoringType', 'tipe penilaian'),
    }
    const subtitle = toOptionalField(formData.get('subtitle'))
    const registrationUrl = toOptionalField(formData.get('registrationUrl'))
    const guideUrl = toOptionalField(formData.get('guideUrl'))
    const maxQuota = toOptionalField(formData.get('maxQuota'))

    if (subtitle) body.subtitle = subtitle
    if (registrationUrl) body.registrationUrl = registrationUrl
    if (guideUrl) body.guideUrl = guideUrl
    if (maxQuota) {
      const quota = Number(maxQuota)
      if (!Number.isInteger(quota) || quota <= 0) throw new Error('Kuota harus berupa bilangan bulat lebih dari 0.')
      body.maxQuota = quota
    }
    return body
  }

  if (module === 'stages') {
    return {
      competitionId: getRequiredField(formData, 'competitionId', 'kompetisi'),
      name: getRequiredField(formData, 'name', 'nama stage'),
      order: getNumberField(formData, 'order', 'urutan stage', { integer: true, min: 1 }),
    }
  }

  if (module === 'teams') {
    const body: CreateBody = {
      competitionId: getRequiredField(formData, 'competitionId', 'kompetisi'),
      teamName: getRequiredField(formData, 'teamName', 'nama tim'),
      leaderPhone: getRequiredField(formData, 'leaderPhone', 'nomor telepon ketua'),
      leaderEmail: getRequiredField(formData, 'leaderEmail', 'email ketua'),
    }
    const institutionName = toOptionalField(formData.get('institutionName'))
    const logoUrl = toOptionalField(formData.get('logoUrl'))
    if (institutionName) body.institutionName = institutionName
    if (logoUrl) body.logoUrl = logoUrl
    return body
  }

  if (module === 'team-members') {
    const body: CreateBody = {
      teamId: getRequiredField(formData, 'teamId', 'tim'),
      memberName: getRequiredField(formData, 'memberName', 'nama anggota'),
      role: getRequiredField(formData, 'role', 'peran anggota'),
    }
    const studentIdNumber = toOptionalField(formData.get('studentIdNumber'))
    const idCardProofUrl = toOptionalField(formData.get('idCardProofUrl'))
    if (studentIdNumber) body.studentIdNumber = studentIdNumber
    if (idCardProofUrl) body.idCardProofUrl = idCardProofUrl
    return body
  }

  const competitionId = getRequiredField(formData, 'competitionId', 'kompetisi')
  const stageId = getRequiredField(formData, 'stageId', 'stage')
  const leftTeamId = getRequiredField(formData, 'leftTeamId', 'tim kiri')
  const rightTeamId = getRequiredField(formData, 'rightTeamId', 'tim kanan')
  if (leftTeamId === rightTeamId) throw new Error('Tim kiri dan tim kanan harus berbeda.')

  const startTime = toIsoDateTime(formData, 'startTime', 'mulai')
  const endTime = toIsoDateTime(formData, 'endTime', 'selesai')
  if (Date.parse(endTime) <= Date.parse(startTime)) {
    throw new Error('Waktu selesai harus setelah waktu mulai.')
  }

  const body: CreateBody = {
    competitionId,
    stageId,
    leftTeamId,
    rightTeamId,
    startTime,
    endTime,
    location: getRequiredField(formData, 'location', 'lokasi pertandingan'),
  }
  const status = toOptionalField(formData.get('status'))
  const leftScore = toOptionalField(formData.get('leftScore'))
  const rightScore = toOptionalField(formData.get('rightScore'))

  if (status) body.status = status
  if (leftScore) body.leftScore = getNumberField(formData, 'leftScore', 'skor tim kiri', { integer: true })
  if (rightScore) body.rightScore = getNumberField(formData, 'rightScore', 'skor tim kanan', { integer: true })
  return body
}

function TextField({
  id,
  label,
  name = id,
  type = 'text',
  required = false,
  min,
  step,
  placeholder,
}: {
  id: string
  label: string
  name?: string
  type?: string
  required?: boolean
  min?: number
  step?: string
  placeholder?: string
}) {
  return (
    <div>
      <label className={labelClass} htmlFor={id}>{label}</label>
      <input
        className={fieldClass}
        id={id}
        min={min}
        name={name}
        placeholder={placeholder}
        required={required}
        step={step}
        type={type}
      />
    </div>
  )
}

function TextAreaField({ id, label, required = false }: { id: string; label: string; required?: boolean }) {
  return (
    <div className="sm:col-span-2">
      <label className={labelClass} htmlFor={id}>{label}</label>
      <textarea
        className={`${fieldClass} h-28 resize-y py-3`}
        id={id}
        name={id}
        required={required}
      />
    </div>
  )
}

function SelectField({
  id,
  label,
  name = id,
  required = false,
  disabled = false,
  children,
  onChange,
  value,
}: {
  id: string
  label: string
  name?: string
  required?: boolean
  disabled?: boolean
  children: ReactNode
  onChange?: ChangeEventHandler<HTMLSelectElement>
  value?: string
}) {
  return (
    <div>
      <label className={labelClass} htmlFor={id}>{label}</label>
      <select
        className={fieldClass}
        disabled={disabled}
        id={id}
        name={name}
        onChange={onChange}
        required={required}
        value={value}
      >
        {children}
      </select>
    </div>
  )
}

export default function DataManagementPage() {
  const { accessToken } = useCmsAuth()
  const formRef = useRef<HTMLFormElement>(null)
  const [activeModule, setActiveModule] = useState<FormModule>('categories')
  const [optionsReloadKey, setOptionsReloadKey] = useState(0)
  const [optionsState, setOptionsState] = useState<{
    key: number
    data?: ManagementOptions
    error?: string
  } | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [matchCompetitionId, setMatchCompetitionId] = useState('')
  const [matchStageId, setMatchStageId] = useState('')
  const [leftTeamId, setLeftTeamId] = useState('')
  const [rightTeamId, setRightTeamId] = useState('')

  const options = optionsState?.data
  const optionsLoading = optionsState?.key !== optionsReloadKey
  const optionsError = optionsState?.key === optionsReloadKey ? optionsState.error : undefined
  const activeTab = modules.find((item) => item.id === activeModule) ?? modules[0]
  const matchStages =
    options?.stages.filter((stage) => stage.competitionId === matchCompetitionId) ?? []
  const matchTeams =
    options?.teams.filter((team) => team.competitionId === matchCompetitionId) ?? []

  useEffect(() => {
    const controller = new AbortController()
    const requestKey = optionsReloadKey

    fetchManagementOptions(controller.signal, accessToken)
      .then((data) => setOptionsState({ key: requestKey, data }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        setOptionsState({
          key: requestKey,
          error: error instanceof Error ? error.message : 'Gagal memuat data relasi dari Cakfest API.',
        })
      })

    return () => controller.abort()
  }, [accessToken, optionsReloadKey])

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setNotice(null)
    setSubmitting(true)

    try {
      const formData = new FormData(event.currentTarget)
      const body = buildCreateBody(activeModule, formData)
      await createCakfestRecord(activeModule, body, accessToken)
      setNotice({ type: 'success', text: `${activeTab.label} berhasil ditambahkan.` })
      formRef.current?.reset()
      setMatchCompetitionId('')
      setMatchStageId('')
      setLeftTeamId('')
      setRightTeamId('')
      setOptionsReloadKey((key) => key + 1)
    } catch (error: unknown) {
      setNotice({
        type: 'error',
        text: error instanceof Error ? error.message : 'Gagal menambahkan data.',
      })
    } finally {
      setSubmitting(false)
    }
  }

  const changeModule = (module: FormModule) => {
    setActiveModule(module)
    setNotice(null)
  }

  const renderForm = () => {
    if (activeModule === 'categories') {
      return <TextField id="name" label="Nama kategori" required placeholder="Contoh: Esports" />
    }

    if (activeModule === 'competitions') {
      return (
        <>
          <TextField id="title" label="Nama kompetisi" required />
          <TextField id="subtitle" label="Subtitle (opsional)" />
          <TextField id="totalPrize" label="Total hadiah" type="number" min={0} step="any" required />
          <TextField id="registrationPrice" label="Biaya pendaftaran" type="number" min={0} step="any" required />
          <SelectField id="categoryId" label="Kategori" required disabled={optionsLoading || !options?.categories.length}>
            <option value="">Pilih kategori</option>
            {options?.categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
          </SelectField>
          <SelectField id="scoringType" label="Tipe penilaian" required>
            <option value="">Pilih tipe</option>
            <option value="head2head">Head-to-head</option>
            <option value="judged">Judged (penilaian juri)</option>
          </SelectField>
          <TextField id="maxQuota" label="Kuota maksimal (opsional)" type="number" min={1} step="1" />
          <TextField id="coverUrl" label="URL cover" required placeholder="https://..." />
          <TextField id="registrationUrl" label="URL pendaftaran (opsional)" type="url" placeholder="https://..." />
          <TextField id="guideUrl" label="URL panduan (opsional)" type="url" placeholder="https://..." />
          <TextAreaField id="description" label="Deskripsi" required />
        </>
      )
    }

    if (activeModule === 'stages') {
      return (
        <>
          <SelectField id="competitionId" label="Kompetisi" required disabled={optionsLoading || !options?.competitions.length}>
            <option value="">Pilih kompetisi</option>
            {options?.competitions.map((competition) => <option key={competition.id} value={competition.id}>{competition.title}</option>)}
          </SelectField>
          <TextField id="name" label="Nama stage" required placeholder="Contoh: Semifinal" />
          <TextField id="order" label="Urutan stage" type="number" min={1} step="1" required />
        </>
      )
    }

    if (activeModule === 'teams') {
      return (
        <>
          <SelectField id="competitionId" label="Kompetisi" required disabled={optionsLoading || !options?.competitions.length}>
            <option value="">Pilih kompetisi</option>
            {options?.competitions.map((competition) => <option key={competition.id} value={competition.id}>{competition.title}</option>)}
          </SelectField>
          <TextField id="teamName" label="Nama tim" required />
          <TextField id="institutionName" label="Sekolah / institusi (opsional)" />
          <TextField id="leaderPhone" label="Nomor telepon ketua" required />
          <TextField id="leaderEmail" label="Email ketua" type="email" required />
          <TextField id="logoUrl" label="URL logo (opsional)" type="url" placeholder="https://..." />
        </>
      )
    }

    if (activeModule === 'team-members') {
      return (
        <>
          <SelectField id="teamId" label="Tim" required disabled={optionsLoading || !options?.teams.length}>
            <option value="">Pilih tim</option>
            {options?.teams.map((team) => <option key={team.id} value={team.id}>{team.teamName}</option>)}
          </SelectField>
          <TextField id="memberName" label="Nama anggota" required />
          <TextField id="studentIdNumber" label="Nomor identitas mahasiswa/pelajar (opsional)" />
          <SelectField id="role" label="Peran anggota" required>
            <option value="">Pilih peran</option>
            <option value="leader">Ketua</option>
            <option value="core">Inti</option>
            <option value="substitute">Cadangan</option>
          </SelectField>
          <TextField id="idCardProofUrl" label="URL bukti kartu identitas (opsional)" type="url" placeholder="https://..." />
        </>
      )
    }

    return (
      <>
        <SelectField
          id="competitionId"
          label="Kompetisi head-to-head"
          required
          disabled={optionsLoading || !options?.competitions.some((competition) => competition.scoringType === 'head2head')}
          onChange={(event) => {
            setMatchCompetitionId(event.currentTarget.value)
            setMatchStageId('')
            setLeftTeamId('')
            setRightTeamId('')
          }}
          value={matchCompetitionId}
        >
          <option value="">Pilih kompetisi</option>
          {options?.competitions
            .filter((competition) => competition.scoringType === 'head2head')
            .map((competition) => <option key={competition.id} value={competition.id}>{competition.title}</option>)}
        </SelectField>
        <SelectField
          id="stageId"
          label="Stage"
          required
          disabled={!matchCompetitionId || matchStages.length === 0}
          onChange={(event) => setMatchStageId(event.currentTarget.value)}
          value={matchStageId}
        >
          <option value="">Pilih stage</option>
          {matchStages.map((stage) => <option key={stage.id} value={stage.id}>{stage.order}. {stage.name}</option>)}
        </SelectField>
        <SelectField
          id="leftTeamId"
          label="Tim kiri"
          required
          disabled={!matchCompetitionId || matchTeams.length === 0}
          onChange={(event) => setLeftTeamId(event.currentTarget.value)}
          value={leftTeamId}
        >
          <option value="">Pilih tim</option>
          {matchTeams.map((team) => <option key={team.id} value={team.id}>{team.teamName}</option>)}
        </SelectField>
        <SelectField
          id="rightTeamId"
          label="Tim kanan"
          required
          disabled={!matchCompetitionId || matchTeams.length < 2}
          onChange={(event) => setRightTeamId(event.currentTarget.value)}
          value={rightTeamId}
        >
          <option value="">Pilih tim</option>
          {matchTeams
            .filter((team) => team.id !== leftTeamId)
            .map((team) => <option key={team.id} value={team.id}>{team.teamName}</option>)}
        </SelectField>
        <TextField id="startTime" label="Waktu mulai" type="datetime-local" required />
        <TextField id="endTime" label="Waktu selesai" type="datetime-local" required />
        <TextField id="location" label="Lokasi pertandingan" required />
        <SelectField id="status" label="Status awal" required>
          <option value="">Gunakan status default API</option>
          <option value="scheduled">Terjadwal</option>
          <option value="ongoing">Sedang berlangsung</option>
          <option value="finished">Selesai</option>
          <option value="cancelled">Dibatalkan</option>
        </SelectField>
        <TextField id="leftScore" label="Skor awal tim kiri (opsional)" type="number" min={0} step="1" />
        <TextField id="rightScore" label="Skor awal tim kanan (opsional)" type="number" min={0} step="1" />
      </>
    )
  }

  return (
    <div className="mx-auto max-w-5xl">
      <p className="text-sm font-semibold text-lime-300">Pengelolaan kompetisi</p>
      <h2 className="mt-2 text-3xl font-bold">Data Lomba</h2>
      <p className="mt-3 max-w-3xl leading-7 text-slate-400">
        Tambahkan data CAKFEST ke API. Kategori dan kompetisi menjadi dasar; stage dan tim diperlukan
        sebelum pertandingan dapat dibuat.
      </p>

      <div className="mt-7 overflow-x-auto">
        <div aria-label="Jenis data" className="flex min-w-max gap-2" role="tablist">
          {modules.map((module) => (
            <button
              aria-selected={activeModule === module.id}
              className={`rounded-lg px-4 py-2.5 text-sm font-semibold transition ${
                activeModule === module.id
                  ? 'bg-lime-300 text-slate-950'
                  : 'border border-slate-700 text-slate-300 hover:border-slate-500 hover:text-white'
              }`}
              key={module.id}
              onClick={() => changeModule(module.id)}
              role="tab"
              type="button"
            >
              {module.label}
            </button>
          ))}
        </div>
      </div>

      <section aria-label={`Form ${activeTab.label}`} className="mt-5 rounded-2xl border border-slate-800 bg-slate-900/70 p-5 sm:p-7">
        <div className="mb-6">
          <h3 className="text-lg font-bold">Tambah {activeTab.label}</h3>
          <p className="mt-1 text-sm text-slate-400">{activeTab.description}</p>
        </div>

        {notice && (
          <p
            className={`mb-5 rounded-lg border px-4 py-3 text-sm ${
              notice.type === 'success'
                ? 'border-lime-300/30 bg-lime-300/10 text-lime-100'
                : 'border-red-400/30 bg-red-400/10 text-red-100'
            }`}
            role={notice.type === 'error' ? 'alert' : 'status'}
          >
            {notice.text}
          </p>
        )}

        {optionsError && activeModule !== 'categories' && (
          <p className="mb-5 rounded-lg border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-100" role="alert">
            Gagal memuat pilihan relasi: {optionsError}
          </p>
        )}

        {optionsLoading && activeModule !== 'categories' && (
          <p className="mb-5 text-xs text-slate-400" role="status">Memuat pilihan dari Cakfest API...</p>
        )}

        <form className="grid gap-5 sm:grid-cols-2" onSubmit={handleSubmit} ref={formRef}>
          {renderForm()}
          <div className="flex flex-wrap items-center gap-3 border-t border-slate-800 pt-5 sm:col-span-2">
            <button
              className="rounded-lg bg-[linear-gradient(110deg,#fd47d6_0%,#7c3aed_55%,#192271_100%)] px-5 py-3 text-sm font-extrabold text-white shadow-[0_4px_18px_rgba(253,71,214,.18)] transition hover:-translate-y-0.5 hover:shadow-[0_6px_22px_rgba(253,71,214,.28)] disabled:cursor-wait disabled:opacity-60"
              disabled={submitting || (activeModule !== 'categories' && (optionsLoading || Boolean(optionsError)))}
              type="submit"
            >
              {submitting ? 'Menyimpan...' : `Tambah ${activeTab.label}`}
            </button>
            <p className="text-xs text-slate-500">
              Data dikirim ke Cakfest API menggunakan POST dan Bearer token sesi CMS.
            </p>
          </div>
        </form>

        {activeModule !== 'categories' && !optionsLoading && !optionsError && options && (
          <p className="mt-5 border-t border-slate-800 pt-4 text-xs leading-5 text-slate-500">
            Pilihan yang tersedia: {options.competitions.length} kompetisi, {options.stages.length} stage,
            {' '}{options.teams.length} tim, dan {options.categories.length} kategori.
            {options.categories.length === 0 && activeModule === 'competitions'
              ? ' Tambahkan kategori lebih dulu.'
              : null}
            {options.competitions.length === 0 && ['stages', 'teams', 'matches'].includes(activeModule)
              ? ' Tambahkan kompetisi lebih dulu.'
              : null}
          </p>
        )}
      </section>
    </div>
  )
}
