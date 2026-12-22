import { Post, Alert } from './models.js'

const hoursAgo = (h) => new Date(Date.now() - h * 3600_000)

/** Fills the community with a few starter posts the first time the database is empty. */
export async function seedIfEmpty() {
  if ((await Post.estimatedDocumentCount()) === 0) {
    await Post.insertMany([
      { author: 'Meera R.', tag: 'Health', text: 'Bruno finished his DHPP booster today and was brave the whole time. Treats were involved.', likedBy: ['a', 'b', 'c'], comments: [{ author: 'Karthik', text: 'Great job Bruno!' }], createdAt: hoursAgo(3) },
      { author: 'Arun K.', tag: 'Question', text: 'Looking for a good groomer near Fairlands for a long-haired cat. Any recommendations?', likedBy: ['a'], createdAt: hoursAgo(9) },
      { author: 'Divya S.', tag: 'Tips', text: 'Reminder: monsoon is the season for ticks. Check paws and ears after every walk.', likedBy: ['a', 'b', 'c', 'd', 'e'], createdAt: hoursAgo(26) },
    ])
  }
  if ((await Alert.estimatedDocumentCount()) === 0) {
    await Alert.insertMany([
      { petType: 'Dog', breed: 'Indie', count: 5, city: 'Salem', date: hoursAgo(30).toISOString(), author: 'Suresh P.' },
      { petType: 'Cat', breed: 'Persian', count: 3, city: 'Erode', date: hoursAgo(80).toISOString(), author: 'Anitha M.' },
      { petType: 'Rabbit', breed: 'Holland Lop', count: 4, city: 'Coimbatore', date: hoursAgo(120).toISOString(), author: 'Vimal T.' },
    ])
  }
}
