import { Suspense, lazy } from "react"

/**
 * Dynamic entry point for the inspiration library.
 *
 * `Library.tsx` imports **this**, never `./InspirationLibrary` directly. That module
 * reaches `lib/registry/raw.ts` (an `eager: true` glob over every content module) and
 * imports the Tailwind stylesheet, so a static import would drag the entire content
 * library *and* its CSS into the first paint — the opposite of the requirement that the
 * library must not load together with the app.
 *
 * The fallback is deliberately plain text on the panel background rather than a spinner:
 * it shows for the duration of one chunk fetch, and a spinner that appears for 200 ms and
 * then disappears reads as a glitch.
 */
const InspirationLibrary = lazy(() =>
  import("./InspirationLibrary").then((m) => ({ default: m.InspirationLibrary })),
)

// `import type` is erased at compile time, so naming the prop shape here does **not**
// statically import the module — the lazy boundary is intact. Re-declaring `{ locale }` inline
// is how the props drift: a new prop lands on the real component, this wrapper silently keeps
// the old shape, and the caller gets a type error pointing at the wrong file.
import type { InspirationLibraryProps } from "./InspirationLibrary"

export default function LazyInspirationLibrary(props: InspirationLibraryProps) {
  return (
    <Suspense fallback={<div className="etd-ins-loading">载入灵感库…</div>}>
      <InspirationLibrary {...props} />
    </Suspense>
  )
}