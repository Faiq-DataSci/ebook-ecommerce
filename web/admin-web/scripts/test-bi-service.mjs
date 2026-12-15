import assert from 'node:assert/strict'
import test from 'node:test'

function buildBiQueryString(params) {
  const qs = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      qs.set(key, String(value))
    }
  }
  const str = qs.toString()
  return str ? `?${str}` : ''
}

function resolveBiTabFromPath(pathname) {
  if (pathname.includes('/bi/insights')) return 'insights'
  if (pathname.includes('/bi/warehouse')) return 'warehouse'
  return 'overview'
}

test('1. Query Builder Endpoint BI & OLAP Cube', async (t) => {
  await t.test('Menyusun query OLAP lengkap untuk slice/dice/roll-up tanpa nilai kosong', () => {
    const qs = buildBiQueryString({
      groupBy: 'date',
      granularity: 'month',
      startDate: '2026-11-01',
      endDate: '2026-12-15',
      categoryId: '',
      rfmSegment: 'CHAMPION',
      isTopSaw: 'true',
      sortBy: 'label',
      sortOrder: 'asc',
      limit: 50,
    })

    assert.match(qs, /groupBy=date/)
    assert.match(qs, /granularity=month/)
    assert.match(qs, /rfmSegment=CHAMPION/)
    assert.match(qs, /isTopSaw=true/)
    assert.doesNotMatch(qs, /categoryId=/)
  })

  await t.test('Menghasilkan string kosong jika tidak ada parameter aktif', () => {
    assert.equal(buildBiQueryString({ startDate: null, endDate: undefined }), '')
  })
})

test('2. Resolusi Rute Sub-Halaman Business Intelligence', async (t) => {
  await t.test('Memetakan rute /admin/bi/* dan alias /admin/analitik dengan benar', () => {
    assert.equal(resolveBiTabFromPath('/admin/bi/overview'), 'overview')
    assert.equal(resolveBiTabFromPath('/admin/analitik'), 'overview')
    assert.equal(resolveBiTabFromPath('/admin/bi/insights'), 'insights')
    assert.equal(resolveBiTabFromPath('/admin/bi/warehouse'), 'warehouse')
  })
})

test('3. Validasi Format Ekspor Data Warehouse CSV/JSON', async (t) => {
  await t.test('Menyusun parameter ekspor CSV untuk dimensi kategori', () => {
    const qs = buildBiQueryString({
      groupBy: 'category',
      sortBy: 'grossRevenue',
      sortOrder: 'desc',
      format: 'csv',
    })
    assert.match(qs, /groupBy=category/)
    assert.match(qs, /format=csv/)
  })
})
