import { Navigate, Route, Routes } from 'react-router-dom'
import CmsLayout from '../layouts/CmsLayout'
import DashboardPage from '../features/dashboard/DashboardPage'
import LoginPage from '../features/auth/LoginPage'
import CmsAuthProvider from '../features/auth/CmsAuthProvider'
import useCmsAuth from '../features/auth/useCmsAuth'
import BracketPage from '../features/bracket/BracketPage'
import LiveScorePage from '../features/live-score/LiveScorePage'
import DataManagementPage from '../features/data/DataManagementPage'

function RequireCmsAuth() {
  const { status } = useCmsAuth()

  if (status === 'checking' || status === 'signing-in') {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-950 text-sm text-slate-300">
        Memeriksa sesi...
      </main>
    )
  }

  return status === 'authenticated' ? <CmsLayout /> : <Navigate to="/cms/login" replace />
}

function CmsRouteTable() {
  const { status } = useCmsAuth()

  return (
    <Routes>
      <Route index element={<Navigate to="login" replace />} />
      <Route
        path="login"
        element={status === 'authenticated' ? <Navigate to="/cms/dashboard" replace /> : <LoginPage />}
      />
      <Route element={<RequireCmsAuth />}>
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="data" element={<DataManagementPage />} />
        <Route path="bracket" element={<BracketPage />} />
        <Route path="live-score" element={<LiveScorePage />} />
        <Route path="matches" element={<Navigate to="/cms/live-score" replace />} />
      </Route>
      <Route path="*" element={<Navigate to="login" replace />} />
    </Routes>
  )
}

export default function CmsRoutes() {
  return (
    <CmsAuthProvider>
      <CmsRouteTable />
    </CmsAuthProvider>
  )
}
