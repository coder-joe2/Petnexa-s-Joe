// Reusable email utility: uses Resend HTTP API (port 443) when RESEND_API_KEY is set,
// or falls back to Gmail SMTP via nodemailer for local development.
// Credentials are read from environment variables only and never sent to the browser.
import './loadEnv.js'
import nodemailer from 'nodemailer'

const RESEND_API_URL = 'https://api.resend.com/emails'
const DEFAULT_RESEND_FROM = 'PetNexa <onboarding@resend.dev>'
const SMTP_HOST = 'smtp.gmail.com'
const SMTP_PORT = 465
const DEFAULT_FROM_NAME = 'PetNexa'

function getResendConfig() {
  const apiKey = (process.env.RESEND_API_KEY ?? '').trim()
  if (!apiKey) return null
  const from = (process.env.RESEND_FROM ?? '').trim() || DEFAULT_RESEND_FROM
  return { apiKey, from }
}

function requireEmailConfig() {
  const user = (process.env.EMAIL_USER ?? '').trim()
  // Google displays App Passwords with spaces; strip them so both forms work.
  const pass = (process.env.EMAIL_PASS ?? '').replace(/\s+/g, '')
  if (!user || !pass) {
    throw new Error('Email service is not configured. Set RESEND_API_KEY or EMAIL_USER/EMAIL_PASS.')
  }
  return { user, pass }
}

function createTransporter() {
  const { user, pass } = requireEmailConfig()
  return nodemailer.createTransport({
    host: SMTP_HOST,
    port: SMTP_PORT,
    secure: true, // implicit TLS/SSL on port 465
    auth: { user, pass },
    connectionTimeout: 15000,
    greetingTimeout: 15000,
    socketTimeout: 30000,
  })
}

async function sendViaResend({ apiKey, from }, to, subject, text, html) {
  const res = await fetch(RESEND_API_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from,
      to: [to],
      subject,
      text: typeof text === 'string' ? text : '',
      ...(typeof html === 'string' && html ? { html } : {}),
    }),
    signal: AbortSignal.timeout(15000),
  })

  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(data?.message || `Resend API failed with status ${res.status}`)
  }
  console.log(`Email sent via Resend to ${to} (id: ${data?.id ?? 'unknown'})`)
  return data
}

/**
 * Sends an email via Resend HTTP API (if configured) or Gmail SMTP.
 * @param {string} to Recipient email address.
 * @param {string} subject Email subject.
 * @param {string} text Plain-text body.
 * @param {string} [html] Optional HTML body.
 * @returns {Promise<unknown>} Send result.
 */
export async function sendEmail(to, subject, text, html) {
  const recipient = typeof to === 'string' ? to.trim() : ''
  const cleanSubject = typeof subject === 'string' ? subject.trim() : ''
  if (!recipient || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient)) {
    throw new Error('A valid recipient email address is required.')
  }
  if (!cleanSubject) {
    throw new Error('An email subject is required.')
  }
  if (!text && !html) {
    throw new Error('An email body (text or html) is required.')
  }

  try {
    const resendConfig = getResendConfig()
    if (resendConfig) {
      return await sendViaResend(resendConfig, recipient, cleanSubject, text, html)
    }

    const { user } = requireEmailConfig()
    const transporter = createTransporter()
    const info = await transporter.sendMail({
      from: `${DEFAULT_FROM_NAME} <${user}>`,
      to: recipient,
      subject: cleanSubject,
      text: typeof text === 'string' ? text : '',
      ...(typeof html === 'string' && html ? { html } : {}),
    })
    console.log(`Email sent successfully to ${recipient} (messageId: ${info.messageId})`)
    return info
  } catch (err) {
    console.error(`Email send failed for ${recipient}:`, err?.message ?? err)
    throw err
  }
}

/**
 * Verifies email configuration/connectivity without sending a message.
 */
export async function verifyEmailConnection() {
  try {
    if (getResendConfig()) {
      console.log('Resend API key configured.')
      return true
    }
    const transporter = createTransporter()
    await transporter.verify()
    console.log('Gmail SMTP connection verified successfully.')
    return true
  } catch (err) {
    console.error('Email verification failed:', err?.message ?? err)
    throw err
  }
}

export default sendEmail
