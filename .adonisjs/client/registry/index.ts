/* eslint-disable prettier/prettier */
import type { AdonisEndpoint } from '@tuyau/core/types'
import type { Registry } from './schema.d.ts'
import type { ApiDefinition } from './tree.d.ts'

export type { Route, Path } from './schema.d.ts'

const placeholder: any = {}

const routes = {
  'home': {
    methods: ["GET","HEAD"],
    pattern: '/',
    tokens: [[0,"/"]],
    types: placeholder as Registry['home']['types'],
  },
  'storefront.games': {
    methods: ["GET","HEAD"],
    pattern: '/games',
    tokens: [[0,"games"]],
    types: placeholder as Registry['storefront.games']['types'],
  },
  'storefront.apps': {
    methods: ["GET","HEAD"],
    pattern: '/apps',
    tokens: [[0,"apps"]],
    types: placeholder as Registry['storefront.apps']['types'],
  },
  'storefront.catalog': {
    methods: ["GET","HEAD"],
    pattern: '/catalog',
    tokens: [[0,"catalog"]],
    types: placeholder as Registry['storefront.catalog']['types'],
  },
  'storefront.sales': {
    methods: ["GET","HEAD"],
    pattern: '/sales',
    tokens: [[0,"sales"]],
    types: placeholder as Registry['storefront.sales']['types'],
  },
  'storefront.collections': {
    methods: ["GET","HEAD"],
    pattern: '/collections',
    tokens: [[0,"collections"]],
    types: placeholder as Registry['storefront.collections']['types'],
  },
  'storefront.news': {
    methods: ["GET","HEAD"],
    pattern: '/news',
    tokens: [[0,"news"]],
    types: placeholder as Registry['storefront.news']['types'],
  },
  'storefront.library': {
    methods: ["GET","HEAD"],
    pattern: '/library',
    tokens: [[0,"library"]],
    types: placeholder as Registry['storefront.library']['types'],
  },
  'storefront.favorites': {
    methods: ["GET","HEAD"],
    pattern: '/favorites',
    tokens: [[0,"favorites"]],
    types: placeholder as Registry['storefront.favorites']['types'],
  },
  'storefront.purchases': {
    methods: ["GET","HEAD"],
    pattern: '/purchases',
    tokens: [[0,"purchases"]],
    types: placeholder as Registry['storefront.purchases']['types'],
  },
  'storefront.subscriptions': {
    methods: ["GET","HEAD"],
    pattern: '/subscriptions',
    tokens: [[0,"subscriptions"]],
    types: placeholder as Registry['storefront.subscriptions']['types'],
  },
  'storefront.cart': {
    methods: ["GET","HEAD"],
    pattern: '/cart',
    tokens: [[0,"cart"]],
    types: placeholder as Registry['storefront.cart']['types'],
  },
  'storefront.profile': {
    methods: ["GET","HEAD"],
    pattern: '/profile',
    tokens: [[0,"profile"]],
    types: placeholder as Registry['storefront.profile']['types'],
  },
  'storefront.support': {
    methods: ["GET","HEAD"],
    pattern: '/support',
    tokens: [[0,"support"]],
    types: placeholder as Registry['storefront.support']['types'],
  },
  'storefront.project': {
    methods: ["GET","HEAD"],
    pattern: '/catalog/:project',
    tokens: [[0,"catalog"],[1,"project"]],
    types: placeholder as Registry['storefront.project']['types'],
  },
  'developers': {
    methods: ["GET","HEAD"],
    pattern: '/developers',
    tokens: [[0,"developers"]],
    types: placeholder as Registry['developers']['types'],
  },
  'new_account.create': {
    methods: ["GET","HEAD"],
    pattern: '/signup',
    tokens: [[0,"signup"]],
    types: placeholder as Registry['new_account.create']['types'],
  },
  'new_account.store': {
    methods: ["POST"],
    pattern: '/signup',
    tokens: [[0,"signup"]],
    types: placeholder as Registry['new_account.store']['types'],
  },
  'session.create': {
    methods: ["GET","HEAD"],
    pattern: '/login',
    tokens: [[0,"login"]],
    types: placeholder as Registry['session.create']['types'],
  },
  'session.store': {
    methods: ["POST"],
    pattern: '/login',
    tokens: [[0,"login"]],
    types: placeholder as Registry['session.store']['types'],
  },
  'developer_console.home': {
    methods: ["GET","HEAD"],
    pattern: '/developers/console',
    tokens: [[0,"developers"],[0,"console"]],
    types: placeholder as Registry['developer_console.home']['types'],
  },
  'developer_console.create': {
    methods: ["GET","HEAD"],
    pattern: '/developers/console/projects/create',
    tokens: [[0,"developers"],[0,"console"],[0,"projects"],[0,"create"]],
    types: placeholder as Registry['developer_console.create']['types'],
  },
  'developer_console.project': {
    methods: ["GET","HEAD"],
    pattern: '/developers/console/projects/:id',
    tokens: [[0,"developers"],[0,"console"],[0,"projects"],[1,"id"]],
    types: placeholder as Registry['developer_console.project']['types'],
  },
  'developer_console.project_section': {
    methods: ["GET","HEAD"],
    pattern: '/developers/console/projects/:id/*',
    tokens: [[0,"developers"],[0,"console"],[0,"projects"],[1,"id"],[2,"*"]],
    types: placeholder as Registry['developer_console.project_section']['types'],
  },
  'developer_console.section': {
    methods: ["GET","HEAD"],
    pattern: '/developers/console/*',
    tokens: [[0,"developers"],[0,"console"],[2,"*"]],
    types: placeholder as Registry['developer_console.section']['types'],
  },
  'developer_console.store': {
    methods: ["POST"],
    pattern: '/developers/console/projects',
    tokens: [[0,"developers"],[0,"console"],[0,"projects"]],
    types: placeholder as Registry['developer_console.store']['types'],
  },
  'developer_console.update': {
    methods: ["PATCH"],
    pattern: '/developers/console/projects/:id',
    tokens: [[0,"developers"],[0,"console"],[0,"projects"],[1,"id"]],
    types: placeholder as Registry['developer_console.update']['types'],
  },
  'developer_console.transition': {
    methods: ["POST"],
    pattern: '/developers/console/projects/:id/publication',
    tokens: [[0,"developers"],[0,"console"],[0,"projects"],[1,"id"],[0,"publication"]],
    types: placeholder as Registry['developer_console.transition']['types'],
  },
  'moderation.projects': {
    methods: ["GET","HEAD"],
    pattern: '/moderation/projects',
    tokens: [[0,"moderation"],[0,"projects"]],
    types: placeholder as Registry['moderation.projects']['types'],
  },
  'moderation.review': {
    methods: ["GET","HEAD"],
    pattern: '/moderation/projects/:reviewId',
    tokens: [[0,"moderation"],[0,"projects"],[1,"reviewId"]],
    types: placeholder as Registry['moderation.review']['types'],
  },
  'moderation.decide': {
    methods: ["POST"],
    pattern: '/moderation/projects/:reviewId/decision',
    tokens: [[0,"moderation"],[0,"projects"],[1,"reviewId"],[0,"decision"]],
    types: placeholder as Registry['moderation.decide']['types'],
  },
  'session.destroy': {
    methods: ["POST"],
    pattern: '/logout',
    tokens: [[0,"logout"]],
    types: placeholder as Registry['session.destroy']['types'],
  },
} as const satisfies Record<string, AdonisEndpoint>

export { routes }

export const registry = {
  routes,
  $tree: {} as ApiDefinition,
}

declare module '@tuyau/core/types' {
  export interface UserRegistry {
    routes: typeof routes
    $tree: ApiDefinition
  }
}
