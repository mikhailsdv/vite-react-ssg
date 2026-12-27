import { describe, expect, it } from 'vitest'
import { loadLazyRoute } from '../../src/utils/lazy-route'

const Component = () => null
const loader = () => null

describe('loadLazyRoute', () => {
  it('loads the function form', async () => {
    expect(await loadLazyRoute(async () => ({ Component, loader }))).toEqual({ Component, loader })
  })

  it('loads the object form and skips empty properties', async () => {
    const route = await loadLazyRoute({
      Component: async () => Component,
      loader: async () => loader,
      action: async () => undefined,
    })
    expect(route).toEqual({ Component, loader })
  })
})
