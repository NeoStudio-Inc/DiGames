/*
|--------------------------------------------------------------------------
| Routes file
|--------------------------------------------------------------------------
|
| The routes file is used for defining the HTTP routes.
|
*/

import { middleware } from '#start/kernel'
import { controllers } from '#generated/controllers'
import router from '@adonisjs/core/services/router'

router.on('/').renderInertia('home', {}).as('home')
for (const section of [
  'games',
  'apps',
  'catalog',
  'sales',
  'collections',
  'news',
  'library',
  'favorites',
  'purchases',
  'subscriptions',
  'cart',
  'profile',
  'support',
]) {
  router
    .on('/' + section)
    .renderInertia('home', {})
    .as('storefront.' + section)
}
router.on('/catalog/:project').renderInertia('home', {}).as('storefront.project')
router.on('/developers').renderInertia('developers', {}).as('developers')

router
  .group(() => {
    router.get('signup', [controllers.NewAccount, 'create'])
    router.post('signup', [controllers.NewAccount, 'store'])

    router.get('login', [controllers.Session, 'create'])
    router.post('login', [controllers.Session, 'store'])
  })
  .use(middleware.guest())

router
  .group(() => {
    router.on('/dashboard').renderInertia('dashboard', {}).as('dashboard')
    router.post('logout', [controllers.Session, 'destroy'])
  })
  .use(middleware.auth())
