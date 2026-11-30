import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { useWeb3 } from '../context/Web3Context'
import { ErrorBanner } from '../components/hud/ErrorBanner'
import { LandingPage } from './pages/LandingPage'
import { DashboardPage } from './pages/DashboardPage'
import { DeployPage } from './pages/DeployPage'

const SpatialPage = lazy(() =>
  import('./pages/SpatialPage').then((module) => ({ default: module.SpatialPage })),
)

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/dashboard" element={<DashboardPage />} />
      <Route path="/spatial" element={<SpatialPage />} />
      <Route path="/deploy" element={<DeployPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default function App() {
  const { error, clearError } = useWeb3()

  return (
    <BrowserRouter>
      <main className="app-bg">
        <div className="aurora">
          <div className="aurora-blob one" />
          <div className="aurora-blob two" />
          <div className="aurora-blob three" />
        </div>

        {error && (
          <ErrorBanner
            title={error.title}
            message={error.message}
            onClose={clearError}
          />
        )}

        <Suspense
          fallback={
            <div className="flex min-h-[60vh] items-center justify-center px-6 text-xs tracking-[0.25em] text-cyan-200/70">
              LOADING SPATIAL VIEW…
            </div>
          }
        >
          <AppRoutes />
        </Suspense>
      </main>
    </BrowserRouter>
  )
}
