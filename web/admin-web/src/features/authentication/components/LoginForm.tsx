import type { FC } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { loginSchema } from '../schemas/login.schema'
import type { LoginCredentials } from '../types/auth.types'
import { EmailField } from './EmailField'
import { PasswordField } from './PasswordField'

interface LoginFormProps {
  onSubmit: (credentials: LoginCredentials) => Promise<void>
  isSubmitting: boolean
  errorMessage?: string | null
  onClearError?: () => void
}

export const LoginForm: FC<LoginFormProps> = ({
  onSubmit,
  isSubmitting,
  errorMessage,
  onClearError,
}) => {
  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginCredentials>({
    resolver: zodResolver(loginSchema),
    mode: 'onBlur',
    reValidateMode: 'onChange',
    defaultValues: {
      email: '',
      password: '',
    },
  })

  const handleValidSubmit = async (values: LoginCredentials) => {
    await onSubmit(values)
  }

  return (
    <div className="login-form-panel">
      <div className="login-form-header">
        <h2 className="login-form-heading">Masuk ke Dashboard</h2>
        <p className="login-form-subtext">
          Silakan masukkan kredensial administrator terdaftar.
        </p>
      </div>

      {errorMessage && (
        <div className="login-alert-danger" role="alert">
          <span>{errorMessage}</span>
        </div>
      )}

      <form onSubmit={handleSubmit(handleValidSubmit)} noValidate>
        <Controller
          name="email"
          control={control}
          render={({ field }) => (
            <EmailField
              value={field.value}
              error={errors.email?.message}
              disabled={isSubmitting}
              onChange={(val) => {
                field.onChange(val)
                if (errorMessage && onClearError) {
                  onClearError()
                }
              }}
              onBlur={field.onBlur}
            />
          )}
        />

        <Controller
          name="password"
          control={control}
          render={({ field }) => (
            <PasswordField
              value={field.value}
              error={errors.password?.message}
              disabled={isSubmitting}
              onChange={(val) => {
                field.onChange(val)
                if (errorMessage && onClearError) {
                  onClearError()
                }
              }}
              onBlur={field.onBlur}
            />
          )}
        />

        <button
          type="submit"
          disabled={isSubmitting}
          className="login-submit-btn"
        >
          {isSubmitting ? (
            <>
              <span className="login-spinner-cube" aria-hidden="true" />
              <span>Memproses...</span>
            </>
          ) : (
            <span>Masuk ke Dashboard</span>
          )}
        </button>
      </form>

      <div className="login-footer-info">
        <span>VERSI SISTEM v1.0</span>
        <span>NEUBRUTALISM v2.0</span>
      </div>
    </div>
  )
}
