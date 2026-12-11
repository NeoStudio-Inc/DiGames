import '@adonisjs/inertia/types'

import type React from 'react'
import type { Prettify } from '@adonisjs/core/types/common'

type ExtractProps<T> =
  T extends React.FC<infer Props>
    ? Prettify<Omit<Props, 'children'>>
    : T extends React.Component<infer Props>
      ? Prettify<Omit<Props, 'children'>>
      : never

declare module '@adonisjs/inertia/types' {
  export interface InertiaPages {
    'account': ExtractProps<(typeof import('../../inertia/pages/account.tsx'))['default']>
    'auth/login': ExtractProps<(typeof import('../../inertia/pages/auth/login.tsx'))['default']>
    'auth/signup': ExtractProps<(typeof import('../../inertia/pages/auth/signup.tsx'))['default']>
    'developer_console': ExtractProps<(typeof import('../../inertia/pages/developer_console.tsx'))['default']>
    'developers': ExtractProps<(typeof import('../../inertia/pages/developers.tsx'))['default']>
    'errors/forbidden': ExtractProps<(typeof import('../../inertia/pages/errors/forbidden.tsx'))['default']>
    'errors/not_found': ExtractProps<(typeof import('../../inertia/pages/errors/not_found.tsx'))['default']>
    'errors/server_error': ExtractProps<(typeof import('../../inertia/pages/errors/server_error.tsx'))['default']>
    'home': ExtractProps<(typeof import('../../inertia/pages/home.tsx'))['default']>
    'license_revocation_detail': ExtractProps<(typeof import('../../inertia/pages/license_revocation_detail.tsx'))['default']>
    'license_revocations': ExtractProps<(typeof import('../../inertia/pages/license_revocations.tsx'))['default']>
    'moderation_releases': ExtractProps<(typeof import('../../inertia/pages/moderation_releases.tsx'))['default']>
    'moderation_reports': ExtractProps<(typeof import('../../inertia/pages/moderation_reports.tsx'))['default']>
    'oidc_connections': ExtractProps<(typeof import('../../inertia/pages/oidc_connections.tsx'))['default']>
    'oidc_consent': ExtractProps<(typeof import('../../inertia/pages/oidc_consent.tsx'))['default']>
    'oidc_docs': ExtractProps<(typeof import('../../inertia/pages/oidc_docs.tsx'))['default']>
    'project_moderation': ExtractProps<(typeof import('../../inertia/pages/project_moderation.tsx'))['default']>
  }
}
