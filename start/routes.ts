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
const ProjectMedia = () => import('#controllers/project_media_controller')
const UserReviews = () => import('#controllers/user_reviews_controller')
const Profiles = () => import('#controllers/profiles_controller')
const Balance = () => import('#controllers/balance_controller')
const Messages = () => import('#controllers/messages_controller')
const Reports = () => import('#controllers/content_reports_controller')
const Releases = () => import('#controllers/project_releases_controller')
const DgamesId = () => import('#controllers/dgames_id_controller')
const LicenseKeys = () => import('#controllers/license_keys_controller')
const LicenseRevocations = () => import('#controllers/license_revocations_controller')

router.get('/oauth/interaction/:uid', [DgamesId, 'interaction'])
router.get('/api/v1/licenses/me', [DgamesId, 'license'])
router.on('/developers/docs/dgames-id').renderInertia('oidc_docs', {})

router.get('/', [Storefront, 'index']).as('home')
for (const section of [
  'games',
  'apps',
  'catalog',
  'sales',
  'collections',
  'news',
  'favorites',
  'purchases',
  'subscriptions',
  'cart',
  'support',
]) {
  router.get('/' + section, [Storefront, 'index']).as('storefront.' + section)
}
router.get('/catalog/:project', [Storefront, 'index']).as('storefront.project')
router
  .get('/catalog/:project/downloads/:releaseId', [Releases, 'download'])
  .where('releaseId', router.matchers.number())
router.get('/users/:id', [Profiles, 'show']).where('id', router.matchers.number())
router.get('/users/:id/avatar', [Profiles, 'avatar']).where('id', router.matchers.number())
router
  .get('/project-media/:id/:filename', [ProjectMedia, 'show'])
  .where('id', router.matchers.number())
  .as('project_media.show')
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
    router.post('/oauth/interaction/:uid', [DgamesId, 'consent'])
    router.get('/profile/connections', [DgamesId, 'connections'])
    router.delete('/profile/connections/:grantId', [DgamesId, 'disconnect'])
    router.post('/library/activate', [LicenseKeys, 'activate'])
    router
      .get('/moderation/license-revocations', [LicenseRevocations, 'index'])
      .as('license_revocations.moderation')
    router
      .get('/license-revocations', [LicenseRevocations, 'index'])
      .as('license_revocations.index')
    router
      .get('/license-revocations/:id', [LicenseRevocations, 'show'])
      .where('id', router.matchers.number())
    router
      .patch('/license-revocations/:id', [LicenseRevocations, 'decide'])
      .where('id', router.matchers.number())
    router
      .post('/license-revocations/:id/appeal', [LicenseRevocations, 'appeal'])
      .where('id', router.matchers.number())
    router
      .post('/developers/console/projects/:id/license-keys/:keyId/revocation', [
        LicenseRevocations,
        'store',
      ])
      .where('id', router.matchers.number())
      .where('keyId', router.matchers.number())
    router
      .post('/developers/console/projects/:id/licenses/:licenseId/revocation', [
        LicenseRevocations,
        'storeForLicense',
      ])
      .where('id', router.matchers.number())
    router
      .post('/developers/console/projects/:id/license-keys', [LicenseKeys, 'generate'])
      .where('id', router.matchers.number())
    router
      .post('/developers/console/projects/:id/dgames-id', [DgamesId, 'store'])
      .where('id', router.matchers.number())
    router
      .patch('/developers/console/projects/:id/dgames-id/:clientId', [DgamesId, 'change'])
      .where('id', router.matchers.number())
    router.get('/profile', [Profiles, 'settings'])
    router.patch('/profile', [Profiles, 'update'])
    router.post('/profile/avatar', [Profiles, 'uploadAvatar'])
    router.delete('/profile/avatar', [Profiles, 'removeAvatar'])
    router.get('/balance', [Balance, 'index']).as('balance.index')
    router.post('/balance/topup', [Balance, 'topUp']).as('balance.topup')
    router.get('/library', [Profiles, 'library'])
    router
      .patch('/library/:id', [Profiles, 'libraryVisibility'])
      .where('id', router.matchers.number())
    router.post('/catalog/:project/claim', [Profiles, 'claim'])
    router.post('/catalog/:project/purchase', [Profiles, 'purchase']).as('storefront.purchase')
    router.get('/messages', [Messages, 'index']).as('messages.index')
    router
      .get('/messages/:id', [Messages, 'index'])
      .where('id', router.matchers.number())
      .as('messages.thread')
    router.post('/messages/:id', [Messages, 'send']).where('id', router.matchers.number())
    router.post('/reports/:kind/:id', [Reports, 'store']).where('id', router.matchers.number())
    router.get('/moderation/reports', [Reports, 'index'])
    router.get('/moderation/releases', [Releases, 'moderation'])
    router
      .post('/moderation/releases/:releaseId', [Releases, 'decide'])
      .where('releaseId', router.matchers.number())
    router
      .post('/developers/console/projects/:id/versions', [Releases, 'store'])
      .where('id', router.matchers.number())
    router
      .post('/developers/console/projects/:id/versions/:releaseId', [Releases, 'change'])
      .where('id', router.matchers.number())
      .where('releaseId', router.matchers.number())
    router
      .post('/moderation/reports/:id', [Reports, 'decide'])
      .where('id', router.matchers.number())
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
      .patch('/developers/console/projects/:id/pricing', [Projects, 'updatePricing'])
      .where('id', router.matchers.number())
      .as('developer_console.pricing')
    router
      .post('/developers/console/projects/:id/publication', [Projects, 'transition'])
      .where('id', router.matchers.number())
      .as('developer_console.transition')
    router.get('/moderation/projects', [ProjectModeration, 'index']).as('moderation.projects')
    router
      .get('/moderation/projects/history', [ProjectModeration, 'index'])
      .as('moderation.history')
    router
      .get('/moderation/projects/history/:reviewId', [ProjectModeration, 'index'])
      .where('reviewId', router.matchers.number())
      .as('moderation.history_review')
    router
      .get('/moderation/projects/:reviewId', [ProjectModeration, 'index'])
      .where('reviewId', router.matchers.number())
      .as('moderation.review')
    router
      .post('/moderation/projects/:reviewId/decision', [ProjectModeration, 'decide'])
      .where('reviewId', router.matchers.number())
      .as('moderation.decide')
    router
      .post('/developers/console/projects/:id/media', [ProjectMedia, 'store'])
      .where('id', router.matchers.number())
      .as('project_media.store')
    router
      .delete('/developers/console/projects/:id/media', [ProjectMedia, 'remove'])
      .where('id', router.matchers.number())
      .as('project_media.remove')
    router.post('logout', [controllers.Session, 'destroy'])

    router.post('/catalog/:project/reviews', [UserReviews, 'store']).as('reviews.store')
    router.patch('/catalog/:project/reviews', [UserReviews, 'update']).as('reviews.update')
    router
      .post('/developers/console/projects/:id/reviews/:reviewId/reply', [UserReviews, 'reply'])
      .where('id', router.matchers.number())
      .where('reviewId', router.matchers.number())
      .as('reviews.reply')
    router
      .post('/moderation/reviews/:reviewId/decision', [UserReviews, 'decide'])
      .where('reviewId', router.matchers.number())
      .as('reviews.decide')
  })
  .use(middleware.auth())
