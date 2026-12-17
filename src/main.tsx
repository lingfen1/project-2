import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'
import AuthProvider from './auth/AuthProvider'
import WorkspaceProvider from './workspace/WorkspaceProvider'
import { useAppStore } from './store'

document.documentElement.lang = useAppStore.getState().lang === 'zh' ? 'zh-CN' : 'en'
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AuthProvider>
      <WorkspaceProvider>
        <App />
      </WorkspaceProvider>
    </AuthProvider>
  </StrictMode>,
)
