import React from 'react'
import AuthLayout from '../../components/features/auth/AuthLayout'
import RegisterForm from '../../components/features/auth/RegisterForm'

const RegisterPage: React.FC = () => {
  return (
    <AuthLayout
      title="Join Campfire"
      subtitle="Create your account and start discovering amazing art"
    >
      <RegisterForm />
    </AuthLayout>
  )
}

export default RegisterPage