import { useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'react-toastify'
import { ArrowLeft, CheckCircle2 } from 'lucide-react'
import SEO from '../components/SEO.jsx'
import TextField from '../components/apply/fields/TextField.jsx'
import SelectField from '../components/apply/fields/SelectField.jsx'
import qrCode from '../assests/TestSeriesQR.jpeg'
import { submitTestSeriesRegistration } from '../utils/api.js'

const EXAM_OPTIONS = [{ value: 'AE Examination 2027', label: 'AE Examination 2027' }]
// Fees in rupees. The server sets the real amount from batchType; keep in sync with BATCH_FEES in server/src/routes/testSeries.js.
const BATCH_OPTIONS = [
  { value: 'new', label: 'New Students', fee: 1000 },
  { value: 'previous', label: 'Previous Batch AE Students (C Cube)', fee: 500 },
]
const MAX_SCREENSHOT_SIZE = 5 * 1024 * 1024

const CONTACTS = [
  { name: 'Afsal', phone: '+91 88380 81320' },
  { name: 'Kaavya', phone: '+91 70103 84318' },
]

const initialForm = {
  fullName: '',
  email: '',
  whatsapp: '',
  examName: EXAM_OPTIONS[0].value,
  batchType: BATCH_OPTIONS[0].value,
  dob: '',
  transactionRef: '',
  screenshot: null,
}

const buttonClasses =
  'w-full bg-brand-rust text-white font-semibold text-sm py-3.5 rounded-lg hover:bg-brand-rustDark transition-colors disabled:opacity-40 disabled:cursor-not-allowed'

export default function TestSeries() {
  const [form, setForm] = useState(initialForm)
  const [step, setStep] = useState(1)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const fee = BATCH_OPTIONS.find((o) => o.value === form.batchType).fee

  const set = (field) => (value) => {
    setForm((prev) => ({ ...prev, [field]: value }))
    setError('')
  }

  const goToPayment = (e) => {
    e.preventDefault()
    if (!form.fullName.trim()) return setError('Enter your name.')
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) return setError('Enter a valid email address.')
    if (form.whatsapp.length !== 10) return setError('Enter a valid 10-digit WhatsApp number.')
    if (!form.dob) return setError('Enter your date of birth.')
    setError('')
    setStep(2)
    window.scrollTo(0, 0)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.transactionRef.trim()) return setError('Enter the transaction number.')
    if (!form.screenshot) return setError('Upload the payment screenshot.')
    if (form.screenshot.size > MAX_SCREENSHOT_SIZE) return setError('Screenshot is too large. The maximum size is 5MB.')
    setSubmitting(true)
    try {
      await submitTestSeriesRegistration(form)
      setStep(3)
      toast.success('Registration submitted.')
      window.scrollTo(0, 0)
    } catch (err) {
      toast.error(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="bg-white">
      <SEO
        title="Apply for Test Series | NextGen Solutions Educational Trust"
        description="Register for the C3 Educational Platform test series."
        path="/test-series"
      />
      <section className="max-w-3xl mx-auto px-4 py-4">
        <h1 className="font-serif text-2xl md:text-3xl text-brand-ink text-center">Apply for Test Series</h1>
        {step < 3 && <p className="text-sm text-brand-muted text-center mb-3">Step {step} of 2</p>}

        {step === 1 && (
          <form onSubmit={goToPayment} noValidate className="question-counter bg-brand-cream rounded-2xl p-5 border border-brand-border grid sm:grid-cols-2 gap-3">
            <TextField label="Name" required value={form.fullName} onChange={set('fullName')} />
            <TextField label="Email ID" type="email" required value={form.email} onChange={set('email')} />
            <TextField
              label="Phone Number (WhatsApp)"
              type="tel"
              required
              value={form.whatsapp}
              onChange={(v) => set('whatsapp')(v.replace(/\D/g, '').slice(0, 10))}
              placeholder="10-digit WhatsApp number"
            />
            <SelectField label="Exam Name" required value={form.examName} onChange={set('examName')} options={EXAM_OPTIONS} />
            <SelectField label="Type of Batch" required value={form.batchType} onChange={set('batchType')} options={BATCH_OPTIONS} />
            <TextField label="Date of Birth" type="date" required value={form.dob} onChange={set('dob')} />
            {error && <p className="text-sm text-brand-red sm:col-span-2">{error}</p>}
            <button type="submit" className={`${buttonClasses} sm:col-span-2`}>Next Step</button>
          </form>
        )}

        {step === 2 && (
          <form onSubmit={handleSubmit} noValidate className="bg-brand-cream rounded-2xl p-5 border border-brand-border grid sm:grid-cols-2 gap-5 items-center">
            <div className="flex flex-col items-center text-center">
              <p className="text-sm text-brand-muted">Amount to pay</p>
              <p className="font-serif text-3xl text-brand-ink mb-2">₹{fee.toLocaleString('en-IN')}</p>
              <img src={qrCode} alt="Scan to pay via UPI" className="h-[42vh] max-h-96 w-auto max-w-full object-contain rounded-xl border border-brand-border" />
              <p className="text-xs text-brand-muted mt-2">Scan with any UPI app to pay ₹{fee.toLocaleString('en-IN')}, then fill in the details below.</p>
            </div>
            <div className="space-y-3">
              <TextField label="Transaction Number" required value={form.transactionRef} onChange={set('transactionRef')} placeholder="UPI Ref / UTR number" />
              <label className="block">
                <span className="block text-sm font-medium text-brand-text mb-1.5">
                  Payment Screenshot <span className="text-brand-red">*</span>
                </span>
                <input
                  type="file"
                  accept="image/png,image/jpeg"
                  onChange={(e) => set('screenshot')(e.target.files?.[0] || null)}
                  className="w-full text-sm text-brand-muted"
                />
                <span className="block text-xs text-brand-muted mt-1">
                  {form.screenshot ? `Selected: ${form.screenshot.name}` : 'PNG or JPEG, up to 5MB.'}
                </span>
              </label>
              {error && <p className="text-sm text-brand-red">{error}</p>}
              <button type="submit" disabled={submitting} className={buttonClasses}>
                {submitting ? 'Submitting…' : 'Submit'}
              </button>
              {submitting && (
                <p className="text-xs text-brand-muted text-center" role="status">
                  Please wait a moment, we will send the email to you.
                </p>
              )}
              <button type="button" onClick={() => { setError(''); setStep(1) }} disabled={submitting} className="w-full text-sm font-semibold text-brand-muted">
                Back
              </button>
            </div>
          </form>
        )}

        {step === 3 && (
          <div className="max-w-lg mx-auto mt-3 bg-brand-cream rounded-2xl border border-brand-border p-6 text-center">
            <CheckCircle2 className="w-14 h-14 mx-auto text-green-600" aria-hidden="true" />
            <h2 className="font-serif text-2xl text-brand-ink mt-3">Registration Submitted</h2>
            <p className="text-sm text-brand-muted mt-1">Thank you, {form.fullName}.</p>
            <span className="inline-block mt-3 rounded-full bg-amber-100 text-amber-800 text-xs font-semibold px-3 py-1">
              Payment verification pending
            </span>

            <dl className="mt-4 bg-white rounded-xl border border-brand-border divide-y divide-brand-border text-left text-sm">
              {[
                ['Exam', form.examName],
                ['Batch', BATCH_OPTIONS.find((o) => o.value === form.batchType).label],
                ['Amount', `₹${fee.toLocaleString('en-IN')}`],
                ['Transaction No.', form.transactionRef],
                ['Email', form.email],
                ['WhatsApp', form.whatsapp],
              ].map(([label, value]) => (
                <div key={label} className="flex justify-between gap-4 px-4 py-2.5">
                  <dt className="text-brand-muted">{label}</dt>
                  <dd className="font-semibold text-brand-ink text-right break-all">{value}</dd>
                </div>
              ))}
            </dl>

            <p className="text-sm text-brand-muted mt-4">
              We will check your payment, and you will receive an email within two days. For questions, contact us below.
            </p>
            <Link
              to="/platform"
              className="mt-4 inline-flex items-center gap-2 bg-brand-rust text-white px-6 py-3 rounded-lg text-sm font-semibold hover:bg-brand-rustDark transition-colors"
            >
              <ArrowLeft className="w-4 h-4" /> Back to C³ Platform
            </Link>
          </div>
        )}

        <div className="mt-3 rounded-2xl border border-brand-border px-4 py-3 text-center">
          <h2 className="font-serif text-base text-brand-ink mb-1">Test Series Contact</h2>
          <ul className="flex flex-wrap justify-center gap-x-8 gap-y-1">
            {CONTACTS.map(({ name, phone }) => (
              <li key={phone}>
                <span className="text-sm text-brand-muted mr-2">{name}</span>
                <a href={`tel:${phone.replace(/ /g, '')}`} className="text-sm font-semibold text-brand-rust hover:underline">
                  {phone}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  )
}
