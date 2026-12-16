import { useEffect, useState } from 'react'
import { useAdminAuth } from '../../context/AdminAuthContext.jsx'
import { listTestSeriesRegistrations, getTestSeriesScreenshotUrl, updateTestSeriesStatus, AuthError } from '../../utils/adminApi.js'
import ErrorBanner from '../../components/admin/ErrorBanner.jsx'
import Pagination from '../../components/admin/Pagination.jsx'

const COLUMNS = ['Name', 'Email', 'WhatsApp', 'Exam', 'Date of Birth', 'Transaction No.', 'Submitted', 'Screenshot', 'Status', 'Actions']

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
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [savingId, setSavingId] = useState(null)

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

  const setStatus = async (row, status) => {
    let reason
    if (status === 'verified') {
      if (!window.confirm(`Mark the payment from ${row.fullName} as verified? An email will be sent to ${row.email}.`)) return
    } else {
      reason = window.prompt(`Reason for rejecting the payment from ${row.fullName} (this is emailed to them):`)?.trim()
      if (!reason) return
    }
    setError('')
    setSavingId(row.id)
    try {
      const updated = await updateTestSeriesStatus(token, row.id, status, reason)
      setRows((prev) => prev.map((r) => (r.id === row.id ? updated : r)))
      if (!updated.emailSent) setError(`Status saved, but the email to ${row.email} could not be sent.`)
    } catch (err) {
      fail(err)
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
  const filtered = rows.filter((r) =>
    [r.fullName, r.email, r.whatsapp, r.transactionRef].some((v) => v.toLowerCase().includes(q)),
  )
  const visible = filtered.slice((page - 1) * pageSize, page * pageSize)

  return (
    <div className="max-w-7xl 3xl:max-w-[1600px] mx-auto px-6 py-10">
      <h1 className="text-2xl font-bold text-brand-navy mb-1">Test Series Registrations</h1>
      <p className="text-brand-muted text-sm mb-6">
        {loading ? 'Loading…' : `${filtered.length} ${filtered.length === 1 ? 'registration' : 'registrations'}`}
      </p>

      <input
        type="search"
        value={search}
        onChange={(e) => {
          setSearch(e.target.value)
          setPage(1)
        }}
        placeholder="Search name, email, phone or transaction number"
        aria-label="Search registrations"
        className="w-full sm:max-w-md mb-4 rounded-lg border border-brand-border bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-navy/30"
      />

      <ErrorBanner message={error} />

      <div className="bg-white border border-brand-border rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-brand-border text-left text-xs text-brand-muted uppercase tracking-wide">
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
                <tr key={r.id} className="border-b border-brand-border last:border-0 text-brand-text">
                  <td className="px-5 py-3 font-medium">{r.fullName}</td>
                  <td className="px-5 py-3">{r.email}</td>
                  <td className="px-5 py-3">{r.whatsapp}</td>
                  <td className="px-5 py-3">{r.examName}</td>
                  <td className="px-5 py-3">{formatDob(r.dob)}</td>
                  <td className="px-5 py-3">{r.transactionRef}</td>
                  <td className="px-5 py-3">{new Date(r.createdAt).toLocaleDateString('en-IN')}</td>
                  <td className="px-5 py-3">
                    <button type="button" onClick={() => viewScreenshot(r.id)} className="font-semibold text-brand-navy hover:underline">
                      View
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
                          onClick={() => setStatus(r, 'verified')}
                          disabled={savingId === r.id}
                          className="rounded-lg bg-green-700 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-40"
                        >
                          Verify
                        </button>
                      )}
                      {r.status !== 'rejected' && (
                        <button
                          type="button"
                          onClick={() => setStatus(r, 'rejected')}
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
          page={page}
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
    </div>
  )
}
