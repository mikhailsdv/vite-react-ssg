import type { ComponentType } from 'react'
import type { RouteRecord } from 'vite-react-ssg'
import React from 'react'
import './App.css'

const Layout = React.lazy(() => import('./Layout'))

export const routes: RouteRecord[] = [
  {
    path: '/',
    Component: Layout,
    HydrateFallback: Layout,
    children: [
      {
        path: 'a',
        lazy: () => import('./pages/a'),
      },
      {
        index: true,
        lazy: () => defaultToComponent(import('./pages/index')),
      },
      {
        path: 'nest/:b',
        lazy: () => defaultToComponent(import('./pages/nest/[b]')),
      },
    ],
  },
]

async function defaultToComponent<T extends { default: ComponentType }>(routePromise: Promise<T>) {
  const routeModule = await routePromise

  return { ...routeModule, Component: routeModule.default }
}
