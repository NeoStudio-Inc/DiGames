import User from '#models/user'
import { authMessages, loginValidator } from '#validators/user'
import { errors } from '@adonisjs/auth'
import type { HttpContext } from '@adonisjs/core/http'

export default class SessionController {
  async create({ inertia }: HttpContext) {
    return inertia.render('auth/login', {})
  }

  async store({ request, auth, response, session, inertia }: HttpContext) {
    const { email, password } = await request.validateUsing(loginValidator, {
      messagesProvider: authMessages,
    })
    const user = await User.verifyCredentials(email, password).catch((error: unknown) => {
      if (error instanceof errors.E_INVALID_CREDENTIALS) {
        throw new errors.E_INVALID_CREDENTIALS('Неправильна електронна адреса або пароль.')
      }
      throw error
    })

    await auth.use('web').login(user)
    const pending: unknown = session.pull('dg_oidc_return')
    if (typeof pending === 'string' && /^\/oauth\/interaction\/[A-Za-z0-9_-]+$/.test(pending)) {
      if (request.header('x-inertia')) return inertia.location(pending)
      return response.redirect().toPath(pending)
    }
    response.redirect().toRoute('developer_console.home')
  }

  async destroy({ auth, response }: HttpContext) {
    await auth.use('web').logout()
    response.clearCookie('dg_oidc_session', { path: '/' })
    response.clearCookie('dg_oidc_session.sig', { path: '/' })
    response.redirect().toRoute('session.create')
  }
}
