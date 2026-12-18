import { requestCakfest } from '../../api/cakfestClient'

type JsonRecord = Record<string, unknown>

export type FormModule =
  | 'categories'
  | 'competitions'
  | 'stages'
  | 'teams'
  | 'team-members'
  | 'matches'

export type CategoryOption = { id: string; name: string }
export type CompetitionOption = { id: string; title: string; scoringType: string }
export type StageOption = { id: string; competitionId: string; name: string; order: number }
export type TeamOption = { id: string; competitionId: string; teamName: string }

export type ManagementOptions = {
  categories: CategoryOption[]
  competitions: CompetitionOption[]
  stages: StageOption[]
  teams: TeamOption[]
}

export type CreateBody = Record<string, string | number | null>

const createPaths: Record<FormModule, string> = {
  categories: '/categories',
  competitions: '/competitions',
  stages: '/stages',
  teams: '/teams',
  'team-members': '/team-members',
  matches: '/matches',
}

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function requiredString(value: unknown, field: string): string {
  if (typeof value !== 'string') throw new Error(`Data API tidak memiliki field "${field}" yang valid.`)
  return value
}

function requiredNumber(value: unknown, field: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new Error(`Data API tidak memiliki field "${field}" yang valid.`)
  }
  return value
}

function parseCategory(value: unknown): CategoryOption {
  if (!isRecord(value)) throw new Error('Data kategori dari API tidak valid.')
  return { id: requiredString(value.id, 'category.id'), name: requiredString(value.name, 'category.name') }
}

function parseCompetition(value: unknown): CompetitionOption {
  if (!isRecord(value)) throw new Error('Data kompetisi dari API tidak valid.')
  return {
    id: requiredString(value.id, 'competition.id'),
    title: requiredString(value.title, 'competition.title'),
    scoringType: requiredString(value.scoringType, 'competition.scoringType'),
  }
}

function parseStage(value: unknown): StageOption {
  if (!isRecord(value)) throw new Error('Data stage dari API tidak valid.')
  return {
    id: requiredString(value.id, 'stage.id'),
    competitionId: requiredString(value.competitionId, 'stage.competitionId'),
    name: requiredString(value.name, 'stage.name'),
    order: requiredNumber(value.order, 'stage.order'),
  }
}

function parseTeam(value: unknown): TeamOption {
  if (!isRecord(value)) throw new Error('Data tim dari API tidak valid.')
  return {
    id: requiredString(value.id, 'team.id'),
    competitionId: requiredString(value.competitionId, 'team.competitionId'),
    teamName: requiredString(value.teamName, 'team.teamName'),
  }
}

function readPageItems(data: unknown, key: string): unknown[] {
  if (!isRecord(data) || !Array.isArray(data[key])) {
    throw new Error(`Format daftar "${key}" dari Cakfest API tidak sesuai dokumentasi.`)
  }
  return data[key]
}

export async function fetchManagementOptions(
  signal: AbortSignal,
  accessToken?: string | null,
): Promise<ManagementOptions> {
  const [categoriesData, competitionsData, stagesData, teamsData] = await Promise.all([
    requestCakfest('/categories', { signal, accessToken }),
    requestCakfest('/competitions?page=1&limit=100', { signal, accessToken }),
    requestCakfest('/stages?page=1&limit=100', { signal, accessToken }),
    requestCakfest('/teams?page=1&limit=100', { signal, accessToken }),
  ])

  if (!Array.isArray(categoriesData)) {
    throw new Error('Format daftar kategori dari Cakfest API tidak sesuai dokumentasi.')
  }

  return {
    categories: categoriesData.map(parseCategory),
    competitions: readPageItems(competitionsData, 'competitions').map(parseCompetition),
    stages: readPageItems(stagesData, 'stages').map(parseStage),
    teams: readPageItems(teamsData, 'teams').map(parseTeam),
  }
}

export async function createCakfestRecord(
  module: FormModule,
  body: CreateBody,
  accessToken: string | null,
): Promise<void> {
  await requestCakfest(createPaths[module], {
    method: 'POST',
    body,
    accessToken,
  })
}
