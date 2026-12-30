import mongoose from 'mongoose'
import crypto from 'crypto'

const { Schema, model } = mongoose

// Every JSON response uses `id` (not `_id`) and never leaks the password hash.
const json = {
  virtuals: true,
  versionKey: false,
  transform: (_doc, ret) => {
    delete ret._id
    delete ret.passwordHash
    delete ret.tokenVersion
    delete ret.firebaseUid
    if (ret.createdAt && !ret.time) ret.time = ret.createdAt
    return ret
  },
}
const opts = { timestamps: true, toJSON: json }

const userSchema = new Schema({
  name: String,
  // unique creates the lookup index used by login/signup.
  email: { type: String, unique: true, lowercase: true, trim: true },
  phone: String,
  city: String,
  avatar: String,
  passwordHash: String,
  // Firebase Auth UID. Sparse so older/local-only accounts without it are allowed.
  firebaseUid: { type: String, unique: true, sparse: true },
  savedAlerts: { type: [String], default: [] },
  // Bumped on password changes/resets so tokens issued before the change stop working.
  tokenVersion: { type: Number, default: 0 },
  // The owner is chosen by the OWNER_EMAIL env variable, never stored or set from the website.
  // 'user' stays in the enum so older accounts remain readable; roleOf maps them to pet_owner.
  role: { type: String, enum: ['user', 'pet_owner', 'farmer', 'admin'], default: 'pet_owner' },
  // Active workspace (Pet Owner or Farmer). Admin/owner privilege stays in `role`
  // so switching workspaces never overwrites admin access.
  accountType: { type: String, enum: ['pet_owner', 'farmer'] },
  blocked: { type: Boolean, default: false },
  mustChangePassword: { type: Boolean, default: false },
  // New accounts start onboarding until the welcome/profile/animal/tour flow is finished.
  onboardingCompleted: { type: Boolean, default: true },
}, opts)

export const User = model('User', userSchema)

const passwordResetOtpSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  otpHash: { type: String, required: true },
  expiresAt: { type: Date, required: true },
  used: { type: Boolean, default: false },
  attempts: { type: Number, default: 0 },
  sentAt: { type: Date, default: Date.now },
  usedAt: Date,
}, opts)
// Automatically remove expired OTP records; route handlers also check expiresAt explicitly.
passwordResetOtpSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 })

export const PasswordResetOtp = model('PasswordResetOtp', passwordResetOtpSchema)

const petSchema = new Schema({
  ownerId: { type: Schema.Types.ObjectId, ref: 'User' },
  name: String,
  type: String,
  breed: { type: String, default: '' },
  gender: { type: String, default: 'Male' },
  birthDate: { type: String, default: '' },
  photo: { type: String, default: '' },
  emergency: Schema.Types.Mixed,
  isLost: { type: Boolean, default: false },
  // Keeps Pet Owner profiles and Farmer livestock profiles separate under one account.
  workspace: { type: String, enum: ['pet_owner', 'farmer'], default: 'pet_owner' },
  publicId: { type: String, unique: true, default: () => crypto.randomBytes(6).toString('hex') },
}, opts)
// Covers the pet-list query and its createdAt sort without an in-memory sort.
petSchema.index({ ownerId: 1, createdAt: 1 })

export const Pet = model('Pet', petSchema)

const vaccineSchema = new Schema({
  ownerId: { type: Schema.Types.ObjectId, ref: 'User' },
  petId: { type: String },
  name: String,
  dueDate: String,
  givenDate: String,
  emoji: String,
  reminder: { type: Boolean, default: true },
  reminderTime: String,
}, opts)
// Covers list-by-owner, list-by-owner+pet and cascade delete by pet.
vaccineSchema.index({ ownerId: 1, petId: 1 })

export const Vaccine = model('Vaccine', vaccineSchema)

// One row of the vaccine schedule CSV. An empty breed means the row applies to all breeds.
const vaccineRuleSchema = new Schema({
  petType: { type: String, required: true },
  breed: { type: String, default: '' },
  vaccine: { type: String, required: true },
  ageWeeks: { type: Number, required: true },
  repeatMonths: { type: Number, default: 0 },
  notes: { type: String, default: '' },
}, opts)

export const VaccineRule = model('VaccineRule', vaccineRuleSchema)

const commentSchema = new Schema({ author: String, text: String }, { toJSON: json })

const postSchema = new Schema({
  authorId: String,
  author: String,
  // Public workspace role at the time of posting, used for Pet Owner / Farmer badges.
  authorRole: { type: String, enum: ['pet_owner', 'farmer'], default: 'pet_owner' },
  text: String,
  tag: String,
  likedBy: { type: [String], default: [] },
  comments: { type: [commentSchema], default: [] },
}, opts)
postSchema.index({ authorId: 1 })

export const Post = model('Post', postSchema)

const alertSchema = new Schema({
  petType: String,
  breed: String,
  count: Number,
  city: String,
  date: String,
  author: String,
}, opts)

export const Alert = model('Alert', alertSchema)

const productSchema = new Schema({
  // String ids keep the original pr1..pr10 ids, so existing carts keep working.
  _id: { type: String, default: () => crypto.randomBytes(8).toString('hex') },
  name: { type: String, required: true },
  category: { type: String, enum: ['Food', 'Toys', 'Care', 'Beds', 'Wear'], required: true },
  price: { type: Number, required: true, min: 0 },
  blurb: { type: String, default: '' },
  imageUrl: { type: String, default: '' },
  affiliateUrl: { type: String, default: '' },
  icon: { type: String, default: 'gift' },
  tone: { type: String, default: 'bg-brand-100 text-brand-700' },
  rating: { type: Number, default: 4.5 },
}, opts)

export const Product = model('Product', productSchema)

const activitySchema = new Schema({
  ownerId: { type: Schema.Types.ObjectId, ref: 'User' },
  name: String,
  animalType: String,
  entries: { type: [Schema.Types.Mixed], default: [] },
}, opts)
activitySchema.index({ ownerId: 1, createdAt: 1 })

export const Activity = model('Activity', activitySchema)

// Remembers one-time jobs, so deleted starter products do not come back on restart.
export const Flag = model('Flag', new Schema({ _id: String }))
