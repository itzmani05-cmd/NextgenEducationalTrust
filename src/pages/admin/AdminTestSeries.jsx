import { useEffect, useState } from 'react'
import { toast } from 'react-toastify'
import { CheckCircle2, Clock, Search, Users, XCircle } from 'lucide-react'
import ConfirmDialog from '../../components/admin/ConfirmDialog.jsx'
import { useAdminAuth } from '../../context/AdminAuthContext.jsx'
import { listTestSeriesRegistrations, getTestSeriesScreenshotUrl, updateTestSeriesStatus, AuthError } from '../../utils/adminApi.js'
import ErrorBanner from '../../components/admin/ErrorBanner.jsx'
import Pagination from '../../components/admin/Pagination.jsx'

const COLUMNS = ['Applicant', 'Contact', 'Exam', 'Payment', 'Status', 'Actions']

const FILTERS = [
  { value: '', label: 'All', icon: Users, accent: 'bg-blue-50 text-brand-navy' },
  { value: 'pending', label: 'Pending', icon: Clock, accent: 'bg-amber-50 text-amber-700' },
  { value: 'verified', label: 'Verified', icon: CheckCircle2, accent: 'bg-green-50 text-green-700' },
  { value: 'rejected', label: 'Rejected', icon: XCircle, accent: 'bg-red-50 text-red-700' },
]

const STATUS_CLASSES = {
  pending: 'bg-amber-100 text-amber-800',
  verified: 'bg-green-100 text-green-800',
  rejected: 'bg-red-100 text-red-800',
}

// dob is stored as YYYY-MM-DD; reorder it without Date() to avoid timezone shifts.
const formatDob = (dob) => dob.split('-').reverse().join('/')

export default function AdminTestSeries() {
  const { token, logout } = useAdminAuth()
  const [rows, setRows] = useState([])
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [savingId, setSavingId] = useState(null)
  const [decision, setDecision] = useState(null) // { row, status } while the popup is open
  const [reason, setReason] = useState('')

  const fail = (err) => (err instanceof AuthError ? logout() : setError(err.message))

  useEffect(() => {
    let cancelled = false
    listTestSeriesRegistrations(token)
      .then((data) => !cancelled && setRows(data))
      .catch((err) => !cancelled && fail(err))
      .finally(() => !cancelled && setLoading(false))
    return () => {
      cancelled = true
    }
  }, [token, logout])

  const askStatus = (row, status) => {
    setReason('')
    setDecision({ row, status })
  }

  const confirmStatus = async () => {
    const { row, status } = decision
    setDecision(null)
    setError('')
    setSavingId(row.id)
    try {
      const updated = await updateTestSeriesStatus(token, row.id, status, reason.trim())
      setRows((prev) => prev.map((r) => (r.id === row.id ? updated : r)))
      if (updated.emailSent) toast.success(`Marked as ${status}. Email sent to ${row.email}.`)
      else toast.warn(`Marked as ${status}, but the email to ${row.email} could not be sent.`)
    } catch (err) {
      if (err instanceof AuthError) logout()
      else toast.error(err.message)
    } finally {
      setSavingId(null)
    }
  }

  const viewScreenshot = async (id) => {
    setError('')
    // Open the tab during the click, so the browser does not block it as a pop-up.
    const tab = window.open('', '_blank')
    try {
      const { url } = await getTestSeriesScreenshotUrl(token, id)
      if (tab) {
        tab.opener = null
        tab.location = url
      }
    } catch (err) {
      tab?.close()
      fail(err)
    }
  }

  const q = search.trim().toLowerCase()
  const filtered = rows.filter(
    (r) =>
      (!statusFilter || r.status === statusFilter) &&
      [r.fullName, r.email, r.whatsapp, r.transactionRef].some((v) => v.toLowerCase().includes(q)),
  )
  const currentPage = Math.min(page, Math.max(1, Math.ceil(filtered.length / pageSize)))
  const visible = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize)

  return (
    <div className="max-w-7xl 3xl:max-w-[1600px] mx-auto px-6 py-10">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-brand-navy">Test Series Registrations</h1>
        <p className="text-brand-muted text-sm mt-1">Review payment proofs and confirm each applicant's registration.</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {FILTERS.map(({ value, label, icon: Icon, accent }) => (
          <button
            key={label}
            type="button"
            aria-pressed={statusFilter === value}
            onClick={() => {
              setStatusFilter(value)
              setPage(1)
            }}
            className={`flex items-center gap-3 text-left bg-white rounded-xl border p-4 shadow-sm transition-all hover:shadow-md ${
              statusFilter === value ? 'border-brand-navy ring-1 ring-brand-navy' : 'border-brand-border'
            }`}
          >
            <span className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${accent}`}>
              <Icon className="w-5 h-5" />
            </span>
            <span>
              <span className="block text-2xl font-bold text-brand-text leading-tight tabular-nums">
                {loading ? '–' : rows.filter((r) => !value || r.status === value).length}
              </span>
              <span className="block text-xs font-medium text-brand-muted">{label}</span>
            </span>
          </button>
        ))}
      </div>

      <ErrorBanner message={error} />

      <div className="bg-white border border-brand-border rounded-xl shadow-sm overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-brand-border">
          <p className="text-sm font-semibold text-brand-text">
            {loading ? 'Loading…' : `${filtered.length} ${filtered.length === 1 ? 'registration' : 'registrations'}`}
          </p>
          <label className="relative block w-full sm:w-80">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-brand-muted" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
              placeholder="Search name, email, phone or transaction"
              aria-label="Search registrations"
              className="w-full rounded-lg border border-brand-border bg-white pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-navy/30"
            />
          </label>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-brand-border bg-brand-surface/60 text-left text-xs text-brand-muted uppercase tracking-wide">
                {COLUMNS.map((c) => (
                  <th key={c} className="px-5 py-3 font-semibold">{c}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {!loading && !error && filtered.length === 0 && (
                <tr>
                  <td colSpan={COLUMNS.length} className="px-5 py-10 text-center text-brand-muted">
                    No registrations found.
                  </td>
                </tr>
              )}
              {visible.map((r) => (
                <tr key={r.id} className="border-b border-brand-border last:border-0 text-brand-text align-top hover:bg-brand-surface">
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <span aria-hidden="true" className="w-9 h-9 rounded-full bg-brand-navy/10 text-brand-navy text-xs font-bold flex items-center justify-center shrink-0">
                        {r.fullName.split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase()}
                      </span>
                      <div>
                        <span className="block font-semibold">{r.fullName}</span>
                        <span className="block text-xs text-brand-muted mt-0.5">DOB {formatDob(r.dob)}</span>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3">
                    <a href={`mailto:${r.email}`} className="block break-all hover:underline">{r.email}</a>
                    <a
                      href={`https://wa.me/91${r.whatsapp}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block text-xs font-semibold text-green-700 mt-0.5 hover:underline"
                    >
                      WhatsApp {r.whatsapp}
                    </a>
                  </td>
                  <td className="px-5 py-3">
                    <span className="block">{r.examName}</span>
                    <span className="block text-xs text-brand-muted mt-0.5">Applied {new Date(r.createdAt).toLocaleDateString('en-IN')}</span>
                  </td>
                  <td className="px-5 py-3">
                    <span className="block font-semibold">₹{(r.amount ?? 1000).toLocaleString('en-IN')}</span>
                    <span className="block text-xs text-brand-muted">{r.batchType === 'previous' ? 'Previous batch (C Cube)' : 'New student'}</span>
                    <span className="block font-mono text-xs break-all mt-0.5">{r.transactionRef}</span>
                    <button type="button" onClick={() => viewScreenshot(r.id)} className="text-xs font-semibold text-brand-navy mt-1 hover:underline">
                      View screenshot
                    </button>
                  </td>
                  <td className="px-5 py-3">
                    <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${STATUS_CLASSES[r.status]}`}>
                      {r.status}
                    </span>
                    {r.rejectionReason && <span className="block text-xs text-brand-muted mt-1">{r.rejectionReason}</span>}
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex gap-2">
                      {r.status !== 'verified' && (
                        <button
                          type="button"
                          onClick={() => askStatus(r, 'verified')}
                          disabled={savingId === r.id}
                          className="rounded-lg bg-green-700 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-40"
                        >
                          Verify
                        </button>
                      )}
                      {r.status !== 'rejected' && (
                        <button
                          type="button"
                          onClick={() => askStatus(r, 'rejected')}
                          disabled={savingId === r.id}
                          className="rounded-lg border border-red-700 px-3 py-1.5 text-xs font-semibold text-red-700 disabled:opacity-40"
                        >
                          Reject
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pagination
          page={currentPage}
          pageSize={pageSize}
          total={filtered.length}
          onPageChange={setPage}
          onPageSizeChange={(n) => {
            setPageSize(n)
            setPage(1)
          }}
          itemLabel="registrations"
        />
      </div>

      <ConfirmDialog
        open={Boolean(decision)}
        title={decision?.status === 'verified' ? 'Verify payment' : 'Reject payment'}
        message={
          decision?.status === 'verified'
            ? `Mark the payment from ${decision?.row.fullName} as verified? An email will be sent to ${decision?.row.email}.`
            : `Why are you rejecting the payment from ${decision?.row.fullName}? This reason is emailed to ${decision?.row.email}.`
        }
        confirmLabel={decision?.status === 'verified' ? 'Verify' : 'Reject'}
        tone={decision?.status === 'rejected' ? 'danger' : 'default'}
        confirmDisabled={decision?.status === 'rejected' && !reason.trim()}
        onConfirm={confirmStatus}
        onCancel={() => setDecision(null)}
      >
        {decision?.status === 'rejected' && (
          <textarea
            autoFocus
            rows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            aria-label="Rejection reason"
            placeholder="Reason for rejection"
            className="mt-3 w-full rounded-lg border border-brand-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-navy/30"
          />
        )}
      </ConfirmDialog>
    </div>
  )
}
