// Exports every database table to JSON under <project>/backup/<timestamp>/.
// Run from the server folder: node scripts/backup.mjs
import 'dotenv/config'
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Prisma, PrismaClient } from '@prisma/client'
import { createClient } from '@supabase/supabase-js'

const prisma = new PrismaClient()
const stamp = new Date().toISOString().replace(/[:.]/g, '-')
const dir = fileURLToPath(new URL(`../../backup/${stamp}/`, import.meta.url))
const allModels = Prisma.dmmf.datamodel.models

// Uploaded files (certificates, photos, receipts) live in Supabase Storage, not in the database.
async function backupStorage() {
  const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY)
  const check = ({ data, error }) => {
    if (error) throw error
    return data
  }
  let count = 0

  async function walk(bucket, prefix) {
    for (let offset = 0; ; offset += 1000) {
      const items = check(await supabase.storage.from(bucket).list(prefix, { limit: 1000, offset }))
      for (const item of items) {
        const path = prefix ? `${prefix}/${item.name}` : item.name
        if (!item.id) {
          await walk(bucket, path) // folders have no id
          continue
        }
        const file = check(await supabase.storage.from(bucket).download(path))
        const target = `${dir}storage/${bucket}/${path}`
        await mkdir(dirname(target), { recursive: true })
        await writeFile(target, Buffer.from(await file.arrayBuffer()))
        count++
      }
      if (items.length < 1000) break
    }
  }

  for (const bucket of check(await supabase.storage.listBuckets())) await walk(bucket.name, '')
  console.log(`storage: ${count} files`)
}

try {
  const existing = await prisma.$queryRaw`select tablename::text from pg_tables where schemaname = current_schema()`
  const names = new Set(existing.map((t) => t.tablename))
  const models = allModels.filter((m) => names.has(m.dbName ?? m.name))

  // One transaction, so all tables come from the same point in time.
  const results = await prisma.$transaction(
    models.map((m) => prisma[m.name[0].toLowerCase() + m.name.slice(1)].findMany()),
    { isolationLevel: 'RepeatableRead' },
  )

  await mkdir(dir, { recursive: true })
  for (const [i, m] of models.entries()) {
    const table = m.dbName ?? m.name
    await writeFile(`${dir}${table}.json`, JSON.stringify(results[i], null, 2))
    console.log(`${table}: ${results[i].length} rows`)
  }
  await backupStorage()
  console.log(`Saved to ${dir}`)
} finally {
  await prisma.$disconnect()
}
