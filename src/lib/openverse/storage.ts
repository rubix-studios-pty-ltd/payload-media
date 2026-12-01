import { type CollectionConfig, type Payload } from 'payload'

import { type OpenverseConfig } from '../../types.js'
import { type Credentials, decryptCredentials, encryptCredentials } from './encryption.js'

export const credentialSlug = 'payload-media-credentials'

const recordKey = 'openverse'

export const createCredential = (): CollectionConfig => {
  return {
    slug: credentialSlug,
    admin: {
      hidden: true,
    },
    access: {
      create: () => {
        return false
      },
      read: () => {
        return false
      },
      update: () => {
        return false
      },
      delete: () => {
        return false
      },
    },
    fields: [
      {
        name: 'key',
        type: 'text',
        required: true,
        unique: true,
      },
      {
        name: 'status',
        type: 'select',
        required: true,
        options: ['registering', 'registered'],
      },
      {
        name: 'credentials',
        type: 'textarea',
      },
      {
        name: 'registeredBy',
        type: 'text',
      },
    ],
  }
}

export const configuredCredentials = (options: OpenverseConfig): Credentials | undefined => {
  if (options.clientId && options.clientSecret) {
    return {
      clientId: options.clientId,
      clientSecret: options.clientSecret,
    }
  }

  return undefined
}

const encryptionSecret = (payload: Payload, options: OpenverseConfig) => {
  return options.encryptionSecret ?? payload.config.secret
}

export const getRecord = async (payload: Payload) => {
  const { docs } = await payload.find({
    collection: credentialSlug,
    where: {
      key: {
        equals: recordKey,
      },
    },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })

  return docs[0]
}

export const loadCredentials = async (payload: Payload, options: OpenverseConfig) => {
  const configured = configuredCredentials(options)

  if (configured) {
    return configured
  }

  const record = await getRecord(payload)

  if (!record) {
    return undefined
  }

  if (record.status === 'registering') {
    return undefined
  }

  if (record.status !== 'registered' || typeof record.credentials !== 'string') {
    throw new Error('Invalid Openverse credential record')
  }

  return decryptCredentials(record.credentials, encryptionSecret(payload, options))
}

export const reserveRegistration = (payload: Payload, userId: string) => {
  return payload.create({
    collection: credentialSlug,
    data: {
      key: recordKey,
      status: 'registering',
      registeredBy: userId,
    },
    overrideAccess: true,
    depth: 0,
  })
}

export const persistCredentials = async (
  payload: Payload,
  options: OpenverseConfig,
  id: string | number,
  credentials: Credentials
) => {
  await payload.update({
    collection: credentialSlug,
    id,
    data: {
      status: 'registered',
      credentials: encryptCredentials(credentials, encryptionSecret(payload, options)),
    },
    overrideAccess: true,
    depth: 0,
  })
}
