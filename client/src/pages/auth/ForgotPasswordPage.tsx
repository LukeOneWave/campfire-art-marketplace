import React from 'react'
import AuthLayout from '../../components/features/auth/AuthLayout'
import ForgotPasswordForm from '../../components/features/auth/ForgotPasswordForm'

const ForgotPasswordPage: React.FC = () => {
  return (
    <AuthLayout
      title="Reset Your Password"
      subtitle="We'll send you a link to reset your password"
    >
      <ForgotPasswordForm />
    </AuthLayout>
  )
}

export default ForgotPasswordPage