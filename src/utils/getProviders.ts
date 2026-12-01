import { type OpenverseAuth } from '../lib/openverse/auth.js'
import { type ProviderKeys } from '../types.js'
import { getProvider } from './getProvider.js'

export const getProviders = (keys: ProviderKeys, auth?: OpenverseAuth) => {
  return ['unsplash', 'pexels', 'pixabay', 'openverse'].flatMap((key) => {
    const provider = getProvider(key, keys, auth)

    return provider?.isConfigured ? [provider] : []
  })
}
