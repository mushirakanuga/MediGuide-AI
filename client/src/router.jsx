/**
 * MediGuide AI — Router
 *
 * Defines all client-side routes using React Router data router API:
 *  - / : Public Landing Page (Home)
 *  - /features : Detailed Features Showcase & Biomarker Explorer
 *  - /how-it-works : Illustrated 4-Step Technical & Workflow Guide
 *  - /login : User Sign In
 *  - /register : User Sign Up / Get Started
 *  - /dashboard : Protected User Dashboard (Upload, View, Chat)
 *  - * : Not Found 404 Page
 */

import React, { lazy, Suspense } from 'react';
import { createBrowserRouter } from 'react-router-dom';
import PublicLayout from './components/layout/PublicLayout';
import HomePage from './pages/public/HomePage';
import ProtectedRoute from './components/auth/ProtectedRoute';

const FeaturesPage = lazy(() => import('./pages/public/FeaturesPage'));
const HowItWorksPage = lazy(() => import('./pages/public/HowItWorksPage'));
const LoginPage = lazy(() => import('./pages/auth/LoginPage'));
const RegisterPage = lazy(() => import('./pages/auth/RegisterPage'));
const DashboardPage = lazy(() => import('./pages/dashboard/DashboardPage'));
const AdminDashboardPage = lazy(() => import('./pages/admin/AdminDashboardPage'));
const NotFoundPage = lazy(() => import('./pages/public/NotFoundPage'));

function withRouteFallback(element) {
  return (
    <Suspense
      fallback={
        <div
          style={{
            minHeight: '60vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#635c75',
            fontSize: '0.95rem',
            fontWeight: 600,
          }}
        >
          Loading…
        </div>
      }
    >
      {element}
    </Suspense>
  );
}

export const router = createBrowserRouter([
  {
    path: '/',
    element: <PublicLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'features', element: withRouteFallback(<FeaturesPage />) },
      { path: 'how-it-works', element: withRouteFallback(<HowItWorksPage />) },
      { path: 'login', element: withRouteFallback(<LoginPage />) },
      { path: 'register', element: withRouteFallback(<RegisterPage />) },
      {
        path: 'dashboard',
        element: (
          <ProtectedRoute>
            {withRouteFallback(<DashboardPage />)}
          </ProtectedRoute>
        ),
      },
      {
        path: 'admin',
        element: (
          <ProtectedRoute requiredRole="admin">
            {withRouteFallback(<AdminDashboardPage />)}
          </ProtectedRoute>
        ),
      },
      { path: '*', element: withRouteFallback(<NotFoundPage />) },
    ],
  },
]);

export default router;
