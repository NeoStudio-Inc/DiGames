/* eslint-disable prettier/prettier */
import type { routes } from './index.ts'

export interface ApiDefinition {
  home: typeof routes['home']
  storefront: {
    games: typeof routes['storefront.games']
    apps: typeof routes['storefront.apps']
    catalog: typeof routes['storefront.catalog']
    sales: typeof routes['storefront.sales']
    collections: typeof routes['storefront.collections']
    news: typeof routes['storefront.news']
    library: typeof routes['storefront.library']
    favorites: typeof routes['storefront.favorites']
    purchases: typeof routes['storefront.purchases']
    subscriptions: typeof routes['storefront.subscriptions']
    cart: typeof routes['storefront.cart']
    profile: typeof routes['storefront.profile']
    support: typeof routes['storefront.support']
    project: typeof routes['storefront.project']
  }
  developers: typeof routes['developers']
  newAccount: {
    create: typeof routes['new_account.create']
    store: typeof routes['new_account.store']
  }
  session: {
    create: typeof routes['session.create']
    store: typeof routes['session.store']
    destroy: typeof routes['session.destroy']
  }
  developerConsole: {
    home: typeof routes['developer_console.home']
    create: typeof routes['developer_console.create']
    project: typeof routes['developer_console.project']
    projectSection: typeof routes['developer_console.project_section']
    section: typeof routes['developer_console.section']
    store: typeof routes['developer_console.store']
    update: typeof routes['developer_console.update']
    transition: typeof routes['developer_console.transition']
  }
  moderation: {
    projects: typeof routes['moderation.projects']
    review: typeof routes['moderation.review']
    decide: typeof routes['moderation.decide']
  }
}
