/**
 * MediGuide AI — App.jsx
 *
 * Root component. Provides the React Router context to the entire app.
 * All routing is defined in router.jsx.
 */

import { RouterProvider } from 'react-router-dom'
import { router } from './router'

function App() {
  return <RouterProvider router={router} />
}

export default App
