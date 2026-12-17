import { lazy, Suspense } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router'
import { Layout } from './components/layout/Layout'
import RequireAuth from './auth/RequireAuth'
import { DraftLayout, WorkspaceLayout } from './components/layout/WorkspaceLayout'

// Defer the large reference catalogues and editor until their route is requested.
const Home = lazy(() => import('./pages/Home'))

const Generate = lazy(() => import('./pages/generate/Generate'))
const Intake = lazy(() => import('./pages/generate/Intake'))
const Cases = lazy(() => import('./pages/Cases'))
const CaseDetail = lazy(() => import('./pages/CaseDetail'))
const Laws = lazy(() => import('./pages/Laws'))
const LawDetail = lazy(() => import('./pages/LawDetail'))
const Courts = lazy(() => import('./pages/Courts'))
const CourtDetail = lazy(() => import('./pages/CourtDetail'))
const Tools = lazy(() => import('./pages/tools/Tools'))
const FeeCalc = lazy(() => import('./pages/tools/FeeCalc'))
const LimitationCalc = lazy(() => import('./pages/tools/LimitationCalc'))
const InterestCalc = lazy(() => import('./pages/tools/InterestCalc'))
const Templates = lazy(() => import('./pages/Templates'))
const Guides = lazy(() => import('./pages/Guides'))
const GuideDetail = lazy(() => import('./pages/GuideDetail'))
const Lawyers = lazy(() => import('./pages/Lawyers'))
const Profile = lazy(() => import('./pages/Profile'))
const Dashboard = lazy(() => import('./pages/Dashboard'))
const Assistant = lazy(() => import('./pages/Assistant'))
const Pricing = lazy(() => import('./pages/Pricing'))
const About = lazy(() => import('./pages/About'))
const Login = lazy(() => import('./pages/Login'))
const NotFound = lazy(() => import('./pages/NotFound'))

const Fallback = () => <div className="container-x py-24 text-center text-sm text-ink-400">…</div>

export default function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<Fallback />}>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<Home />} />
            <Route element={<RequireAuth />}>
              <Route element={<WorkspaceLayout />}>
                <Route path="dashboard" element={<Dashboard />} />
                <Route path="profile" element={<Profile />} />
                <Route path="generate" element={<DraftLayout />}>
                  <Route index element={<Generate />} />
                  <Route path="intake" element={<Intake />} />
                  <Route path=":id" element={<Generate />} />
                </Route>
              </Route>
            </Route>
            <Route path="/cases" element={<Cases />} />
            <Route path="/cases/:id" element={<CaseDetail />} />
            <Route path="/laws" element={<Laws />} />
            <Route path="/laws/:id" element={<LawDetail />} />
            <Route path="/courts" element={<Courts />} />
            <Route path="/courts/:id" element={<CourtDetail />} />
            <Route path="/tools" element={<Tools />} />
            <Route path="/tools/fee" element={<FeeCalc />} />
            <Route path="/tools/limitation" element={<LimitationCalc />} />
            <Route path="/tools/interest" element={<InterestCalc />} />
            <Route path="/templates" element={<Templates />} />
            <Route path="/guides" element={<Guides />} />
            <Route path="/guides/:id" element={<GuideDetail />} />
            <Route path="/lawyers" element={<Lawyers />} />
            <Route path="/assistant" element={<Assistant />} />
            <Route path="/pricing" element={<Pricing />} />
            <Route path="/about" element={<About />} />
            <Route path="/login" element={<Login />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}
