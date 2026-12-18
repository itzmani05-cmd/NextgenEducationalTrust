import { randomUUID } from 'node:crypto'
import { Router } from 'express'
import multer from 'multer'
import rateLimit from 'express-rate-limit'
import { requireAdmin } from '../auth.js'
import { logAudit } from '../audit.js'
import { sendTestSeriesDecisionEmail } from '../email.js'
import { prisma } from '../prismaClient.js'
import { getSupabaseAdmin, STORAGE_BUCKET } from '../supabaseAdmin.js'

const router = Router()

const EXAMS = ['AE Examination 2027']
// Fee per batch type, in rupees. The amount is always taken from here, never from the client.
// Keep in sync with BATCH_OPTIONS in src/pages/TestSeries.jsx.
const BATCH_FEES = { new: 1000, previous: 500 }
const EXTENSIONS = { 'image/png': 'png', 'image/jpeg': 'jpg' }

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many submissions. Please try again in 15 minutes.' },
})

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } }).single('screenshot')

function receiveScreenshot(req, res, next) {
  upload(req, res, (err) => {
    if (err?.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({ error: 'Screenshot is too large. The maximum size is 5MB.' })
    }
    next(err)
  })
}

router.post('/', limiter, receiveScreenshot, async (req, res) => {
  const clean = (key) => String(req.body?.[key] || '').trim()
  const data = {
    fullName: clean('fullName'),
    email: clean('email'),
    whatsapp: clean('whatsapp'),
    examName: clean('examName'),
    batchType: clean('batchType'),
    dob: clean('dob'),
    transactionRef: clean('transactionRef'),
  }

  if (!data.fullName) return res.status(400).json({ error: 'Name is required.' })
  if (!/^\S+@\S+\.\S+$/.test(data.email)) return res.status(400).json({ error: 'A valid email address is required.' })
  if (!/^\d{10}$/.test(data.whatsapp)) return res.status(400).json({ error: 'A valid 10-digit WhatsApp number is required.' })
  if (!EXAMS.includes(data.examName)) return res.status(400).json({ error: 'Select an exam.' })
  if (!(data.batchType in BATCH_FEES)) return res.status(400).json({ error: 'Select a batch type.' })
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data.dob)) return res.status(400).json({ error: 'Date of birth is required.' })
  if (!data.transactionRef) return res.status(400).json({ error: 'Transaction number is required.' })
  if (!EXTENSIONS[req.file?.mimetype]) return res.status(400).json({ error: 'Upload a PNG or JPEG payment screenshot.' })

  try {
    const supabase = getSupabaseAdmin()
    const screenshotPath = `test-series/${randomUUID()}.${EXTENSIONS[req.file.mimetype]}`
    const { error } = await supabase.storage
      .from(STORAGE_BUCKET)
      .upload(screenshotPath, req.file.buffer, { contentType: req.file.mimetype })
    if (error) throw error

    try {
      await prisma.testSeriesRegistration.create({ data: { ...data, amount: BATCH_FEES[data.batchType], screenshotPath } })
    } catch (err) {
      await supabase.storage.from(STORAGE_BUCKET).remove([screenshotPath])
      if (err.code === 'P2002') {
        return res.status(409).json({ error: 'This transaction number has already been submitted.' })
      }
      throw err
    }
    res.status(201).json({ ok: true })
  } catch (err) {
    console.error('Failed to save test series registration:', err)
    res.status(500).json({ error: 'Failed to submit your registration.' })
  }
})


router.get('/', requireAdmin, async (req, res) => {
  try {
    res.json(await prisma.testSeriesRegistration.findMany({ orderBy: { createdAt: 'desc' } }))
  } catch (err) {
    console.error('Failed to list test series registrations:', err)
    res.status(500).json({ error: 'Failed to list test series registrations.' })
  }
})

router.get('/:id/screenshot/signed-url', requireAdmin, async (req, res) => {
  try {
    const row = await prisma.testSeriesRegistration.findUnique({ where: { id: req.params.id } })
    if (!row) return res.status(404).json({ error: 'Registration not found.' })

    const { data, error } = await getSupabaseAdmin()
      .storage.from(STORAGE_BUCKET)
      .createSignedUrl(row.screenshotPath, 30 * 60)
    if (error) throw error

    res.json({ url: data.signedUrl })
  } catch (err) {
    console.error('Failed to create screenshot signed URL:', err)
    res.status(500).json({ error: 'Failed to open the screenshot.' })
  }
})

router.patch('/:id/status', requireAdmin, async (req, res) => {
  const { status } = req.body
  const reason = String(req.body.rejectionReason || '').trim()

  if (!['verified', 'rejected'].includes(status)) {
    return res.status(400).json({ error: 'status must be verified or rejected.' })
  }
  if (status === 'rejected' && !reason) {
    return res.status(400).json({ error: 'A rejection reason is required.' })
  }

  try {
    const existing = await prisma.testSeriesRegistration.findUnique({ where: { id: req.params.id } })
    if (!existing) return res.status(404).json({ error: 'Registration not found.' })

    const row = await prisma.testSeriesRegistration.update({
      where: { id: existing.id },
      data: {
        status,
        verifiedByEmail: req.admin.email,
        verifiedAt: new Date(),
        rejectionReason: status === 'rejected' ? reason : null,
      },
    })

    await logAudit({
      adminEmail: req.admin.email,
      action: status === 'verified' ? 'TEST_SERIES_VERIFIED' : 'TEST_SERIES_REJECTED',
      oldStatus: existing.status,
      newStatus: status,
      remarks: status === 'rejected' ? reason : null,
      newValue: { testSeriesRegistrationId: row.id },
    })

    // A failed email must not undo the decision; tell the admin instead.
    let emailSent = true
    try {
      await sendTestSeriesDecisionEmail(row)
    } catch (emailErr) {
      emailSent = false
      console.error('Test series status saved but email failed:', emailErr)
    }

    res.json({ ...row, emailSent })
  } catch (err) {
    console.error('Failed to update test series registration:', err)
    res.status(500).json({ error: 'Failed to update the status.' })
  }
})

export default router
