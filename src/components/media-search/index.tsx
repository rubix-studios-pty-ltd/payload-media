'use client'

import React, { useCallback } from 'react'
import { Button, Drawer, useConfig, useForm, useModal, useUploadControls } from '@payloadcms/ui'

import { type MediaAttribution } from '../../types.js'
import { SearchDrawer } from '../search-drawer/index.js'

export const drawerSlug = 'payload-media-search'

export const MediaSearch = ({ attribution = false }: { attribution?: boolean }) => {
  const { config } = useConfig()
  const { setUploadControlFileUrl } = useUploadControls()
  const { openModal, closeModal } = useModal()
  const { dispatchFields, getFields, setModified } = useForm()

  const handleSubmit = useCallback(
    (url: string, metadata: MediaAttribution) => {
      if (!url) {
        return
      }

      if (attribution && getFields().mediaAttribution) {
        dispatchFields({
          type: 'UPDATE',
          path: 'mediaAttribution',
          value: metadata,
        })

        setModified(true)
      }

      setUploadControlFileUrl(url)
      closeModal(drawerSlug)
    },
    [attribution, dispatchFields, getFields, setModified, setUploadControlFileUrl, closeModal]
  )

  return (
    <>
      <span className="file-field__orText">Or</span>

      <Button
        buttonStyle="secondary"
        onClick={() => {
          openModal(drawerSlug)
        }}
        size="medium"
      >
        Search media
      </Button>

      <Drawer slug={drawerSlug} title="Media">
        <SearchDrawer
          api={config.routes.api}
          onSelect={handleSubmit}
          serverURL={config.serverURL}
        />
      </Drawer>
    </>
  )
}
