import { Router } from 'express'
import { Post, User } from '../models.js'
import { requireAuth } from '../middleware.js'

const r = Router()
r.use(requireAuth)

r.get('/', async (_req, res) => res.json(await Post.find().sort({ createdAt: -1 }).limit(100)))

r.post('/', async (req, res) => {
  const text = (req.body?.text ?? '').trim().slice(0, 400)
  if (!text) return res.status(400).json({ error: 'Write something first.' })
  const user = await User.findById(req.userId)
  res.json(await Post.create({ authorId: user.id, author: user.name, text, tag: req.body?.tag || 'Question' }))
})

r.post('/:id/like', async (req, res) => {
  const post = await Post.findById(req.params.id)
  if (!post) return res.status(404).json({ error: 'Post not found.' })
  const i = post.likedBy.indexOf(req.userId)
  if (i >= 0) post.likedBy.splice(i, 1)
  else post.likedBy.push(req.userId)
  await post.save()
  res.json(post)
})

r.post('/:id/comments', async (req, res) => {
  const text = (req.body?.text ?? '').trim().slice(0, 300)
  if (!text) return res.status(400).json({ error: 'Write a comment first.' })
  const [user, post] = await Promise.all([User.findById(req.userId), Post.findById(req.params.id)])
  if (!post) return res.status(404).json({ error: 'Post not found.' })
  post.comments.push({ author: user.name, text })
  await post.save()
  res.json(post)
})

export default r
