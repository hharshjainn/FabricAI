import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore } from './store/authStore'
import Layout from './components/layout/Layout'
import LoginPage from './pages/LoginPage'
import FabricPage from './pages/FabricPage'
import NewVisualizationPage from './pages/NewVisualizationPage'
import HistoryPage from './pages/HistoryPage'
import UserManagementPage from './pages/UserManagementPage'

function RequireAuth({ children }: { children: React.ReactNode }) {
  const token = useAuthStore((s) => s.token)
  if (!token) return <Navigate to="/login" replace />
  return <>{children}</>
}

function RequireAdmin({ children }: { children: React.ReactNode }) {
  const user = useAuthStore((s) => s.user)
  if (user?.role !== 'admin') return <Navigate to="/fabrics" replace />
  return <>{children}</>
}

function HomeRedirect() {
  const user = useAuthStore((s) => s.user)
  return <Navigate to="/fabrics" replace />
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/"
          element={
            <RequireAuth>
              <Layout />
            </RequireAuth>
          }
        >
          <Route index element={<HomeRedirect />} />
          <Route path="fabrics" element={<FabricPage />} />
          <Route path="visualize" element={<NewVisualizationPage />} />
          <Route
            path="history"
            element={
              <RequireAdmin>
                <HistoryPage />
              </RequireAdmin>
            }
          />
          <Route
            path="users"
            element={
              <RequireAdmin>
                <UserManagementPage />
              </RequireAdmin>
            }
          />
        </Route>
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </BrowserRouter>
  )
}
