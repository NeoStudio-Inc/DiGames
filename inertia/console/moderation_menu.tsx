import { ClipboardList, Flag, History, KeyRound, PackageCheck, Shield } from 'lucide-react'
import { root } from './model'
import type { ConsoleMenu } from './layout'

export const moderationMenu: ConsoleMenu[] = [
  { path: '/moderation/projects', name: 'Черга модерації', icon: <Shield size={17} /> },
  { path: '/moderation/projects/history', name: 'Історія модерації', icon: <History size={17} /> },
  { path: '/moderation/reports', name: 'Скарги користувачів', icon: <Flag size={17} /> },
  { path: '/moderation/releases', name: 'Модерація релізів', icon: <PackageCheck size={17} /> },
  {
    path: '/moderation/license-revocations',
    name: 'Відкликання ліцензій',
    icon: <KeyRound size={17} />,
  },
  { path: root, name: 'Кабінет розробника', icon: <ClipboardList size={17} /> },
]
