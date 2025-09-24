import React from 'react'
import AuthLayout from '../../components/features/auth/AuthLayout'
import LoginForm from '../../components/features/auth/LoginForm'

const LoginPage: React.FC = () => {
  return (
    <AuthLayout
      title="Welcome Back"
      subtitle="Sign in to your Campfire account"
    >
      <LoginForm />
    </AuthLayout>
  )
}

export default LoginPage