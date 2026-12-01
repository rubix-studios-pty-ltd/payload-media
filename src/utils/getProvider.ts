import { Openverse } from '../endpoints/handler/Openverse.js'
import { Pexels } from '../endpoints/handler/Pexels.js'
import { Pixabay } from '../endpoints/handler/Pixabay.js'
import { Unsplash } from '../endpoints/handler/Unsplash.js'
import { type OpenverseAuth } from '../lib/openverse/auth.js'
import { type ProviderKeys } from '../types.js'

export const getProvider = (key: string | undefined, keys: ProviderKeys, auth?: OpenverseAuth) => {
  switch (key?.toLowerCase()) {
    case 'unsplash': {
      return new Unsplash(() => {
        return keys.unsplash
      })
    }

    case 'pexels': {
      return new Pexels(() => {
        return keys.pexels
      })
    }

    case 'pixabay': {
      return new Pixabay(() => {
        return keys.pixabay
      })
    }

    case 'openverse': {
      return auth ? new Openverse(auth) : null
    }

    default: {
      return null
    }
  }
}
