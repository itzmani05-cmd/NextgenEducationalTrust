import { Resend } from 'resend'

let client = null
function getResend() {
  if (client) return client
  const apiKey = process.env.RESEND_API_KEY
  if (!apiKey) throw new Error('RESEND_API_KEY is not set.')
  client = new Resend(apiKey)
  return client
}

export async function sendDonationReceiptEmail(donation, pdfBuffer) {
  const from = process.env.RESEND_FROM_EMAIL || 'NextGen Solutions Educational Trust <onboarding@resend.dev>'

  const { error } = await getResend().emails.send({
    from,
    to: donation.email,
    subject: `Your Donation Receipt — ${donation.receiptNumber}`,
    html: `
      <p>Dear ${donation.fullName},</p>
      <p>Thank you for your generous donation of <strong>₹${donation.amount.toLocaleString('en-IN')}</strong>
      towards <strong>${donation.purpose}</strong>. We truly appreciate your support.</p>
      <p>Your official donation receipt is attached to this email for your records.</p>
      <p>With gratitude,<br/>NextGen Solutions Educational Trust</p>
    `,
    attachments: [
      { filename: `${donation.receiptNumber.replace(/\//g, '-')}.pdf`, content: pdfBuffer.toString('base64') },
    ],
  })

  if (error) throw new Error(error.message || 'Failed to send donation receipt email.')
}

const SITE_URL = process.env.SITE_URL || 'https://nextgen-educational-trust.vercel.app'
const TRUST_SIGNOFF = 'With regards,<br/>NextGen Solutions Educational Trust'

async function send({ to, subject, html, attachments }) {
  const from = process.env.RESEND_FROM_EMAIL || 'NextGen Solutions Educational Trust <onboarding@resend.dev>'
  const { error } = await getResend().emails.send({ from, to, subject, html, attachments })
  if (error) throw new Error(error.message || `Failed to send email: ${subject}`)
}

export async function sendVerificationDecisionEmail(application, status) {
  const isApproved = status === 'approved'
  const subject = isApproved
    ? 'Your Scholarship Application Has Been Approved'
    : 'Update on Your Scholarship Application'

  const body = isApproved
    ? `<p>Great news — your application has been reviewed and <strong>approved</strong>. We will be in touch shortly with the next steps for your fee concession and payment.</p>`
    : `<p>Your application has been reviewed and, unfortunately, was <strong>not approved</strong> at this time. You can check your application for reviewer comments on each document.</p>`

  await send({
    to: application.email,
    subject,
    html: `
      <p>Dear ${application.fullName},</p>
      ${body}
      <p>You can check your full application status here: <a href="${SITE_URL}/status">${SITE_URL}/status</a></p>
      <p>${TRUST_SIGNOFF}</p>
    `,
  })
}

export async function sendPaymentApprovedEmail(application, payment, pdfBuffer) {
  await send({
    to: application.email,
    subject: 'Your Payment Has Been Approved',
    html: `
      <p>Dear ${application.fullName},</p>
      <p>We've confirmed your payment of <strong>₹${Number(payment.amountPaid).toLocaleString('en-IN')}</strong>.
      ${pdfBuffer ? 'Your fee receipt is attached to this email for your records.' : 'Your fee receipt will be issued shortly.'}</p>
      <p>You can check your full application status here: <a href="${SITE_URL}/status">${SITE_URL}/status</a></p>
      <p>${TRUST_SIGNOFF}</p>
    `,
    attachments: pdfBuffer
      ? [{ filename: `${(payment.receiptNumber || 'receipt').replace(/\//g, '-')}.pdf`, content: pdfBuffer.toString('base64') }]
      : undefined,
  })
}

export async function sendPaymentRejectedEmail(application, payment) {
  await send({
    to: application.email,
    subject: 'Action Needed: Your Payment Submission Was Rejected',
    html: `
      <p>Dear ${application.fullName},</p>
      <p>We were unable to verify your recent payment submission. Reason: <strong>${payment.rejectionReason}</strong></p>
      <p>Please resubmit your payment details here: <a href="${SITE_URL}/payment">${SITE_URL}/payment</a></p>
      <p>${TRUST_SIGNOFF}</p>
    `,
  })
}

// Test series details come from a public form, so escape them before putting them in HTML.
const escapeHtml = (value) =>
  String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

const TRUST_WEBSITE_URL = 'https://www.nextgenedutrust.in/'
const TRUST_LOGO_URL = 'https://www.nextgenedutrust.in/logo.png'
// Per-exam settings for the test series email. Keys must match the exam names offered in
// src/routes/testSeries.js (EXAMS). To add an exam, add it there and add an entry here.
// Any exam without an entry falls back to DEFAULT_TEST_SERIES_CONFIG.
const DEFAULT_TEST_SERIES_CONFIG = {
  whatsappUrl: 'https://chat.whatsapp.com/Dx4Qi6RvQ4IEDmD0w63tN5',
  contacts: [
    { name: 'Kaavya', phone: '+91 70103 84318' },
    { name: 'Afsal', phone: '+91 88380 81320' },
  ],
}
const TEST_SERIES_CONFIG = {
  'AE Examination 2027': { ...DEFAULT_TEST_SERIES_CONFIG },
}
const getTestSeriesConfig = (examName) => TEST_SERIES_CONFIG[examName] || DEFAULT_TEST_SERIES_CONFIG

const FONT = "font-family:Arial,Helvetica,sans-serif;"

// Table-based layout with inline styles: the only approach that renders consistently across email clients.
function emailLayout({ preheader, heading, bodyHtml }) {
  return `<!DOCTYPE html>
<html lang="en">
<body style="margin:0;padding:0;background:#f4f4f7;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${preheader}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f7;padding:24px 12px;">
    <tr><td align="center">
      <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#ffffff;border-radius:8px;overflow:hidden;border:1px solid #e5e5ea;">
        <tr><td style="border-top:4px solid #c8102e;padding:28px 32px 16px;text-align:center;">
          <img src="${TRUST_LOGO_URL}" alt="NextGen Solutions Educational Trust" width="90" style="display:inline-block;height:auto;border:0;" />
          <div style="${FONT}font-size:15px;font-weight:bold;color:#222;margin-top:10px;letter-spacing:0.3px;">NextGen Solutions Educational Trust</div>
        </td></tr>
        <tr><td style="padding:8px 32px 0;${FONT}">
          <h1 style="margin:0 0 16px;font-size:22px;line-height:1.3;color:#111;${FONT}">${heading}</h1>
          <div style="font-size:15px;line-height:1.6;color:#333;${FONT}">${bodyHtml}</div>
        </td></tr>
        <tr><td style="padding:24px 32px 28px;${FONT}font-size:15px;line-height:1.6;color:#333;">
          With regards,<br /><strong>NextGen Solutions Educational Trust</strong>
        </td></tr>
        <tr><td style="background:#fafafa;border-top:1px solid #e5e5ea;padding:16px 32px;text-align:center;${FONT}font-size:12px;line-height:1.5;color:#777;">
          <a href="${TRUST_WEBSITE_URL}" style="color:#777;">www.nextgenedutrust.in</a><br />
          This is an automated message regarding your registration.
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`
}

const detailRow = (label, value) =>
  `<tr><td style="padding:8px 0;color:#777;width:40%;${FONT}font-size:14px;">${label}</td><td style="padding:8px 0;color:#111;font-weight:bold;${FONT}font-size:14px;">${value}</td></tr>`

export async function sendTestSeriesDecisionEmail(registration) {
  const isVerified = registration.status === 'verified'
  const name = escapeHtml(registration.fullName)
  const exam = escapeHtml(registration.examName)
  const txn = escapeHtml(registration.transactionRef)
  const batchLabel = registration.batchType === 'previous' ? 'Previous Batch AE Students (C Cube)' : 'New Students'
  const amount = `₹${Number(registration.amount).toLocaleString('en-IN')}`
  const { whatsappUrl, contacts } = getTestSeriesConfig(registration.examName)

  const detailsTable = (statusLabel, statusColor) => `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:20px 0;border-top:1px solid #eee;border-bottom:1px solid #eee;">
      ${detailRow('Test series', exam)}
      ${detailRow('Batch', batchLabel)}
      ${detailRow('Amount paid', amount)}
      ${detailRow('Transaction number', txn)}
      ${detailRow('Payment status', `<span style="color:${statusColor};">${statusLabel}</span>`)}
    </table>`

  const contactList = contacts
    .map((c) => `<li style="margin:2px 0;">${c.name}: <a href="tel:${c.phone.replace(/\s/g, '')}" style="color:#333;">${c.phone}</a></li>`)
    .join('')

  const bodyHtml = isVerified
    ? `<p style="margin:0 0 12px;">Dear ${name},</p>
       <p style="margin:0 0 12px;">Thank you for registering. Your payment for the <strong>${exam}</strong> test series has been verified, and your registration is confirmed.</p>
       ${detailsTable('Verified', '#1a7f37')}
       <h2 style="margin:24px 0 8px;font-size:16px;color:#111;${FONT}">Next step: join the WhatsApp group</h2>
       <p style="margin:0 0 16px;">Kindly join the group. We will share the test series and daily quiz links there.</p>
       <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 20px;"><tr><td style="background:#25d366;border-radius:6px;">
         <a href="${whatsappUrl}" style="display:inline-block;padding:12px 24px;${FONT}font-size:15px;font-weight:bold;color:#ffffff;text-decoration:none;">Join WhatsApp Group</a>
       </td></tr></table>
       <p style="margin:0 0 12px;"><strong>Login details:</strong> to log in to the links we share, use your <strong>email</strong> and your <strong>date of birth</strong> as the password.</p>
       <h2 style="margin:24px 0 8px;font-size:16px;color:#111;${FONT}">Need help?</h2>
       <p style="margin:0 0 4px;">If you face any issues, please contact:</p>
       <ul style="margin:0 0 8px;padding-left:20px;">${contactList}</ul>`
    : `<p style="margin:0 0 12px;">Dear ${name},</p>
       <p style="margin:0 0 12px;">We were unable to verify your payment for the <strong>${exam}</strong> test series.</p>
       ${detailsTable('Not verified', '#c8102e')}
       <p style="margin:0 0 12px;"><strong>Reason:</strong> ${escapeHtml(registration.rejectionReason)}</p>
       <p style="margin:0 0 16px;">Please contact us so we can help.</p>
       <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 8px;"><tr><td style="background:#c8102e;border-radius:6px;">
         <a href="${SITE_URL}/contact" style="display:inline-block;padding:12px 24px;${FONT}font-size:15px;font-weight:bold;color:#ffffff;text-decoration:none;">Contact Us</a>
       </td></tr></table>`

  await send({
    to: registration.email,
    subject: isVerified ? 'Your Test Series Registration Is Confirmed' : 'Action Needed: Your Test Series Payment',
    html: emailLayout({
      preheader: isVerified
        ? 'Your payment is verified. Join the WhatsApp group to get started.'
        : 'We could not verify your payment. Please contact us.',
      heading: isVerified ? 'Registration Confirmed' : 'Payment Could Not Be Verified',
      bodyHtml,
    }),
  })
}
