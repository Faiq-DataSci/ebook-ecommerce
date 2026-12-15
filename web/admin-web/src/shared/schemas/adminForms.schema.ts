import { z } from 'zod'

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

export const CATEGORY_NAME_LIMIT = 80
export const CATEGORY_SLUG_LIMIT = 100
export const CATEGORY_DESC_LIMIT = 300

export function zodIssuesToFieldErrors(
  issues: readonly z.core.$ZodIssue[],
): Record<string, string> {
  const errors: Record<string, string> = {}
  for (const issue of issues) {
    const key = String(issue.path[0] ?? '_form')
    if (!errors[key]) {
      errors[key] = issue.message
    }
  }
  return errors
}

// 1. Bobot Kriteria SAW (0,01 - 1,00)
export const sawWeightSchema = z.object({
  weight: z
    .string()
    .refine(
      (raw) => {
        const parsed = Number.parseFloat(raw.replace(',', '.'))
        return Number.isFinite(parsed) && parsed >= 0.01 && parsed <= 1.0
      },
      { message: 'Isi bobot dengan angka antara 0,01 sampai 1,00.' },
    ),
})

export type SawWeightFormValues = z.infer<typeof sawWeightSchema>

// 2. Profil Admin (Pengaturan -> Akun Admin)
export const adminProfileSchema = z.object({
  fullName: z
    .string()
    .refine((val) => val.trim().length >= 2, {
      message: 'Nama lengkap minimal 2 karakter.',
    })
    .refine((val) => val.trim().length <= 120, {
      message: 'Nama lengkap maksimal 120 karakter.',
    }),
  phone: z.string().refine((val) => val.trim().length <= 25, {
    message: 'Nomor telepon maksimal 25 karakter.',
  }),
})

export type AdminProfileFormValues = z.infer<typeof adminProfileSchema>

// 3. Ubah Kata Sandi Admin (Pengaturan -> Akun Admin)
export const adminPasswordSchema = z
  .object({
    newPassword: z.string().min(8, 'Kata sandi baru minimal 8 karakter.'),
    confirmPassword: z.string().min(1, 'Konfirmasi kata sandi wajib diisi.'),
  })
  .refine((data) => data.confirmPassword === data.newPassword, {
    path: ['confirmPassword'],
    message: 'Konfirmasi kata sandi tidak cocok.',
  })

export type AdminPasswordFormValues = z.infer<typeof adminPasswordSchema>

// 4. Formulir E-Book Katalog
export const ebookFormSchema = z
  .object({
    title: z
      .string()
      .refine((val) => val.trim().length > 0, {
        message: 'Judul e-book wajib diisi.',
      })
      .refine((val) => val.trim().length <= 200, {
        message: 'Judul e-book maksimal 200 karakter.',
      }),
    authorId: z.string(),
    author: z.string(),
    categoryId: z.string().min(1, 'Kategori wajib dipilih.'),
    description: z.string().refine((val) => val.trim().length > 0, {
      message: 'Ringkasan buku wajib diisi.',
    }),
    price: z.string().refine(
      (val) => {
        const trimmed = val.trim()
        if (!trimmed) return false
        const num = Number(trimmed)
        return Number.isFinite(num) && num >= 0
      },
      { message: 'Harga wajib diisi dengan angka minimal 0.' },
    ),
    pageCount: z.string().refine(
      (val) => {
        const trimmed = val.trim()
        if (!trimmed) return true
        const num = Number(trimmed)
        return Number.isInteger(num) && num >= 1 && num <= 10000
      },
      { message: 'Jumlah halaman harus berupa angka bulat antara 1 sampai 10.000.' },
    ),
    publishedYear: z.string().refine(
      (val) => {
        const trimmed = val.trim()
        if (!trimmed) return true
        const num = Number(trimmed)
        return Number.isInteger(num) && num >= 1900 && num <= 2100
      },
      { message: 'Tahun terbit harus berupa angka antara 1900 sampai 2100.' },
    ),
    isActive: z.boolean(),
  })
  .superRefine((data, ctx) => {
    if (!data.authorId.trim() && !data.author.trim()) {
      ctx.addIssue({
        code: 'custom',
        path: ['author'],
        message: 'Penulis wajib dipilih.',
      })
    }
  })

export type EbookFormValidationInput = z.infer<typeof ebookFormSchema>

// 5. Formulir Penulis (Direktori Penulis & Tambah Cepat di E-Book)
export const authorFormSchema = z.object({
  name: z
    .string()
    .refine((val) => val.trim().length > 0, {
      message: 'Nama penulis wajib diisi.',
    })
    .refine((val) => val.trim().length <= 120, {
      message: 'Nama penulis maksimal 120 karakter.',
    }),
  email: z.string().refine(
    (val) => {
      const trimmed = val.trim()
      if (!trimmed) return true
      return EMAIL_REGEX.test(trimmed)
    },
    { message: 'Format alamat email tidak valid.' },
  ),
  affiliation: z
    .string()
    .refine((val) => val.trim().length > 0, {
      message: 'Instansi atau bidang keahlian wajib diisi.',
    })
    .refine((val) => val.trim().length <= 150, {
      message: 'Instansi atau bidang keahlian maksimal 150 karakter.',
    }),
  bio: z.string().refine((val) => val.trim().length <= 1000, {
    message: 'Biografi maksimal 1.000 karakter.',
  }),
  isActive: z.boolean(),
})

export type AuthorFormValidationInput = z.infer<typeof authorFormSchema>

// 6. Formulir Kategori (dengan validasi duplikat nama & slug)
export interface CategoryUniquenessEntry {
  id: string
  name: string
  slug: string
}

export function createCategoryFormSchema(
  existingCategories: readonly CategoryUniquenessEntry[],
  editingId?: string,
) {
  const norm = (v: string) => v.trim().toLowerCase()

  return z.object({
    name: z
      .string()
      .refine((val) => val.trim().length > 0, {
        message: 'Nama kategori wajib diisi. Masukkan nama kategori yang jelas.',
      })
      .refine((val) => val.trim().length <= CATEGORY_NAME_LIMIT, {
        message: `Nama kategori maksimal ${CATEGORY_NAME_LIMIT} karakter. Persingkat nama kategori.`,
      })
      .refine(
        (val) =>
          !existingCategories.some(
            (cat) => cat.id !== editingId && norm(cat.name) === norm(val),
          ),
        {
          message: 'Nama kategori sudah dipakai. Gunakan nama kategori lain.',
        },
      ),
    slug: z
      .string()
      .refine((val) => val.trim().length > 0, {
        message:
          'Kode tautan wajib diisi. Gunakan huruf kecil, angka, dan tanda hubung.',
      })
      .refine((val) => val.trim().length <= CATEGORY_SLUG_LIMIT, {
        message: `Kode tautan maksimal ${CATEGORY_SLUG_LIMIT} karakter.`,
      })
      .refine((val) => SLUG_REGEX.test(val.trim()), {
        message:
          'Format kode tautan belum sesuai. Gunakan huruf kecil, angka, dan tanda hubung tanpa spasi (contoh: sains-data).',
      })
      .refine(
        (val) =>
          !existingCategories.some(
            (cat) => cat.id !== editingId && norm(cat.slug) === norm(val),
          ),
        {
          message: 'Kode tautan sudah dipakai. Gunakan kode lain.',
        },
      ),
    description: z.string().refine((val) => val.trim().length <= CATEGORY_DESC_LIMIT, {
      message: `Deskripsi maksimal ${CATEGORY_DESC_LIMIT} karakter. Ringkas penjelasan kategori.`,
    }),
    isActive: z.boolean(),
  })
}
