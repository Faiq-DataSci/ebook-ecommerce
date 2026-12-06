'use strict'

// Entrypoint CommonJS untuk Vercel Services (hadir di Git sebelum buildCommand berjalan,
// lalu memuat bundle CommonJS hasil `npm run build:vercel` di dist-vercel/app.cjs).
require('express')

module.exports = require('./dist-vercel/app.cjs')
