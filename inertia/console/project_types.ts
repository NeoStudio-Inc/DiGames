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

export type ProjectDistribution = 'free' | 'paid'

export type PublicProject = {
  distribution: ProjectDistribution
  priceUah: number
  discountPercent: number
  discountEndsAt: string | null
  activeDiscountPercent: number
  finalPriceUah: number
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

export type UserReviewStatus = 'approved' | 'pending' | 'rejected' | 'removed'

export type UserReview = {
  id: number
  rating: number
  body: string
  status: UserReviewStatus
  reply: string | null
  repliedAt: string | null
  authorName: string | null
  authorProfile: string | null
  createdAt: string
  updatedAt: string
}

export type UserReviewForDeveloper = UserReview

export type ModerationUserReview = {
  id: number
  projectId: number
  projectName: string | null
  rating: number
  body: string
  status: UserReviewStatus
  reply: string | null
  authorName: string | null
  authorEmail: string
  createdAt: string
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

export const reviewStatusLabels: Record<UserReviewStatus, string> = {
  approved: 'Схвалено',
  pending: 'На перевірці',
  rejected: 'Відхилено',
  removed: 'Видалено',
}

export const kindLabels = { game: 'Гра', app: 'Застосунок' }
export const distributionLabels: Record<ProjectDistribution, string> = {
  free: 'Безкоштовна',
  paid: 'Платна',
}
export const inProgress = 'В розробці'
