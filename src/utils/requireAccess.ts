import { type Access, type PayloadRequest } from 'payload'

export const requireAccess = async (
  req: PayloadRequest,
  access: Access
): Promise<Response | undefined> => {
  if (req.user && (await access({ req, slug: 'payload-media' })) === true) {
    return
  }

  return Response.json(
    {
      data: null,
      error: 'You are not allowed to perform this action.',
    },
    {
      status: 403,
      headers: {
        'Cache-Control': 'no-store',
      },
    }
  )
}
