export const fetchCache = async (queryPath: string, signal?: AbortSignal) => {
  signal?.throwIfAborted()

  const response = await fetch(queryPath, {
    signal,
    cache: 'no-store',
    credentials: 'include',
  })

  const data = await response.json()

  if (!response.ok) {
    throw new Error(typeof data?.error === 'string' ? data.error : 'Provider request failed.')
  }

  signal?.throwIfAborted()

  return data
}
