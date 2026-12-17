import { createBrowserRouter, Navigate } from 'react-router-dom'
import RequireAuth from './auth/RequireAuth'
import AppLayout from './layouts/AppLayout'
import SessionLayout, { SessionRecord } from './layouts/SessionLayout'
import AuthPage from './pages/auth'
import NotFound from './pages/NotFound'

// Lazy routes keep the form, timer and analytics code out of the sign-in bundle.
const router = createBrowserRouter([
  { path: '/auth', element: <AuthPage /> },
  {
    element: <RequireAuth />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { index: true, element: <Navigate replace to="/dashboard" /> },
          { path: 'dashboard', lazy: () => import('./pages/dashboard') },
          { path: 'profile', lazy: () => import('./pages/profile') },
          {
            path: 'session',
            element: <SessionLayout />,
            children: [
              { index: true, element: <Navigate replace to="/dashboard" /> },
              { path: 'create', lazy: () => import('./pages/session/create') },
              {
                path: ':id',
                element: <SessionRecord />,
                children: [
                  { index: true, lazy: () => import('./pages/session/detail') },
                  { path: 'edit', lazy: () => import('./pages/session/edit') },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
  { path: '*', element: <NotFound /> },
])
export default router
