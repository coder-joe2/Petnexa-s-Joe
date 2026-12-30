import { Router } from 'express'
import bcrypt from 'bcryptjs'
import crypto from 'node:crypto'
import rateLimit from 'express-rate-limit'
import { User, Pet, Vaccine, Activity, PasswordResetOtp } from '../models.js'
import { requireAuth, signToken } from '../middleware.js'
import { toClient } from '../serialize.js'
import { sendEmail } from '../email.js'
import { validatePassword } from '../passwordRules.js'
import { signupRole, withRole } from '../roles.js'
import { isFirebaseAdminConfigured, verifyFirebaseIdToken } from '../firebase.js'

const r = Router()

const OTP_TTL_MS = 10 * 60 * 1000
const OTP_RESEND_COOLDOWN_MS = 60 * 1000
const OTP_MAX_ATTEMPTS = 5
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const forgotLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many password reset requests. Please wait a few minutes and try again.' },
})

const verifyLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many OTP attempts. Please wait a few minutes and try again.' },
})

const resetLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many password reset attempts. Please wait a few minutes and try again.' },
})

const normalizeEmail = (value) => (typeof value === 'string' ? value.trim().toLowerCase() : '')
const cleanText = (value, max = 120) => (typeof value === 'string' ? value.trim().slice(0, max) : '')

const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[ch]))


// Fire-and-forget welcome email: sending it must never delay signup or the Add Pet panel.
function sendWelcomeEmail(user) {
  const firstName = (user.name ?? '').trim().split(/\s+/)[0] || 'there'
  const text = [
    `Hi ${firstName},`,
    '',
    'Welcome to Vetzora! We are delighted to have you and your furry family with us.',
    '',
    'Your account is ready. You can now add and manage your pets, track their vaccinations, create an emergency collar QR, and explore everything Vetzora has to offer.',
    '',
    'Have a wonderful time with your pets!',
    'The Vetzora Team',
  ].join('\n')
  const html = `
    <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #16383f;">
      <h2 style="color: #ea580c;">Welcome to Vetzora!</h2>
      <p>Hi ${escapeHtml(firstName)},</p>
      <p>We are delighted to welcome you to Vetzora.</p>
      <p>Your account is ready. You can now <strong>add and manage your pets</strong>, track their vaccinations, create an emergency collar QR, and explore everything Vetzora has to offer.</p>
      <p>Have a wonderful time with your pets!<br />The Vetzora Team</p>
    </div>
  `
  void sendEmail(user.email, 'Welcome to Vetzora!', text, html).catch((err) => {
    console.error(`[welcome-email] Could not send welcome email to ${user.email}:`, err?.message ?? err)
  })
}

const readOtp = (body) => {
  const raw = body?.otp ?? body?.code
  if (typeof raw === 'string' || typeof raw === 'number') return String(raw).trim()
  return ''
}

// Validates an OTP against the database record (expiry, usage and attempt limits).
async function checkOtp(email, rawOtp) {
  if (!EMAIL_RE.test(email)) return { status: 400, error: 'Enter a valid email address.' }
  if (!/^\d{6}$/.test(rawOtp)) return { status: 400, error: 'Enter the 6-digit OTP sent to your email.' }

  const user = await User.findOne({ email })
  if (!user) return { status: 400, error: 'Invalid or expired OTP. Please request a new one.' }

  const record = await PasswordResetOtp.findOne({ userId: user._id })
  if (!record) return { status: 400, error: 'Invalid or expired OTP. Please request a new one.' }
  if ((record.attempts ?? 0) >= OTP_MAX_ATTEMPTS) {
    return { status: 429, error: 'Too many incorrect attempts. Please request a new OTP.' }
  }
  if (record.used) return { status: 400, error: 'This OTP has already been used. Please request a new one.' }
  if (!record.expiresAt || record.expiresAt.getTime() <= Date.now()) {
    return { status: 400, error: 'This OTP has expired. Please request a new one.' }
  }

  const matches = await bcrypt.compare(rawOtp, record.otpHash)
  if (!matches) {
    record.attempts = (record.attempts ?? 0) + 1
    if (record.attempts >= OTP_MAX_ATTEMPTS) record.used = true
    await record.save()
    if (record.attempts >= OTP_MAX_ATTEMPTS) {
      return { status: 429, error: 'Too many incorrect attempts. Please request a new OTP.' }
    }
    return { status: 400, error: 'Incorrect OTP. Please try again.' }
  }

  return { user, record }
}

r.post('/signup', async (req, res) => {
  const { name, email, phone, city, password, petName, petType } = req.body ?? {}
  if (!email?.trim() || !password) {
    return res.status(400).json({ error: 'Enter your email and password.' })
  }
  const passwordIssue = validatePassword(password)
  if (passwordIssue) return res.status(400).json({ error: passwordIssue })
  // Sign-up is minimal; name, role, phone and city are collected during onboarding.
  const mail = email.trim().toLowerCase()
  if (await User.exists({ email: mail })) {
    return res.status(409).json({ error: 'An account with this email already exists. Log in instead.' })
  }
  const user = await User.create({
    name: cleanText(name, 80), email: mail, phone: (phone ?? '').trim(), city: (city ?? '').trim(),
    passwordHash: await bcrypt.hash(password, 10),
    role: 'pet_owner',
    accountType: 'pet_owner',
    onboardingCompleted: false,
  })
  if (petName?.trim()) {
    await Pet.create({ ownerId: user.id, name: petName.trim(), type: petType || 'Dog', breed: '', gender: 'Male', birthDate: '' })
  }
  res.json({ token: signToken(String(user._id), user.tokenVersion ?? 0), user: withRole(toClient(user.toObject())), created: true })
  // Account is finalized and the app is opening Add Pet: send the welcome invitation without blocking.
  sendWelcomeEmail(user)
})

/**
 * Signs in (or creates) the MongoDB account after Firebase Authentication has
 * verified a Google or Email/Password user. The Firebase ID token is verified
 * server-side and the API still returns the app's own 30-day JWT.
 */
r.post('/firebase', async (req, res) => {
  const { idToken, name, phone, city, petName, petType, password, signUp, role } = req.body ?? {}
  if (typeof idToken !== 'string' || !idToken.trim()) {
    return res.status(400).json({ error: 'Missing Firebase sign-in token.' })
  }
  if (!isFirebaseAdminConfigured()) {
    return res.status(503).json({ error: 'Firebase Authentication is not configured on the server. Set FIREBASE_PROJECT_ID.' })
  }
  const chosenRole = signupRole(role)

  let decoded
  try {
    decoded = await verifyFirebaseIdToken(idToken.trim())
  } catch (err) {
    console.warn('[auth/firebase] Could not verify ID token:', err?.code ?? err?.message ?? err)
    return res.status(401).json({ error: 'Your sign-in expired. Please try again.' })
  }

  const email = normalizeEmail(decoded.email)
  if (!email) {
    return res.status(400).json({ error: 'Your sign-in provider did not share an email address.' })
  }

  const provider = decoded.firebase?.sign_in_provider ?? ''
  const isPasswordSignIn = provider === 'password'
  if (!isPasswordSignIn) {
    if (provider !== 'google.com') {
      return res.status(400).json({ error: 'Unsupported sign-in method.' })
    }
    if (decoded.email_verified !== true) {
      return res.status(400).json({ error: 'Please verify your email address before continuing.' })
    }
  }
  if (isPasswordSignIn && (typeof password !== 'string' || password.length === 0)) {
    return res.status(400).json({ error: 'Password is required for email sign-in.' })
  }

  try {
    let created = false
    let user = await User.findOne({ firebaseUid: decoded.uid })
    if (!user) {
      const byEmail = await User.findOne({ email })
      if (byEmail) {
        if (byEmail.firebaseUid && byEmail.firebaseUid !== decoded.uid) {
          return res.status(409).json({ error: 'This email is already linked to a different sign-in method. Please use your existing login.' })
        }
        if (signUp === true && !byEmail.firebaseUid) {
          return res.status(409).json({ error: 'An account with this email already exists. Log in instead.' })
        }
        user = byEmail
      }
    }

    if (user?.blocked) return res.status(403).json({ error: 'This account is blocked. Contact the Vetzora team.' })

    if (user) {
      if (isPasswordSignIn) {
        if (user.passwordHash) {
          // Keep the local password in sync with custom reset/change-password flows so an
          // old Firebase password can never bypass a reset done inside Vetzora.
          const matches = await bcrypt.compare(password, user.passwordHash)
          if (!matches) return res.status(401).json({ error: 'Incorrect password. Try again.' })
        } else {
          user.passwordHash = await bcrypt.hash(password, 10)
        }
      }
      let changed = false
      if (!user.firebaseUid) {
        user.firebaseUid = decoded.uid
        changed = true
      }
      if (!user.avatar && typeof decoded.picture === 'string' && decoded.picture) {
        user.avatar = decoded.picture
        changed = true
      }
      if (!user.name) {
        // New accounts waiting for onboarding must enter their own name there; only
        // legacy/returning accounts without a name fall back to their email prefix.
        const fallbackName =
          cleanText(name, 80) ||
          cleanText(decoded.name, 80) ||
          (user.onboardingCompleted === false ? '' : email.split('@')[0])
        if (fallbackName) {
          user.name = fallbackName
          changed = true
        }
      }
      if (changed) await user.save()
    } else {
      // Google login must only grant access to an existing account. Signing up with
      // Google (signUp: true) is the only Google path allowed to create a new user.
      if (provider === 'google.com' && signUp !== true) {
        return res.status(404).json({ error: 'User not found or create a account' })
      }
      if (isPasswordSignIn) {
        const passwordIssue = validatePassword(password)
        if (passwordIssue) return res.status(400).json({ error: passwordIssue })
      }
      // Email/password signup sends no name so onboarding can collect it. Google
      // accounts may use the name shared by the provider as a convenient prefill.
      const profileName = cleanText(name, 80) || cleanText(decoded.name, 80)
      user = await User.create({
        name: profileName,
        email,
        phone: cleanText(phone, 30),
        city: cleanText(city, 80),
        avatar: typeof decoded.picture === 'string' ? decoded.picture : '',
        firebaseUid: decoded.uid,
        passwordHash: isPasswordSignIn ? await bcrypt.hash(password, 10) : undefined,
        role: chosenRole ?? 'pet_owner',
        accountType: chosenRole ?? 'pet_owner',
        onboardingCompleted: false,
      })
      created = true
      const safePetName = cleanText(petName, 80)
      if (safePetName) {
        await Pet.create({
          ownerId: user.id,
          name: safePetName,
          type: cleanText(petType, 40) || 'Dog',
          breed: '',
          gender: 'Male',
          birthDate: '',
        })
      }
      sendWelcomeEmail(user)
    }

    const plain = typeof user.toObject === 'function' ? user.toObject() : user
    return res.json({ token: signToken(String(user._id), user.tokenVersion ?? 0), user: withRole(toClient(plain)), created })
  } catch (err) {
    console.error('[auth/firebase]', err)
    if (err?.code === 11000) {
      return res.status(409).json({ error: 'An account with this email already exists. Log in instead.' })
    }
    return res.status(500).json({ error: 'Could not complete sign-in. Please try again.' })
  }
})

r.post('/login', async (req, res) => {
  const { email, password } = req.body ?? {}
  // Lean lookup keeps the login response light; passwordHash is used for the
  // bcrypt comparison and removed by toClient before sending the user back.
  const user = await User.findOne({ email: (email ?? '').trim().toLowerCase() })
    .select('name email phone city avatar savedAlerts createdAt updatedAt passwordHash tokenVersion role accountType blocked mustChangePassword onboardingCompleted')
    .lean()
  if (!user) return res.status(404).json({ error: 'No account found with this email. Create one to get started.' })
  if (!user.passwordHash) {
    return res.status(401).json({ error: 'This account uses Google sign-in. Continue with Google instead.' })
  }
  if (!(await bcrypt.compare(password ?? '', user.passwordHash))) {
    return res.status(401).json({ error: 'Incorrect password. Try again.' })
  }
  if (user.blocked) return res.status(403).json({ error: 'This account is blocked. Contact the Vetzora team.' })
  res.json({ token: signToken(String(user._id), user.tokenVersion ?? 0), user: withRole(toClient(user)) })
})

r.post('/forgot-password', forgotLimiter, async (req, res) => {
  const email = normalizeEmail(req.body?.email)
  if (!EMAIL_RE.test(email)) return res.status(400).json({ error: 'Enter a valid email address.' })

  try {
    const user = await User.findOne({ email }).select('_id name email').lean()
    if (!user) {
      return res.status(404).json({ error: 'No account found with this email. Create one to get started.' })
    }

    const existing = await PasswordResetOtp.findOne({ userId: user._id }).lean()
    if (existing?.sentAt) {
      const elapsed = Date.now() - new Date(existing.sentAt).getTime()
      if (elapsed < OTP_RESEND_COOLDOWN_MS) {
        const retryAfter = Math.max(1, Math.ceil((OTP_RESEND_COOLDOWN_MS - elapsed) / 1000))
        res.set('Retry-After', String(retryAfter))
        return res.status(429).json({
          error: `Please wait ${retryAfter} second${retryAfter === 1 ? '' : 's'} before requesting another OTP.`,
          retryAfter,
        })
      }
    }

    const otp = crypto.randomInt(0, 1000000).toString().padStart(6, '0')
    const otpHash = await bcrypt.hash(otp, 10)
    const expiresAt = new Date(Date.now() + OTP_TTL_MS)
    const record = await PasswordResetOtp.findOneAndUpdate(
      { userId: user._id },
      { $set: { otpHash, expiresAt, used: false, attempts: 0, sentAt: new Date() }, $unset: { usedAt: 1 } },
      { new: true, upsert: true, setDefaultsOnInsert: true },
    )

    const firstName = ((user.name ?? '').trim().split(/\s+/)[0]) || 'there'
    const text = [
      `Hi ${firstName},`,
      '',
      `Your Vetzora password reset OTP is: ${otp}`,
      '',
      'This code expires in 10 minutes. If you did not request a password reset, you can safely ignore this email.',
      '',
      'The Vetzora Team',
    ].join('\n')
    const html = `
      <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #16383f;">
        <h2 style="color: #ea580c;">Your Vetzora password reset code</h2>
        <p>Hi ${escapeHtml(firstName)},</p>
        <p style="font-size: 28px; font-weight: 800; letter-spacing: 6px; color: #16383f;">${otp}</p>
        <p>This code expires in <strong>10 minutes</strong>. If you did not request a password reset, you can safely ignore this email.</p>
        <p>The Vetzora Team</p>
      </div>
    `

    try {
      await sendEmail(user.email, 'Your Vetzora password reset code', text, html)
    } catch {
      // Remove the stored OTP so the user can retry immediately after a mail failure.
      await PasswordResetOtp.deleteOne({ _id: record._id }).catch(() => {})
      return res.status(502).json({ error: 'Could not send the verification email. Please try again shortly.' })
    }

    return res.json({
      ok: true,
      message: 'We sent a 6-digit OTP to your email.',
      expiresIn: OTP_TTL_MS / 1000,
      resendAfter: OTP_RESEND_COOLDOWN_MS / 1000,
    })
  } catch (err) {
    console.error('[forgot-password]', err)
    return res.status(500).json({ error: 'Could not start password reset. Please try again.' })
  }
})

r.post('/verify-otp', verifyLimiter, async (req, res) => {
  const email = normalizeEmail(req.body?.email)
  const otp = readOtp(req.body)
  try {
    const result = await checkOtp(email, otp)
    if (result.error) return res.status(result.status).json({ error: result.error })
    return res.json({ ok: true, message: 'OTP verified.' })
  } catch (err) {
    console.error('[verify-otp]', err)
    return res.status(500).json({ error: 'Could not verify the OTP. Please try again.' })
  }
})

r.post('/reset-password', resetLimiter, async (req, res) => {
  const email = normalizeEmail(req.body?.email)
  const otp = readOtp(req.body)
  const next = req.body?.newPassword ?? req.body?.password ?? req.body?.next
  const passwordIssue = validatePassword(next)
  if (passwordIssue) return res.status(400).json({ error: passwordIssue })

  try {
    const result = await checkOtp(email, otp)
    if (result.error) return res.status(result.status).json({ error: result.error })
    const { user, record } = result

    if (user.blocked) return res.status(403).json({ error: 'This account is blocked. Contact the Vetzora team.' })
    user.passwordHash = await bcrypt.hash(next, 10)
    user.mustChangePassword = false
    // Invalidate old sessions; the response below issues a fresh token for this login.
    user.tokenVersion = (user.tokenVersion ?? 0) + 1
    await user.save()

    record.used = true
    record.usedAt = new Date()
    await record.save()

    return res.json({
      token: signToken(String(user._id), user.tokenVersion),
      user: withRole(toClient(user.toObject())),
    })
  } catch (err) {
    console.error('[reset-password]', err)
    return res.status(500).json({ error: 'Could not reset your password. Please try again.' })
  }
})

r.get('/me', requireAuth, async (req, res) => {
  const user = await User.findById(req.userId).select('-passwordHash -__v -tokenVersion').lean()
  if (!user) return res.status(401).json({ error: 'Please log in again.' })
  res.json(withRole(toClient(user)))
})

r.patch('/profile', requireAuth, async (req, res) => {
  const rawMode = req.body?.accountType ?? req.body?.role
  let workspace
  if (rawMode !== undefined) {
    workspace = signupRole(rawMode)
    if (!workspace) return res.status(400).json({ error: 'Choose Pet Owner or Farmer to continue.' })
  }

  const user = await User.findById(req.userId)
  if (!user) return res.status(401).json({ error: 'Please log in again.' })
  for (const k of ['name', 'phone', 'city', 'avatar', 'savedAlerts']) {
    if (req.body?.[k] !== undefined) user[k] = req.body[k]
  }
  if (typeof req.body?.onboardingCompleted === 'boolean') {
    user.onboardingCompleted = req.body.onboardingCompleted
  }
  if (workspace) {
    user.accountType = workspace
    // Never overwrite admin/owner privilege. Normal accounts mirror the workspace in role;
    // the owner account is also resolved from OWNER_EMAIL by roleOf().
    if (user.role !== 'admin' && user.role !== 'owner') user.role = workspace
  }
  await user.save()
  res.json(withRole(toClient(user.toObject())))
})

r.post('/change-password', requireAuth, async (req, res) => {
  const { current, next } = req.body ?? {}
  const passwordIssue = validatePassword(next)
  if (passwordIssue) return res.status(400).json({ error: passwordIssue })
  const user = await User.findById(req.userId)
  if (!user) return res.status(401).json({ error: 'Please log in again.' })
  if (!user.passwordHash) {
    return res.status(400).json({ error: 'Your account uses Google sign-in and has no password yet. Use Forgot Password to set one.' })
  }
  if (!(await bcrypt.compare(current ?? '', user.passwordHash))) {
    return res.status(401).json({ error: 'Your current password is incorrect.' })
  }
  if (user.mustChangePassword && next === current) {
    return res.status(400).json({ error: 'Choose a password different from the temporary one.' })
  }
  user.passwordHash = await bcrypt.hash(next, 10)
  user.mustChangePassword = false
  user.tokenVersion = (user.tokenVersion ?? 0) + 1
  await user.save()
  res.json({ ok: true, token: signToken(String(user._id), user.tokenVersion) })
})

r.delete('/account', requireAuth, async (req, res) => {
  await Promise.all([
    Pet.deleteMany({ ownerId: req.userId }),
    Vaccine.deleteMany({ ownerId: req.userId }),
    Activity.deleteMany({ ownerId: req.userId }),
    PasswordResetOtp.deleteMany({ userId: req.userId }),
    User.findByIdAndDelete(req.userId),
  ])
  res.json({ ok: true })
})

export default r
