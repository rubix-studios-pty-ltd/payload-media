import { type PayloadRequest } from 'payload'

import { type OpenverseAuth } from '../lib/openverse/auth.js'
import { type ProviderKeys } from '../types.js'
import { getProvider } from './getProvider.js'

export const resolveProvider = (req: PayloadRequest, keys: ProviderKeys, auth?: OpenverseAuth) => {
  return getProvider(
    typeof req.routeParams?.provider === 'string' ? req.routeParams.provider : undefined,
    keys,
    auth
  )
}
