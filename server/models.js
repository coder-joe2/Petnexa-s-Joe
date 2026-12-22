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
    if (ret.createdAt && !ret.time) ret.time = ret.createdAt
    return ret
  },
}
const opts = { timestamps: true, toJSON: json }

export const User = model('User', new Schema({
  name: String,
  email: { type: String, unique: true, lowercase: true, trim: true },
  phone: String,
  city: String,
  avatar: String,
  passwordHash: String,
  savedAlerts: { type: [String], default: [] },
}, opts))

export const Pet = model('Pet', new Schema({
  ownerId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
  name: String,
  type: String,
  breed: { type: String, default: '' },
  gender: { type: String, default: 'Male' },
  birthDate: { type: String, default: '' },
  emergency: Schema.Types.Mixed,
  isLost: { type: Boolean, default: false },
  publicId: { type: String, unique: true, default: () => crypto.randomBytes(6).toString('hex') },
}, opts))

export const Vaccine = model('Vaccine', new Schema({
  ownerId: { type: Schema.Types.ObjectId, index: true },
  petId: { type: String, index: true },
  name: String,
  dueDate: String,
  givenDate: String,
}, opts))

const commentSchema = new Schema({ author: String, text: String }, { toJSON: json })

export const Post = model('Post', new Schema({
  authorId: String,
  author: String,
  text: String,
  tag: String,
  likedBy: { type: [String], default: [] },
  comments: { type: [commentSchema], default: [] },
}, opts))

export const Alert = model('Alert', new Schema({
  petType: String,
  breed: String,
  count: Number,
  city: String,
  date: String,
  author: String,
}, opts))
