import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './hooks/useAuth'
import { ToastProvider } from './components/Toast'
import { Layout } from './components/Layout'
import { AuthPage } from './pages/AuthPage'
import { DashboardPage } from './pages/DashboardPage'
import { InventoryPage } from './pages/InventoryPage'
import { PurchasePage } from './pages/PurchasePage'
import { SalesPage } from './pages/SalesPage'
import { MasterPage } from './pages/MasterPage'
import { MyPagePage } from './pages/MyPagePage'
import { Spinner } from './components/Spinner'

function AppRoutes() {
  const { user, loading } = useAuth()

  if (loading) return <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Spinner /></div>
  if (!user) return <AuthPage />

  return (
    <Layout>
      <Routes>
        <Route path="/"          element={<DashboardPage />} />
        <Route path="/inventory" element={<InventoryPage />} />
        <Route path="/purchase"  element={<PurchasePage />} />
        <Route path="/sales"     element={<SalesPage />} />
        <Route path="/master"    element={<MasterPage />} />
        <Route path="/mypage"    element={<MyPagePage />} />
        <Route path="*"          element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  )
}

export default function App() {
  return (
    <ToastProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </ToastProvider>
  )
}
