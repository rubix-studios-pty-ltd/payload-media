import { type Access, type PayloadRequest } from 'payload'

export const isAdmin = (req: PayloadRequest): boolean => {
  return Boolean(req.user && req.user.collection === req.payload.config.admin.user)
}

export const adminAccess: Access = ({ req }) => {
  return isAdmin(req)
}
