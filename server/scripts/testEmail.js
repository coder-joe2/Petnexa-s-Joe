// Quick Gmail SMTP smoke test: `npm run test:email` from the server folder.
import { sendEmail } from '../email.js'

const recipient = 'p99705270@gmail.com'
const subject = 'PetNexa SMTP test email'
const text = 'This is a test email from PetNexa confirming that Gmail SMTP is configured correctly.'
const html = `
  <div style="font-family: Arial, sans-serif; line-height: 1.5;">
    <h2>PetNexa SMTP test</h2>
    <p>This is a test email confirming that Gmail SMTP is configured correctly.</p>
  </div>
`

try {
  const info = await sendEmail(recipient, subject, text, html)
  console.log(`Test email accepted by Gmail. Message ID: ${info.messageId}`)
  process.exitCode = 0
} catch (err) {
  console.error('Test email failed:', err?.message ?? err)
  process.exitCode = 1
}
