// Reusable Gmail SMTP email utility.
// Credentials are read from server/.env only and never sent to the browser.
import './loadEnv.js'
import nodemailer from 'nodemailer'

const SMTP_HOST = 'smtp.gmail.com'
const SMTP_PORT = 465
const DEFAULT_FROM_NAME = 'PetNexa'

function requireEmailConfig() {
  const user = (process.env.EMAIL_USER ?? '').trim()
  // Google displays App Passwords with spaces; strip them so both forms work.
  const pass = (process.env.EMAIL_PASS ?? '').replace(/\s+/g, '')
  if (!user || !pass) {
    throw new Error('Email service is not configured. Set EMAIL_USER and EMAIL_PASS in server/.env.')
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

/**
 * Sends an email through Gmail SMTP.
 * @param {string} to Recipient email address.
 * @param {string} subject Email subject.
 * @param {string} text Plain-text body.
 * @param {string} [html] Optional HTML body.
 * @returns {Promise<import('nodemailer').SentMessageInfo>} Nodemailer send result.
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
 * Verifies Gmail SMTP authentication/connectivity without sending a message.
 */
export async function verifyEmailConnection() {
  try {
    const transporter = createTransporter()
    await transporter.verify()
    console.log('Gmail SMTP connection verified successfully.')
    return true
  } catch (err) {
    console.error('Gmail SMTP verification failed:', err?.message ?? err)
    throw err
  }
}

export default sendEmail
