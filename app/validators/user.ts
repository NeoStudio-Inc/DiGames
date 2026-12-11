import vine, { SimpleMessagesProvider } from '@vinejs/vine'

/**
 * Shared rules for email and password.
 */
const email = () => vine.string().email().maxLength(254)
const password = () => vine.string().minLength(8).maxLength(32)

/**
 * Validator to use when performing self-signup.
 *
 * Use the session middleware's excluded input name for the password confirmation.
 */
export const signupValidator = vine.create({
  fullName: vine.string().nullable(),
  email: email().unique({ table: 'users', column: 'email' }),
  password: password(),
  password_confirmation: password().sameAs('password'),
})

/**
 * Validator to use before validating user credentials
 * during login
 */
export const loginValidator = vine.create({
  email: email(),
  password: vine.string(),
})

export const authMessages = new SimpleMessagesProvider({
  'required': 'Заповніть це поле.',
  'string': 'Введіть текст.',
  'email': 'Введіть коректну електронну адресу.',
  'email.database.unique': 'Ця електронна адреса вже використовується.',
  'email.maxLength': 'Електронна адреса задовга.',
  'minLength': 'Пароль має містити щонайменше {{ min }} символів.',
  'maxLength': 'Пароль має містити не більше {{ max }} символів.',
  'sameAs': 'Паролі не збігаються.',
})
