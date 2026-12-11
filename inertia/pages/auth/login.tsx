import AuthForm from '~/components/auth_form'
import AuthLayout from '~/layouts/auth'

export default function Login() {
  return <AuthForm mode="login" />
}

Login.layout = [AuthLayout]
