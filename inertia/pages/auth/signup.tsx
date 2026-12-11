import AuthForm from '~/components/auth_form'
import AuthLayout from '~/layouts/auth'

export default function Signup() {
  return <AuthForm mode="signup" />
}

Signup.layout = [AuthLayout]
