import { type Config, type Field } from 'payload'

import { adminAccess } from './defaults.js'
import { createProviders } from './endpoints/index.js'
import { createCredential, credentialSlug } from './lib/openverse/storage.js'
import { type OpenverseConfig, type ProviderConfig } from './types.js'

export type { MediaAttribution, OpenverseConfig, ProviderConfig } from './types.js'

const attributionField = (): Field => {
  return {
    name: 'mediaAttribution',
    type: 'json',
    label: 'Attribution',
    admin: {
      description: 'Source and licensing metadata.',
    },
  }
}

export const mediaPlugin = (pluginConfig: ProviderConfig = {}) => {
  return (incomingConfig: Config): Config => {
    if (pluginConfig.disabled) {
      return incomingConfig
    }

    if (
      pluginConfig.openverse &&
      typeof pluginConfig.openverse !== 'boolean' &&
      typeof pluginConfig.openverse !== 'object'
    ) {
      throw new Error('Openverse configuration must be a boolean or credentials object')
    }

    const openverse: OpenverseConfig | undefined =
      pluginConfig.openverse === true ? {} : pluginConfig.openverse || undefined

    if (
      openverse &&
      (openverse.clientId !== undefined || openverse.clientSecret !== undefined) &&
      (!openverse.clientId?.trim() || !openverse.clientSecret?.trim())
    ) {
      throw new Error('Openverse requires both clientId and clientSecret')
    }

    if (openverse?.encryptionSecret !== undefined && !openverse.encryptionSecret.trim()) {
      throw new Error('Openverse encryptionSecret must not be empty')
    }

    const config: Config = { ...incomingConfig }
    const selected = pluginConfig.collections ? new Set(pluginConfig.collections) : undefined

    config.collections = (config.collections ?? []).map((collection) => {
      const upload = collection.upload

      if (!upload || (selected && !selected.has(collection.slug))) {
        return collection
      }

      const uploadConfig = upload === true ? {} : typeof upload === 'object' ? upload : undefined
      const attribution = pluginConfig.attribution === true

      if (
        attribution &&
        collection.fields.some((field) => {
          return 'name' in field && field.name === 'mediaAttribution'
        })
      ) {
        throw new Error(`Media attribution field already exists in ${collection.slug}`)
      }

      return {
        ...collection,
        fields: attribution ? [...collection.fields, attributionField()] : collection.fields,
        upload: {
          ...(uploadConfig ?? {}),
          admin: {
            ...(uploadConfig?.admin ?? {}),
            components: {
              ...(uploadConfig?.admin?.components ?? {}),
              controls: [
                ...(uploadConfig?.admin?.components?.controls ?? []),
                {
                  path: '@rubixstudios/payload-media/client#MediaSearch',
                  clientProps: {
                    attribution,
                  },
                },
              ],
            },
          },
        },
      }
    })

    if (openverse && !openverse.clientId) {
      if (
        config.collections.some((collection) => {
          return collection.slug === credentialSlug
        })
      ) {
        throw new Error(`Reserved Media collection slug: ${credentialSlug}`)
      }

      config.collections.push(createCredential())
    }

    config.endpoints = [
      ...(config.endpoints ?? []),
      ...createProviders({
        access: pluginConfig.access ?? adminAccess,
        keys: {
          pexels: pluginConfig.pexels,
          pixabay: pluginConfig.pixabay,
          unsplash: pluginConfig.unsplash,
        },
        openverse,
        rateLimit: pluginConfig.rateLimit,
      }),
    ]

    return config
  }
}
