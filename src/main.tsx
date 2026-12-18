import { StrictMode, Suspense, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'

const isGLBTest = new URLSearchParams(window.location.search).get('test') === 'glb'
const RootPage = isGLBTest
  ? lazy(() => import('./GLBTestPage'))
  : lazy(() => import('./App.tsx'))

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Suspense fallback={<div className="webgl-fallback">Preparing the portfolio…</div>}>
      <RootPage />
    </Suspense>
  </StrictMode>,
)
