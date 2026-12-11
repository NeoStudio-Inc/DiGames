import { Link } from '@adonisjs/inertia/react'
import { usePage } from '@inertiajs/react'
import {
  Activity,
  Bell,
  BookOpen,
  Box,
  ChartNoAxesCombined,
  Code2,
  CreditCard,
  Database,
  Headphones,
  Images,
  KeyRound,
  Layers3,
  LayoutDashboard,
  MessageSquare,
  Monitor,
  Settings,
  Shield,
  ShoppingBag,
  Star,
  Tag,
  Upload,
  Users,
  Webhook,
} from 'lucide-react'
import { ActionLink } from '~/console/action_link'
import { ConsoleShell, type ConsoleMenu } from '~/console/layout'
import { globalNav, projectNav, root } from '~/console/model'
import { ProjectMedia } from '~/console/project_media'
import {
  ProjectEditor,
  CreateProject,
  ProjectList,
  ProjectPublication,
  ProjectSummary,
  projectHref,
  type ProjectCatalogOptions,
} from '~/console/project_ui'
import { ProjectReviews } from '~/console/project_reviews'
import {
  LicenseKeys,
  OAuthClients,
  type LicenseKey,
  type OAuthClient,
} from '~/console/identity_tools'
import {
  ProjectLicenses,
  ProjectUsers,
  type ConsoleLicensesPayload,
  type ConsoleProjectUsersPayload,
} from '~/console/project_audience'
import { ProjectAnalytics, type ProjectAnalyticsPayload } from '~/console/project_analytics'
import { ProjectReleases } from '~/console/project_releases'
import type { ConsoleRelease } from '~/console/release_types'
import {
  inProgress,
  type Project,
  type Review,
  type UserReviewForDeveloper,
} from '~/console/project_types'
import { Empty, Heading } from '~/console/ui'

const icons = {
  overview: LayoutDashboard,
  projects: Layers3,
  bell: Bell,
  team: Users,
  payments: CreditCard,
  docs: BookOpen,
  support: Headphones,
  settings: Settings,
  publish: Upload,
  media: Images,
  versions: Activity,
  products: Box,
  orders: ShoppingBag,
  tag: Tag,
  key: KeyRound,
  devices: Monitor,
  shield: Shield,
  code: Code2,
  database: Database,
  webhook: Webhook,
  chart: ChartNoAxesCombined,
  reviews: Star,
  discussions: MessageSquare,
}

type Props = {
  projects: Project[]
  project: Project | null
  catalog: ProjectCatalogOptions | null
  reviews: Review[]
  canRepublish: boolean
  canModerate: boolean
  userReviews: UserReviewForDeveloper[]
  releases: ConsoleRelease[]
  oauthClients: OAuthClient[]
  licenseKeys: LicenseKey[]
  canGenerateKeys: boolean
  projectLicenses: ConsoleLicensesPayload | null
  projectUsers: ConsoleProjectUsersPayload | null
  projectAnalytics: ProjectAnalyticsPayload | null
}
const globalSections = ['', 'projects', 'docs']
const projectSections = [
  '',
  'store',
  'media',
  'publication',
  'reviews',
  'versions',
  'dgames-id',
  'license-keys',
  'users',
  'licenses',
  'analytics',
  'analytics/sales',
  'analytics/audience',
]

export default function DeveloperConsole({
  projects,
  project,
  catalog,
  reviews,
  canModerate,
  canRepublish,
  userReviews,
  releases,
  oauthClients,
  licenseKeys,
  canGenerateKeys,
  projectLicenses,
  projectUsers,
  projectAnalytics,
}: Props) {
  const { url } = usePage()
  const path = url.split('?')[0].replace(/\/$/, '')
  const parts = path.slice(root.length).split('/').filter(Boolean)
  const creating = parts[0] === 'projects' && parts[1] === 'create'
  const hasProjectPath = parts[0] === 'projects' && !!parts[1] && !creating
  const section = hasProjectPath ? parts.slice(2).join('/') : parts.join('/')
  const menu: ConsoleMenu[] = project
    ? projectNav.map(([name, groupIcon, children]) => {
        const GroupIcon = icons[groupIcon]
        return {
          name,
          icon: <GroupIcon size={17} aria-hidden />,
          children: children.map(([key, label, icon]) => {
            const Icon = icons[icon]
            return {
              path: projectHref(project.id, key),
              name: label,
              icon: <Icon size={16} aria-hidden />,
              unavailable: !projectSections.includes(key),
            }
          }),
        }
      })
    : globalNav.map(([key, name, icon]) => {
        const Icon = icons[icon]
        return {
          path: key ? root + '/' + key : root,
          name,
          icon: <Icon size={17} />,
          unavailable: !globalSections.includes(key),
        }
      })
  if (canModerate)
    menu.push({ path: '/moderation/projects', name: 'Модерація', icon: <Shield size={17} /> })
  const title = creating
    ? 'Створити проєкт'
    : menu
        .flatMap((item) => ('children' in item ? item.children : [item]))
        .find((item) => item.path === path)?.name || 'Кабінет'

  function content() {
    if (creating) return <CreateProject />
    if (hasProjectPath && !project)
      return (
        <Empty title="Проєкт не знайдено">
          <ActionLink href={root + '/projects'}>Мої проєкти</ActionLink>
        </Empty>
      )
    if (project) {
      if (!section) return <ProjectSummary project={project} />
      if (section === 'store' && catalog)
        return (
          <ProjectEditor
            key={`${project.id}-${project.version}`}
            project={project}
            options={catalog}
          />
        )
      if (section === 'media') return <ProjectMedia project={project} />
      if (section === 'versions') return <ProjectReleases project={project} releases={releases} />
      if (section === 'dgames-id')
        return <OAuthClients projectId={project.id} clients={oauthClients} />
      if (section === 'license-keys')
        return (
          <LicenseKeys
            projectId={project.id}
            keys={licenseKeys}
            canGenerate={canGenerateKeys}
            distribution={project.distribution}
          />
        )
      if (section === 'licenses' && projectLicenses)
        return <ProjectLicenses projectId={project.id} data={projectLicenses} />
      if (section === 'users' && projectUsers)
        return <ProjectUsers projectId={project.id} data={projectUsers} />
      if (
        (section === 'analytics' ||
          section === 'analytics/sales' ||
          section === 'analytics/audience') &&
        projectAnalytics
      )
        return <ProjectAnalytics project={project} data={projectAnalytics} section={section} />
      if (section === 'reviews')
        return <ProjectReviews projectId={project.id} reviews={userReviews} />
      if (section === 'publication')
        return (
          <ProjectPublication
            key={project.version}
            project={project}
            reviews={reviews}
            canRepublish={canRepublish}
          />
        )
    } else {
      if (!section || section === 'projects')
        return <ProjectList projects={projects} overview={!section} />
      if (section === 'docs')
        return (
          <>
            <Heading title="SDK для розробників" subtitle="PHP та Node.js" />
            <ActionLink href="/developers#sdk">Відкрити завантаження та документацію</ActionLink>
          </>
        )
    }
    return (
      <Empty title={inProgress}>
        <ActionLink href={project ? projectHref(project.id) : root}>До огляду</ActionLink>
      </Empty>
    )
  }

  return (
    <ConsoleShell
      title={title}
      menu={menu}
      breadcrumbs={[
        ...(project ? [{ title: <Link href={projectHref(project.id)}>{project.name}</Link> }] : []),
        ...(section || creating ? [{ title }] : []),
      ]}
      workspace={{
        value: project ? projectHref(project.id) : root + '/projects',
        options: [
          { value: root + '/projects', label: 'Усі проєкти' },
          ...projects.map((item) => ({ value: projectHref(item.id), label: item.name })),
        ],
      }}
    >
      {content()}
    </ConsoleShell>
  )
}
