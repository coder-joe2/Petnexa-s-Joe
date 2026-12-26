// Turns a lean Mongoose result into the same public shape as the schema toJSON transform.
export function toClient(doc) {
  if (!doc) return doc
  const { _id, __v, passwordHash, tokenVersion, firebaseUid, ...rest } = doc
  if (rest.createdAt && !rest.time) rest.time = rest.createdAt
  return { id: _id ? String(_id) : rest.id, ...rest }
}
