import 'dotenv/config'
import { disconnectDatabase } from '../src/config/prisma.js'
import { biEtlService } from '../src/modules/bi/bi-etl.service.js'

async function main() {
  const modeArg = process.argv[2]?.toUpperCase()
  const runType = modeArg === 'INCREMENTAL' ? 'INCREMENTAL' : 'FULL'

  console.log(`[DW ETL] Memulai sinkronisasi Data Warehouse (mode: ${runType})...`)
  const result = await biEtlService.runEtl({ runType }, 'CLI')
  console.log('[DW ETL] Selesai:')
  console.log(JSON.stringify(result, null, 2))
}

main()
  .catch((err) => {
    console.error('[DW ETL] Gagal:', err instanceof Error ? err.message : err)
    process.exitCode = 1
  })
  .finally(async () => {
    await disconnectDatabase()
  })
