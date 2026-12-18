import { requestCakfest } from '../../api/cakfestClient'

type JsonRecord = Record<string, unknown>

export type DashboardCompetition = {
  id: string
  title: string
  subtitle: string | null
  categoryName: string | null
  scoringType: string
}

export type DashboardTimeline = {
  id: string
  title: string
  startDate: string
  endDate: string
  location: string | null
}

export type DashboardMatch = {
  id: string
  competitionId: string
  stageId: string
  leftTeamId: string
  rightTeamId: string
  winnerTeamId: string | null
  startTime: string
  location: string
  status: string
  leftScore: number
  rightScore: number
  competitionTitle: string | null
  stageName: string | null
  leftTeamName: string | null
  rightTeamName: string | null
}

export type DashboardStage = {
  id: string
  name: string
  order: number
}

export type DashboardData = {
  competitions: DashboardCompetition[]
  timelines: DashboardTimeline[]
  competitionsCount: number
  timelinesCount: number
  matches: DashboardMatch[]
  matchesTotal: number
  teamCountsByCompetition: Record<string, number>
  upcomingMatches: DashboardMatch[]
}

export type MatchPageData = {
  matches: DashboardMatch[]
  matchesTotal: number
  page: number
  totalPages: number
}

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function requiredString(value: unknown, field: string): string {
  if (typeof value !== 'string') throw new Error(`Respons Cakfest API tidak memiliki field "${field}" yang valid.`)
  return value
}

function optionalString(value: unknown): string | null {
  return typeof value === 'string' ? value : null
}

function requiredNumber(value: unknown, field: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new Error(`Respons Cakfest API tidak memiliki field "${field}" yang valid.`)
  }
  return value
}

function optionalRelationName(value: unknown, field: string): string | null {
  if (!isRecord(value)) return null
  return optionalString(value[field])
}

function parseCompetition(value: unknown): DashboardCompetition {
  if (!isRecord(value)) throw new Error('Data kompetisi dari Cakfest API tidak valid.')
  return {
    id: requiredString(value.id, 'competition.id'),
    title: requiredString(value.title, 'competition.title'),
    subtitle: optionalString(value.subtitle),
    categoryName: optionalRelationName(value.category, 'name'),
    scoringType: requiredString(value.scoringType, 'competition.scoringType'),
  }
}

function parseTimeline(value: unknown): DashboardTimeline {
  if (!isRecord(value)) throw new Error('Data timeline dari Cakfest API tidak valid.')
  return {
    id: requiredString(value.id, 'timeline.id'),
    title: requiredString(value.title, 'timeline.title'),
    startDate: requiredString(value.startDate, 'timeline.startDate'),
    endDate: requiredString(value.endDate, 'timeline.endDate'),
    location: optionalString(value.location),
  }
}

function parseMatch(value: unknown): DashboardMatch {
  if (!isRecord(value)) throw new Error('Data pertandingan dari Cakfest API tidak valid.')
  return {
    id: requiredString(value.id, 'match.id'),
    competitionId: requiredString(value.competitionId, 'match.competitionId'),
    stageId: requiredString(value.stageId, 'match.stageId'),
    leftTeamId: requiredString(value.leftTeamId, 'match.leftTeamId'),
    rightTeamId: requiredString(value.rightTeamId, 'match.rightTeamId'),
    winnerTeamId: optionalString(value.winnerTeamId),
    startTime: requiredString(value.startTime, 'match.startTime'),
    location: requiredString(value.location, 'match.location'),
    status: requiredString(value.status, 'match.status'),
    leftScore: requiredNumber(value.leftScore, 'match.leftScore'),
    rightScore: requiredNumber(value.rightScore, 'match.rightScore'),
    competitionTitle: optionalRelationName(value.competition, 'title'),
    stageName: optionalRelationName(value.stage, 'name'),
    leftTeamName: optionalRelationName(value.leftTeam, 'teamName'),
    rightTeamName: optionalRelationName(value.rightTeam, 'teamName'),
  }
}

function parseStage(value: unknown): DashboardStage {
  if (!isRecord(value)) throw new Error('Data stage dari Cakfest API tidak valid.')
  return {
    id: requiredString(value.id, 'stage.id'),
    name: requiredString(value.name, 'stage.name'),
    order: requiredNumber(value.order, 'stage.order'),
  }
}

function parseLanding(data: JsonRecord) {
  if (!Array.isArray(data.competitions) || !Array.isArray(data.timelines) || !isRecord(data.metadata)) {
    throw new Error('Data landing page dari Cakfest API tidak lengkap.')
  }

  return {
    competitions: data.competitions.map(parseCompetition),
    timelines: data.timelines.map(parseTimeline),
    competitionsCount: requiredNumber(data.metadata.competitionsCount, 'metadata.competitionsCount'),
    timelinesCount: requiredNumber(data.metadata.timelinesCount, 'metadata.timelinesCount'),
  }
}

function parseMatches(data: JsonRecord) {
  if (!Array.isArray(data.matches) || !isRecord(data.pagination)) {
    throw new Error('Data pertandingan dari Cakfest API tidak lengkap.')
  }

  return {
    matches: data.matches.map(parseMatch),
    matchesTotal: requiredNumber(data.pagination.total, 'pagination.total'),
    page: requiredNumber(data.pagination.page, 'pagination.page'),
    totalPages: requiredNumber(data.pagination.totalPages, 'pagination.totalPages'),
  }
}

function parseTeamPage(data: unknown): { competitionIds: string[]; totalPages: number } {
  if (!isRecord(data) || !Array.isArray(data.teams) || !isRecord(data.pagination)) {
    throw new Error('Data tim dari Cakfest API tidak lengkap.')
  }

  return {
    competitionIds: data.teams.map((team: unknown) => {
      if (!isRecord(team)) throw new Error('Data tim dari Cakfest API tidak valid.')
      return requiredString(team.competitionId, 'team.competitionId')
    }),
    totalPages: requiredNumber(data.pagination.totalPages, 'pagination.totalPages'),
  }
}

async function fetchTeamCountsByCompetition(signal: AbortSignal): Promise<Record<string, number>> {
  const counts: Record<string, number> = {}

  for (let page = 1; ; page += 1) {
    const data = await requestCakfest(`/teams?page=${page}&limit=100`, { signal })
    const teamPage = parseTeamPage(data)

    for (const competitionId of teamPage.competitionIds) {
      counts[competitionId] = (counts[competitionId] ?? 0) + 1
    }

    if (page >= teamPage.totalPages) break
  }

  return counts
}

async function fetchUpcomingMatches(signal: AbortSignal): Promise<DashboardMatch[]> {
  const matches: DashboardMatch[] = []

  for (let page = 1; ; page += 1) {
    const data = await requestCakfest(`/matches?status=scheduled&page=${page}&limit=100`, { signal })
    if (!isRecord(data)) throw new Error('Data pertandingan dari Cakfest API tidak lengkap.')

    const matchPage = parseMatches(data)
    matches.push(...matchPage.matches)
    if (page >= matchPage.totalPages) break
  }

  const now = Date.now()
  return matches
    .filter((match) => {
      const startTime = Date.parse(match.startTime)
      return Number.isFinite(startTime) && startTime >= now
    })
    .sort((a, b) => Date.parse(a.startTime) - Date.parse(b.startTime))
    .slice(0, 5)
}

export async function fetchCompetitions(signal: AbortSignal) {
  const data = await requestCakfest('/competitions?page=1&limit=100', { signal })
  if (!isRecord(data) || !Array.isArray(data.competitions) || !isRecord(data.pagination)) {
    throw new Error('Data kompetisi dari Cakfest API tidak lengkap.')
  }
  return {
    competitions: data.competitions.map(parseCompetition),
    total: requiredNumber(data.pagination.total, 'pagination.total'),
  }
}

export async function fetchBracketData(competitionId: string, signal: AbortSignal) {
  const params = new URLSearchParams({
    page: '1',
    limit: '100',
    competitionId,
  })
  const [stagesData, matchesData] = await Promise.all([
    requestCakfest(`/stages?${params}`, { signal }),
    requestCakfest(`/matches?${params}`, { signal }),
  ])

  if (!isRecord(stagesData) || !Array.isArray(stagesData.stages)) {
    throw new Error('Data stage dari Cakfest API tidak lengkap.')
  }
  if (!isRecord(matchesData)) throw new Error('Data pertandingan dari Cakfest API tidak lengkap.')

  return {
    stages: stagesData.stages.map(parseStage).sort((a, b) => a.order - b.order),
    ...parseMatches(matchesData),
  }
}

export async function fetchScoreboardPage(
  signal: AbortSignal,
  page: number,
): Promise<MatchPageData> {
  const matchesData = await requestCakfest(`/matches?page=${page}&limit=100`, { signal })
  if (!isRecord(matchesData)) throw new Error('Data pertandingan dari Cakfest API tidak lengkap.')
  return parseMatches(matchesData)
}

export async function fetchDashboardData(signal: AbortSignal): Promise<DashboardData> {
  const [landingData, matchesData, teamCountsByCompetition, upcomingMatches] = await Promise.all([
    requestCakfest('/landing', { signal }),
    requestCakfest('/matches?page=1&limit=100', { signal }),
    fetchTeamCountsByCompetition(signal),
    fetchUpcomingMatches(signal),
  ])

  if (!isRecord(landingData) || !isRecord(matchesData)) {
    throw new Error('Format data Cakfest API tidak sesuai dokumentasi.')
  }

  return {
    ...parseLanding(landingData),
    ...parseMatches(matchesData),
    teamCountsByCompetition,
    upcomingMatches,
  }
}
