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

const Storefront = () => import('#controllers/storefront_controller')
const Projects = () => import('#controllers/projects_controller')
const ProjectModeration = () => import('#controllers/project_moderation_controller')

router.get('/', [Storefront, 'index']).as('home')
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
  router.get('/' + section, [Storefront, 'index']).as('storefront.' + section)
}
router.get('/catalog/:project', [Storefront, 'index']).as('storefront.project')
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
    router.get('/developers/console', [Projects, 'console']).as('developer_console.home')
    router
      .get('/developers/console/projects/create', [Projects, 'console'])
      .as('developer_console.create')
    router
      .get('/developers/console/projects/:id', [Projects, 'console'])
      .where('id', router.matchers.number())
      .as('developer_console.project')
    router
      .get('/developers/console/projects/:id/*', [Projects, 'console'])
      .where('id', router.matchers.number())
      .as('developer_console.project_section')
    router.get('/developers/console/*', [Projects, 'console']).as('developer_console.section')
    router.post('/developers/console/projects', [Projects, 'store']).as('developer_console.store')
    router
      .patch('/developers/console/projects/:id', [Projects, 'update'])
      .where('id', router.matchers.number())
      .as('developer_console.update')
    router
      .post('/developers/console/projects/:id/publication', [Projects, 'transition'])
      .where('id', router.matchers.number())
      .as('developer_console.transition')
    router.get('/moderation/projects', [ProjectModeration, 'index']).as('moderation.projects')
    router
      .get('/moderation/projects/:reviewId', [ProjectModeration, 'index'])
      .where('reviewId', router.matchers.number())
      .as('moderation.review')
    router
      .post('/moderation/projects/:reviewId/decision', [ProjectModeration, 'decide'])
      .where('reviewId', router.matchers.number())
      .as('moderation.decide')
    router.post('logout', [controllers.Session, 'destroy'])
  })
  .use(middleware.auth())
