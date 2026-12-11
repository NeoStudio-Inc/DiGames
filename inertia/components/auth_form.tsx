import { Form, Head, Link, usePage } from '@inertiajs/react'
import { Alert, Button, Card, Divider, Input, Space, Typography } from 'antd'
import { ArrowRight } from 'lucide-react'

type AuthFields = {
  fullName: string
  email: string
  password: string
  password_confirmation: string
}
type Field = {
  name: keyof AuthFields
  label: string
  type: 'text' | 'email' | 'password'
  autoComplete: string
  optional?: boolean
}

const email: Field = {
  name: 'email',
  label: 'Електронна пошта',
  type: 'email',
  autoComplete: 'email',
}

export default function AuthForm({ mode }: { mode: 'login' | 'signup' }) {
  const { flash } = usePage()
  const signup = mode === 'signup'
  const title = signup ? 'Створити обліковий запис' : 'Увійти в Дігеймс'
  const fields: Field[] = [
    ...(signup
      ? [
          {
            name: 'fullName',
            label: 'Ім’я',
            type: 'text',
            autoComplete: 'name',
            optional: true,
          } as const,
        ]
      : []),
    email,
    {
      name: 'password',
      label: 'Пароль',
      type: 'password',
      autoComplete: signup ? 'new-password' : 'current-password',
    },
    ...(signup
      ? [
          {
            name: 'password_confirmation',
            label: 'Підтвердження пароля',
            type: 'password',
            autoComplete: 'new-password',
          } as const,
        ]
      : []),
  ]

  return (
    <Card className="dg-auth-card" aria-labelledby="dg-auth-title">
      <Head title={signup ? 'Реєстрація · Дігеймс' : 'Вхід · Дігеймс'} />
      <header className="dg-auth-heading">
        <Typography.Title level={1} id="dg-auth-title">
          {title}
        </Typography.Title>
        <Typography.Text type="secondary">
          {signup
            ? 'Створіть акаунт, щоб почати роботу в кабінеті розробника.'
            : 'Введіть дані облікового запису, щоб продовжити.'}
        </Typography.Text>
      </header>
      <Form<AuthFields>
        action={signup ? '/signup' : '/login'}
        method="post"
        resetOnError={signup ? ['password', 'password_confirmation'] : ['password']}
        className="dg-auth-form"
      >
        {({ errors, processing }) => (
          <>
            {flash.error && <Alert type="error" showIcon message={flash.error} role="alert" />}
            {fields.map((field) => {
              const error = errors[field.name]
              const errorId = field.name + '-error'
              const hint = signup && field.name === 'password' ? 'Від 8 до 32 символів.' : undefined
              const hintId = field.name + '-hint'
              const inputProps = {
                'id': field.name,
                'name': field.name,
                'autoComplete': field.autoComplete,
                'required': !field.optional,
                'status': error ? ('error' as const) : undefined,
                'aria-invalid': !!error,
                'aria-describedby':
                  [error && errorId, hint && hintId].filter(Boolean).join(' ') || undefined,
              }
              return (
                <div key={field.name} className="dg-auth-field">
                  <label htmlFor={field.name}>
                    {field.label}
                    {field.optional && (
                      <Typography.Text type="secondary"> · необов’язково</Typography.Text>
                    )}
                  </label>
                  {field.type === 'password' ? (
                    <Input.Password {...inputProps} />
                  ) : (
                    <Input
                      {...inputProps}
                      type={field.type}
                      placeholder={field.type === 'email' ? 'name@example.com' : undefined}
                    />
                  )}
                  {hint && (
                    <Typography.Text id={hintId} type="secondary">
                      {hint}
                    </Typography.Text>
                  )}
                  {error && (
                    <Typography.Text id={errorId} type="danger" role="alert">
                      {error}
                    </Typography.Text>
                  )}
                </div>
              )
            })}
            <Button type="primary" htmlType="submit" size="large" loading={processing} block>
              {signup ? 'Зареєструватися' : 'Увійти'} <ArrowRight size={17} />
            </Button>
          </>
        )}
      </Form>
      <Divider />
      <Space direction="vertical" size={8} className="dg-auth-switch">
        <Typography.Text type="secondary">
          {signup ? 'Уже маєте обліковий запис?' : 'Ще не маєте облікового запису?'}
        </Typography.Text>
        <Link href={signup ? '/login' : '/signup'}>
          {signup ? 'Увійти' : 'Створити обліковий запис'}
        </Link>
      </Space>
    </Card>
  )
}
