import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App.jsx'
import { StoreProvider } from './store.jsx'
import { KEY } from './domain.js'
import { clearFiles } from './files.js'

// 주소에 ?reset을 붙여 열면 처음 상태로 되돌린다 (시연 준비용)
if (new URLSearchParams(window.location.search).has('reset')) {
  localStorage.removeItem(KEY)
  clearFiles().catch(() => {})
  window.history.replaceState(null, '', window.location.pathname)
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '')}>
      <StoreProvider>
        <App />
      </StoreProvider>
    </BrowserRouter>
  </StrictMode>,
)
