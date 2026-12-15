import assert from 'node:assert/strict'
import test from 'node:test'
import {
  loginSchema,
  validateEmail,
  validateLoginForm,
} from '../src/features/authentication/schemas/login.schema.ts'
import {
  formatPdfFileSize,
  hasPdfMagicHeader,
  inspectPdfBytes,
} from '../src/features/ebooks/utils/pdfInspector.ts'
import {
  buildQuickRangeIso,
  countInclusiveDays,
  describePeriodRange,
  formatIsoDateShort,
  isValidCustomRange,
  isValidIsoDate,
  resolvePeriodRange,
} from '../src/shared/utils/periodRange.ts'
import {
  adminPasswordSchema,
  adminProfileSchema,
  authorFormSchema,
  createCategoryFormSchema,
  ebookFormSchema,
  sawWeightSchema,
  zodIssuesToFieldErrors,
} from '../src/shared/schemas/adminForms.schema.ts'

test('1. Skema Zod Login Admin', () => {
  assert.equal(validateEmail('admin@bukukita.id'), null)
  assert.equal(validateEmail('tidak-valid'), 'Format email tidak valid.')
  assert.deepEqual(
    validateLoginForm({ email: 'admin@bukukita.id', password: 'secret' }),
    {},
  )
  const invalid = loginSchema.safeParse({ email: '', password: '' })
  assert.equal(invalid.success, false)
  const errs = zodIssuesToFieldErrors(invalid.error.issues)
  assert.equal(errs.email, 'Email wajib diisi.')
  assert.equal(errs.password, 'Kata sandi wajib diisi.')
})

test('2. Skema Zod Bobot Kriteria SAW', () => {
  assert.equal(sawWeightSchema.safeParse({ weight: '0.40' }).success, true)
  assert.equal(sawWeightSchema.safeParse({ weight: '1.00' }).success, true)
  assert.equal(sawWeightSchema.safeParse({ weight: '0' }).success, false)
  assert.equal(sawWeightSchema.safeParse({ weight: '1.25' }).success, false)
  assert.equal(sawWeightSchema.safeParse({ weight: 'abc' }).success, false)
})

test('3. Skema Zod Profil & Kata Sandi Admin', () => {
  assert.equal(
    adminProfileSchema.safeParse({ fullName: 'Faiq Admin', phone: '08123456789' })
      .success,
    true,
  )
  const badProfile = adminProfileSchema.safeParse({
    fullName: 'A',
    phone: '0'.repeat(30),
  })
  assert.equal(badProfile.success, false)
  const profileErrors = zodIssuesToFieldErrors(badProfile.error.issues)
  assert.equal(profileErrors.fullName, 'Nama lengkap minimal 2 karakter.')
  assert.equal(profileErrors.phone, 'Nomor telepon maksimal 25 karakter.')

  assert.equal(
    adminPasswordSchema.safeParse({
      newPassword: 'Password123',
      confirmPassword: 'Password123',
    }).success,
    true,
  )
  const mismatch = adminPasswordSchema.safeParse({
    newPassword: 'Password123',
    confirmPassword: 'Password456',
  })
  assert.equal(mismatch.success, false)
  assert.equal(
    zodIssuesToFieldErrors(mismatch.error.issues).confirmPassword,
    'Konfirmasi kata sandi tidak cocok.',
  )
})

test('4. Skema Zod Formulir E-Book & Penulis', () => {
  const validEbook = ebookFormSchema.safeParse({
    title: 'Sistem Informasi Bisnis',
    authorId: 'au-1',
    author: 'Dr. Hendra',
    categoryId: 'cat-1',
    description: 'Panduan lengkap sistem informasi.',
    price: '75000',
    pageCount: '240',
    publishedYear: '2026',
    isActive: true,
  })
  assert.equal(validEbook.success, true)

  const invalidEbook = ebookFormSchema.safeParse({
    title: '',
    authorId: '',
    author: '',
    categoryId: '',
    description: '',
    price: '-100',
    pageCount: '0',
    publishedYear: '1800',
    isActive: true,
  })
  assert.equal(invalidEbook.success, false)
  const ebErrs = zodIssuesToFieldErrors(invalidEbook.error.issues)
  assert.ok(ebErrs.title)
  assert.ok(ebErrs.author)
  assert.ok(ebErrs.categoryId)
  assert.ok(ebErrs.price)
  assert.ok(ebErrs.pageCount)
  assert.ok(ebErrs.publishedYear)

  assert.equal(
    authorFormSchema.safeParse({
      name: 'Dr. Hendra Pratama',
      email: 'hendra@kampus.ac.id',
      affiliation: 'Universitas Negeri',
      bio: 'Pengajar sistem informasi',
      isActive: true,
    }).success,
    true,
  )
  assert.equal(
    authorFormSchema.safeParse({
      name: 'Dr. Hendra',
      email: 'email-salah',
      affiliation: '',
      bio: '',
      isActive: true,
    }).success,
    false,
  )
})

test('5. Skema Zod Kategori & Cek Duplikat', () => {
  const existing = [{ id: 'cat-1', name: 'Teknologi', slug: 'teknologi' }]
  const schema = createCategoryFormSchema(existing)

  const duplicate = schema.safeParse({
    name: 'teknologi',
    slug: 'teknologi',
    description: 'Kategori teknologi',
    isActive: true,
  })
  assert.equal(duplicate.success, false)
  const dupErrs = zodIssuesToFieldErrors(duplicate.error.issues)
  assert.match(dupErrs.name, /sudah dipakai/i)
  assert.match(dupErrs.slug, /sudah dipakai/i)

  // Saat edit diri sendiri tidak dianggap duplikat
  const editSchema = createCategoryFormSchema(existing, 'cat-1')
  assert.equal(
    editSchema.safeParse({
      name: 'Teknologi',
      slug: 'teknologi',
      description: 'Diperbarui',
      isActive: true,
    }).success,
    true,
  )
})

test('6. Utilitas Rentang Tanggal Laporan (date-fns + locale Indonesia)', () => {
  assert.equal(isValidIsoDate('2026-12-15'), true)
  assert.equal(isValidIsoDate('2026-02-30'), false)
  assert.equal(isValidIsoDate('15-12-2026'), false)

  assert.equal(isValidCustomRange('2026-11-15', '2026-12-15'), true)
  assert.equal(isValidCustomRange('2026-12-20', '2026-12-15'), false)
  assert.equal(countInclusiveDays('2026-12-01', '2026-12-15'), 15)

  const refDate = new Date(2026, 11, 15) // 15 Des 2026
  assert.deepEqual(resolvePeriodRange('7D', '', '', refDate), {
    startDate: '2026-12-09',
    endDate: '2026-12-15',
  })
  assert.deepEqual(resolvePeriodRange('YTD', '', '', refDate), {
    startDate: '2026-01-01',
    endDate: '2026-12-15',
  })
  assert.deepEqual(buildQuickRangeIso('MTD', refDate), {
    startDate: '2026-12-01',
    endDate: '2026-12-15',
  })

  assert.equal(formatIsoDateShort('2026-12-15'), '15 Des 2026')
  assert.equal(
    describePeriodRange('CUSTOM', {
      startDate: '2026-11-15',
      endDate: '2026-12-15',
    }),
    '15 Nov 2026 - 15 Des 2026',
  )
})

test('7. Inspeksi PDF Lazy (pdfjs-dist): Hitung Halaman, Metadata & Validasi Header', async () => {
  assert.equal(formatPdfFileSize(512), '512 B')
  assert.equal(formatPdfFileSize(1536), '2 KB')
  assert.equal(formatPdfFileSize(2_621_440), '2,50 MB')

  const fakeBytes = new TextEncoder().encode('bukan file pdf asli')
  assert.equal(hasPdfMagicHeader(fakeBytes), false)
  await assert.rejects(
    () => inspectPdfBytes(fakeBytes, 'palsu.pdf'),
    /struktur PDF yang valid/i,
  )

  // Buat dokumen PDF 2 halaman nyata + metadata judul untuk uji pdfjs-dist
  const { jsPDF } = await import('jspdf')
  const doc = new jsPDF()
  doc.setProperties({
    title: 'Panduan Sistem Informasi',
    author: 'Tim Penulis',
  })
  doc.text('Halaman Pertama', 20, 20)
  doc.addPage()
  doc.text('Halaman Kedua', 20, 20)
  const pdfBytes = new Uint8Array(doc.output('arraybuffer'))

  assert.equal(hasPdfMagicHeader(pdfBytes), true)
  const inspected = await inspectPdfBytes(pdfBytes, 'panduan-si.pdf', {
    maxPreviewPages: 3,
  })
  assert.equal(inspected.pageCount, 2)
  assert.equal(inspected.fileName, 'panduan-si.pdf')
  assert.equal(inspected.fileSizeBytes, pdfBytes.byteLength)
  assert.equal(inspected.title, 'Panduan Sistem Informasi')
  assert.equal(inspected.author, 'Tim Penulis')
})
