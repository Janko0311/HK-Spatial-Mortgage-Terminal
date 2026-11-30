import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './app/App'
import { Web3Provider } from './context/Web3Context'
import { ErrorBoundary } from './components/hud/ErrorBoundary'
import './styles/globals.css'

const rootElement = document.getElementById('root')
if (!rootElement) {
  throw new Error('Root element #root not found in index.html')
}

createRoot(rootElement).render(
  <StrictMode>
    <Web3Provider>
      <ErrorBoundary>
        <App />
      </ErrorBoundary>
    </Web3Provider>
  </StrictMode>
)
