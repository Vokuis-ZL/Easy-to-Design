import { useCallback, useEffect, useRef, useState } from 'react'

export interface InfiniteScrollResult<T> {
  visible: T[]
  hasMore: boolean
  sentinelRef: (node: HTMLElement | null) => void
  loadMore: () => void
  loadAll: () => void
  reset: () => void
}

export function useInfiniteScroll<T>(
  items: T[],
  options?: { batchSize?: number; rootMargin?: string; probeDelay?: number },
): InfiniteScrollResult<T> {
  const batchSize = options?.batchSize ?? 24
  const rootMargin = options?.rootMargin ?? '600px'
  const probeDelay = options?.probeDelay ?? 700
  const [limit, setLimit] = useState(batchSize)
  const [node, setNode] = useState<HTMLElement | null>(null)
  const observed = useRef(false)

  useEffect(() => {
    setLimit(batchSize)
    observed.current = false
  }, [items, batchSize])

  const hasMore = limit < items.length

  const loadMore = useCallback(() => {
    setLimit((prev) => Math.min(items.length, prev + batchSize))
  }, [items.length, batchSize])

  const loadAll = useCallback(() => {
    setLimit(items.length)
  }, [items.length])

  useEffect(() => {
    const target = node
    if (!target || !hasMore) return

    const onReached = (): void => {
      observed.current = true
      loadMore()
    }

    if (typeof IntersectionObserver === 'undefined') {
      loadAll()
      return
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) onReached()
        }
      },
      { rootMargin },
    )
    observer.observe(target)

    let probe = 0
    const armProbe = (): void => {
      probe = window.setTimeout(() => {
        if (observed.current) {
          armProbe()
          return
        }
        loadMore()
        armProbe()
      }, probeDelay)
    }
    armProbe()

    return () => {
      window.clearTimeout(probe)
      observer.disconnect()
    }
  }, [node, hasMore, loadMore, loadAll, rootMargin, probeDelay])

  const sentinelRef = useCallback((next: HTMLElement | null) => {
    setNode(next)
  }, [])

  const reset = useCallback(() => {
    observed.current = false
    setLimit(batchSize)
  }, [batchSize])

  return {
    visible: items.slice(0, limit),
    hasMore,
    sentinelRef,
    loadMore,
    loadAll,
    reset,
  }
}