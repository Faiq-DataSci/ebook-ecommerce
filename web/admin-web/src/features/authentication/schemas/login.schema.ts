import { z } from 'zod'
import type { LoginCredentials, LoginValidationErrors } from '../types/auth.types'

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const emailSchema = z
  .string()
  .refine((val) => val.trim().length > 0, {
    message: 'Email wajib diisi.',
  })
  .refine((val) => EMAIL_REGEX.test(val.trim()), {
    message: 'Format email tidak valid.',
  })

export const passwordSchema = z.string().min(1, 'Kata sandi wajib diisi.')

export const loginSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
})

export type LoginFormValues = z.infer<typeof loginSchema>

export function validateEmail(email: string): string | null {
  const result = emailSchema.safeParse(email)
  if (result.success) return null
  return result.error.issues[0]?.message ?? 'Format email tidak valid.'
}

export function validatePassword(password: string): string | null {
  const result = passwordSchema.safeParse(password)
  if (result.success) return null
  return result.error.issues[0]?.message ?? 'Kata sandi wajib diisi.'
}

export function validateLoginForm(
  credentials: LoginCredentials,
): LoginValidationErrors {
  const result = loginSchema.safeParse(credentials)
  if (result.success) return {}

  const errors: LoginValidationErrors = {}
  for (const issue of result.error.issues) {
    const field = issue.path[0]
    if (field === 'email' && !errors.email) {
      errors.email = issue.message
    } else if (field === 'password' && !errors.password) {
      errors.password = issue.message
    }
  }
  return errors
}
