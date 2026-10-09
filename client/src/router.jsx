/**
 * MediGuide AI — Router
 *
 * Defines all client-side routes using React Router's data router API.
 *
 * Stage 1 routes:
 *  /          → PublicLayout > HomePage
 *  *          → PublicLayout > NotFoundPage (404)
 *
 * Future stages will add:
 *  /login     → PublicLayout > LoginPage
 *  /register  → PublicLayout > RegisterPage
 *  /dashboard → UserLayout  > DashboardPage  (protected)
 *  /admin/*   → AdminLayout > Admin pages    (protected)
 */

import { createBrowserRouter } from 'react-router-dom'
import PublicLayout from './components/layout/PublicLayout'
import HomePage from './pages/public/HomePage'
import NotFoundPage from './pages/public/NotFoundPage'

export const router = createBrowserRouter([
  {
    path: '/',
    element: <PublicLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: '*',   element: <NotFoundPage /> },
    ],
  },
])
