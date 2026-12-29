import { Router } from 'express'
import mongoose from 'mongoose'
import { Post, User } from '../models.js'
import { requireAuth } from '../middleware.js'
import { accountTypeOf } from '../roles.js'

const r = Router()
r.use(requireAuth)

const publicRoleOf = (user) => (accountTypeOf(user) === 'farmer' ? 'farmer' : 'pet_owner')

async function serializePost(post) {
  const data = typeof post.toJSON === 'function' ? post.toJSON() : post
  let authorRole = data.authorRole === 'farmer' ? 'farmer' : 'pet_owner'
  if (data.authorId && mongoose.isValidObjectId(data.authorId)) {
    const author = await User.findById(data.authorId).select('role accountType').lean()
    if (author) authorRole = publicRoleOf(author)
  }
  return { ...data, authorRole }
}

r.get('/', async (_req, res) => {
  const posts = await Post.find().sort({ createdAt: -1 }).limit(100)
  const authorIds = [...new Set(posts
    .map((post) => post.authorId)
    .filter((authorId) => authorId && mongoose.isValidObjectId(authorId)))]
  const roleById = new Map()
  if (authorIds.length > 0) {
    const users = await User.find({ _id: { $in: authorIds } }).select('role accountType').lean()
    for (const user of users) roleById.set(String(user._id), publicRoleOf(user))
  }
  res.json(posts.map((post) => {
    const data = typeof post.toJSON === 'function' ? post.toJSON() : post
    const authorRole = roleById.get(String(data.authorId))
      ?? (data.authorRole === 'farmer' ? 'farmer' : 'pet_owner')
    return { ...data, authorRole }
  }))
})

r.post('/', async (req, res) => {
  const text = (req.body?.text ?? '').trim().slice(0, 400)
  if (!text) return res.status(400).json({ error: 'Write something first.' })
  const user = await User.findById(req.userId)
  const post = await Post.create({
    authorId: user.id,
    author: user.name,
    authorRole: publicRoleOf(user),
    text,
    tag: req.body?.tag || 'Question',
  })
  res.json(await serializePost(post))
})

r.post('/:id/like', async (req, res) => {
  const post = await Post.findById(req.params.id)
  if (!post) return res.status(404).json({ error: 'Post not found.' })
  const i = post.likedBy.indexOf(req.userId)
  if (i >= 0) post.likedBy.splice(i, 1)
  else post.likedBy.push(req.userId)
  await post.save()
  res.json(await serializePost(post))
})

r.post('/:id/comments', async (req, res) => {
  const text = (req.body?.text ?? '').trim().slice(0, 300)
  if (!text) return res.status(400).json({ error: 'Write a comment first.' })
  const [user, post] = await Promise.all([User.findById(req.userId), Post.findById(req.params.id)])
  if (!post) return res.status(404).json({ error: 'Post not found.' })
  post.comments.push({ author: user.name, text })
  await post.save()
  res.json(await serializePost(post))
})

export default r
