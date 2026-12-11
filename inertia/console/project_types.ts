export type ProjectMetadata = {
  summary: string
  description: string
  studio: string
  category: string
  genres: string[]
  platforms: string[]
  languages: string[]
  ageRating: string | null
  website: string | null
  supportEmail: string | null
  iconUrl: string | null
  coverUrl: string | null
  bannerUrl: string | null
  screenshotUrls: string[]
  trailerUrl: string | null
}

export type PublicProject = {
  name: string
  slug: string
  kind: 'game' | 'app'
  metadata: Omit<ProjectMetadata, 'supportEmail'>
}

export type ProjectStatus = 'draft' | 'pending' | 'changes_requested' | 'rejected' | 'published'

export type Project = Omit<PublicProject, 'metadata'> & {
  id: number
  status: ProjectStatus
  version: number
  updatedAt: string
  publishedAt: string | null
  publishedSlug: string | null
  hasUnpublishedChanges: boolean
  metadata: ProjectMetadata
}

export type ReviewStatus = 'pending' | 'approved' | 'changes_requested' | 'rejected' | 'withdrawn'
export type Review = {
  id: number
  status: ReviewStatus
  reason: string | null
  createdAt: string
  decidedAt: string | null
}
export type ModerationReview = Review & {
  projectId: number
  snapshot: Pick<Project, 'name' | 'slug' | 'kind' | 'metadata'>
  owner: string
  reviewer: string | null
  ownProject: boolean
  isUpdate: boolean
  publishedSlug: string | null
}

export const statusLabels = {
  draft: 'Чернетка',
  pending: 'На модерації',
  changes_requested: 'Потрібні правки',
  rejected: 'Відхилено',
  published: 'Опубліковано',
  approved: 'Схвалено',
  withdrawn: 'Відкликано',
} as const

export const kindLabels = { game: 'Гра', app: 'Застосунок' }
export const inProgress = 'В розробці'
