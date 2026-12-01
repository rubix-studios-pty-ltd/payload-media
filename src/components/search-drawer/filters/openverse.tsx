'use client'

import React, { type Dispatch, type SetStateAction } from 'react'
import { Select } from '@payloadcms/ui'

import { type OpenverseFilters as Options, type ProviderFilters } from '../../../types.js'

const usageOptions: { label: string; value: NonNullable<Options['usage']> }[] = [
  { label: 'Commercial', value: 'commercial' },
  { label: 'Modification', value: 'modification' },
  { label: 'Both', value: 'commercial-modification' },
]

type Props = {
  baseClass: string
  filters: ProviderFilters
  setFilters: Dispatch<SetStateAction<ProviderFilters | null>>
}

export const OpenverseFilters = ({ baseClass, filters, setFilters }: Props) => {
  if (filters.provider !== 'openverse') {
    return null
  }

  return (
    <div className={`${baseClass}__filters`}>
      <Select
        isClearable
        isSearchable={false}
        onChange={(option) => {
          setFilters((prev) => {
            if (prev?.provider !== 'openverse') {
              return prev
            }

            return {
              ...prev,
              options: {
                usage: (option as (typeof usageOptions)[number] | null)?.value,
              },
            }
          })
        }}
        options={usageOptions}
        placeholder="Licence"
        value={usageOptions.find((option) => {
          return option.value === filters.options.usage
        })}
      />
    </div>
  )
}
