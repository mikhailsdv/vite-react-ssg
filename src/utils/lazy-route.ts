import type { RouteRecord } from '../types'

type LazyRoute = NonNullable<RouteRecord['lazy']>
type LazyRouteModule = Omit<Partial<RouteRecord>, 'index' | 'children'>

// React Router v7 accepts both `lazy: () => import(...)` and
// `lazy: { loader: () => import(...), Component: () => import(...) }`
export async function loadLazyRoute(lazy: LazyRoute): Promise<LazyRouteModule> {
  if (typeof lazy === 'function')
    return lazy()

  const entries = await Promise.all(
    Object.entries(lazy).map(async ([key, load]) => [key, await load?.()] as const),
  )
  return Object.fromEntries(entries.filter(([, value]) => value != null))
}
