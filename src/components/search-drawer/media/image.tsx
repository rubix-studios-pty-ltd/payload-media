import React, { useState } from 'react'
import { LinkIcon, Tooltip } from '@payloadcms/ui'

import { type ProviderResult } from '../../../types.js'
import { HeartIcon } from './heart.js'
import { UserIcon } from './user.js'

type Props = {
  data: ProviderResult
  baseClass: string
  onSelect: (data: ProviderResult) => void
}

export const ImageCard = ({ data, baseClass, onSelect }: Props) => {
  const [show, setShow] = useState(false)

  return (
    <div className={`${baseClass}__card`}>
      <button
        className={`${baseClass}__button`}
        onClick={() => onSelect(data)}
        style={{ backgroundColor: data.color }}
        type="button"
      >
        <img
          alt={data.alt}
          height={data.height || undefined}
          loading="lazy"
          referrerPolicy="no-referrer"
          src={data.urls.view}
          width={data.width || undefined}
        />
      </button>

      <div className={`${baseClass}__topOverlay`}>
        {data.likes !== undefined && (
          <button
            aria-label={`${data.likes} likes`}
            className={`${baseClass}__likes`}
            onBlur={() => setShow(false)}
            onFocus={() => setShow(true)}
            onMouseEnter={() => setShow(true)}
            onMouseLeave={() => setShow(false)}
            type="button"
          >
            <HeartIcon />

            <Tooltip alignCaret="center" position="bottom" show={show}>
              {data.likes} likes
            </Tooltip>
          </button>
        )}

        <a
          className={`${baseClass}__download`}
          href={data.urls.download}
          rel="noopener noreferrer"
          target="_blank"
        >
          <LinkIcon />
        </a>
      </div>

      <div className={`${baseClass}__bottomOverlay`}>
        <a
          className={`${baseClass}__attribution`}
          href={data.attribution.link}
          rel="noopener noreferrer"
          target="_blank"
        >
          {data.avatar ? (
            <img
              alt={data.attribution.name}
              className={`${baseClass}__avatar`}
              height={24}
              loading="lazy"
              referrerPolicy="no-referrer"
              src={data.avatar}
              width={24}
            />
          ) : (
            <span className={`${baseClass}__avatarFallback`}>
              <UserIcon height={16} width={16} />
            </span>
          )}

          {data.attribution.name}
        </a>
      </div>
    </div>
  )
}
