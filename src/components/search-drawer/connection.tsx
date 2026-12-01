'use client'

import React, { useCallback, useEffect, useState } from 'react'
import { Button, toast } from '@payloadcms/ui'

import { type OpenverseStatus } from '../../types.js'

type Connection = {
  status: OpenverseStatus
  canConnect: boolean
  email?: string
}

type Props = {
  endpoint: string
  onConnected: () => void
}

export const Connection = ({ endpoint, onConnected }: Props) => {
  const [connection, setConnection] = useState<Connection | null>(null)
  const [busy, setBusy] = useState(false)
  const [unavailable, setUnavailable] = useState(false)

  const refresh = useCallback(
    async (signal?: AbortSignal) => {
      try {
        const response = await fetch(`${endpoint}/status`, {
          credentials: 'include',
          cache: 'no-store',
          signal,
        })

        const json = await response.json()

        if (!response.ok || !json.data) {
          throw new Error('Connection status unavailable')
        }

        if (!signal?.aborted) {
          setConnection(json.data)
          setUnavailable(false)
        }
      } catch {
        if (!signal?.aborted) {
          setUnavailable(true)
        }
      }
    },
    [endpoint]
  )

  useEffect(() => {
    const controller = new AbortController()

    void refresh(controller.signal)

    return () => {
      controller.abort()
    }
  }, [refresh])

  const connect = async () => {
    if (busy || !connection?.canConnect) {
      return
    }

    setBusy(true)

    try {
      const response = await fetch(`${endpoint}/connect`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          confirm: true,
        }),
      })

      const json = await response.json()

      if (!response.ok) {
        throw new Error(json.error || 'Openverse registration failed.')
      }

      toast.success('Openverse registered. Check your email to verify the application.')

      onConnected()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Openverse registration failed.')
    } finally {
      await refresh()

      setBusy(false)
    }
  }

  if (unavailable) {
    return <p>Openverse connection is unavailable.</p>
  }

  if (!connection) {
    return null
  }

  return (
    <div className="search-media__connection">
      {connection.status === 'anonymous' && connection.canConnect && (
        <>
          <p>
            Register your application with Openverse using ({connection.email}). Email verification
            is required to complete the registration process.
          </p>

          <Button buttonStyle="secondary" disabled={busy} onClick={connect} size="medium">
            {busy ? 'Connecting...' : 'Connect'}
          </Button>
        </>
      )}

      {connection.status === 'registration-incomplete' && <p>Registration is incomplete.</p>}
    </div>
  )
}
