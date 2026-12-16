import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import multer from 'multer'
import applicationsRouter from './routes/applications.js'
import authRouter from './routes/auth.js'
import donationsRouter from './routes/donations.js'
import expensesRouter from './routes/expenses.js'
import staffAuthRouter from './routes/staffAuth.js'
import staffPortalRouter from './routes/staffPortal.js'
import staffAdminRouter from './routes/staffAdmin.js'
import testSeriesRouter from './routes/testSeries.js'

const app = express()
const port = process.env.PORT || 4000
const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim())

app.use(helmet())
app.use(cors({ origin: allowedOrigins, exposedHeaders: ['Content-Disposition'] }))
app.use(express.json({ limit: '1mb' }))

app.get('/health', (req, res) => res.json({ ok: true }))

app.use('/api/auth', authRouter)
app.use('/api/applications', applicationsRouter)
app.use('/api/donations', donationsRouter)
app.use('/api/expenses', expensesRouter)
app.use('/api/staff-auth', staffAuthRouter)
app.use('/api/staff', staffPortalRouter)
app.use('/api/admin/staff', staffAdminRouter)
app.use('/api/test-series', testSeriesRouter)

app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({ error: 'File is too large. The maximum upload size is 1MB.' })
  }
  console.error(err)
  res.status(500).json({ error: 'Internal server error.' })
})

app.listen(port, () => {
  console.log(`API listening on http://localhost:${port}`)
})
