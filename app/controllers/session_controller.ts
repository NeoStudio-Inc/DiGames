import User from '#models/user'
import { authMessages, loginValidator } from '#validators/user'
import { errors } from '@adonisjs/auth'
import type { HttpContext } from '@adonisjs/core/http'

export default class SessionController {
  async create({ inertia }: HttpContext) {
    return inertia.render('auth/login', {})
  }

  async store({ request, auth, response }: HttpContext) {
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
    response.redirect().toRoute('developer_console.home')
  }

  async destroy({ auth, response }: HttpContext) {
    await auth.use('web').logout()
    response.redirect().toRoute('session.create')
  }
}
