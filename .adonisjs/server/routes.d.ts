import '@adonisjs/core/types/http'

type ParamValue = string | number | bigint | boolean

export type ScannedRoutes = {
  ALL: {
    'home': { paramsTuple?: []; params?: {} }
    'storefront.games': { paramsTuple?: []; params?: {} }
    'storefront.apps': { paramsTuple?: []; params?: {} }
    'storefront.catalog': { paramsTuple?: []; params?: {} }
    'storefront.sales': { paramsTuple?: []; params?: {} }
    'storefront.collections': { paramsTuple?: []; params?: {} }
    'storefront.news': { paramsTuple?: []; params?: {} }
    'storefront.library': { paramsTuple?: []; params?: {} }
    'storefront.favorites': { paramsTuple?: []; params?: {} }
    'storefront.purchases': { paramsTuple?: []; params?: {} }
    'storefront.subscriptions': { paramsTuple?: []; params?: {} }
    'storefront.cart': { paramsTuple?: []; params?: {} }
    'storefront.profile': { paramsTuple?: []; params?: {} }
    'storefront.support': { paramsTuple?: []; params?: {} }
    'storefront.project': { paramsTuple: [ParamValue]; params: {'project': ParamValue} }
    'developers': { paramsTuple?: []; params?: {} }
    'new_account.create': { paramsTuple?: []; params?: {} }
    'new_account.store': { paramsTuple?: []; params?: {} }
    'session.create': { paramsTuple?: []; params?: {} }
    'session.store': { paramsTuple?: []; params?: {} }
    'dashboard': { paramsTuple?: []; params?: {} }
    'session.destroy': { paramsTuple?: []; params?: {} }
  }
  GET: {
    'home': { paramsTuple?: []; params?: {} }
    'storefront.games': { paramsTuple?: []; params?: {} }
    'storefront.apps': { paramsTuple?: []; params?: {} }
    'storefront.catalog': { paramsTuple?: []; params?: {} }
    'storefront.sales': { paramsTuple?: []; params?: {} }
    'storefront.collections': { paramsTuple?: []; params?: {} }
    'storefront.news': { paramsTuple?: []; params?: {} }
    'storefront.library': { paramsTuple?: []; params?: {} }
    'storefront.favorites': { paramsTuple?: []; params?: {} }
    'storefront.purchases': { paramsTuple?: []; params?: {} }
    'storefront.subscriptions': { paramsTuple?: []; params?: {} }
    'storefront.cart': { paramsTuple?: []; params?: {} }
    'storefront.profile': { paramsTuple?: []; params?: {} }
    'storefront.support': { paramsTuple?: []; params?: {} }
    'storefront.project': { paramsTuple: [ParamValue]; params: {'project': ParamValue} }
    'developers': { paramsTuple?: []; params?: {} }
    'new_account.create': { paramsTuple?: []; params?: {} }
    'session.create': { paramsTuple?: []; params?: {} }
    'dashboard': { paramsTuple?: []; params?: {} }
  }
  HEAD: {
    'home': { paramsTuple?: []; params?: {} }
    'storefront.games': { paramsTuple?: []; params?: {} }
    'storefront.apps': { paramsTuple?: []; params?: {} }
    'storefront.catalog': { paramsTuple?: []; params?: {} }
    'storefront.sales': { paramsTuple?: []; params?: {} }
    'storefront.collections': { paramsTuple?: []; params?: {} }
    'storefront.news': { paramsTuple?: []; params?: {} }
    'storefront.library': { paramsTuple?: []; params?: {} }
    'storefront.favorites': { paramsTuple?: []; params?: {} }
    'storefront.purchases': { paramsTuple?: []; params?: {} }
    'storefront.subscriptions': { paramsTuple?: []; params?: {} }
    'storefront.cart': { paramsTuple?: []; params?: {} }
    'storefront.profile': { paramsTuple?: []; params?: {} }
    'storefront.support': { paramsTuple?: []; params?: {} }
    'storefront.project': { paramsTuple: [ParamValue]; params: {'project': ParamValue} }
    'developers': { paramsTuple?: []; params?: {} }
    'new_account.create': { paramsTuple?: []; params?: {} }
    'session.create': { paramsTuple?: []; params?: {} }
    'dashboard': { paramsTuple?: []; params?: {} }
  }
  POST: {
    'new_account.store': { paramsTuple?: []; params?: {} }
    'session.store': { paramsTuple?: []; params?: {} }
    'session.destroy': { paramsTuple?: []; params?: {} }
  }
}
declare module '@adonisjs/core/types/http' {
  export interface RoutesList extends ScannedRoutes {}
}