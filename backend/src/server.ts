import { app } from './app.js'
import { env } from './config/env.js'

if (!process.env.VERCEL) {
  app.listen(env.PORT, '0.0.0.0', () => {
    console.log(`Server berjalan pada port ${env.PORT} (${env.NODE_ENV})`)
  })
}

export default app
