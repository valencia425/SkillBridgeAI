import { Navigate, Route, Routes } from 'react-router-dom'
import AppLayout from './components/layout/AppLayout'
import Home from './pages/Home'
import Dashboard from './pages/Dashboard'
import ResumeUpload from './pages/ResumeUpload'
import CareerSelection from './pages/CareerSelection'
import ResumeAnalysis from './pages/ResumeAnalysis'
import SkillGap from './pages/SkillGap'
import Recommendations from './pages/Recommendations'
import Roadmap from './pages/Roadmap'
import ResumeImprovement from './pages/ResumeImprovement'
import AuthPage from './pages/AuthPage'

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<AuthPage />} />
      <Route path="/signup" element={<AuthPage />} />
      <Route path="/forgot-password" element={<AuthPage />} />
      <Route path="/reset-password" element={<AuthPage />} />
      <Route element={<AppLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/upload" element={<ResumeUpload />} />
        <Route path="/careers" element={<CareerSelection />} />
        <Route path="/analysis" element={<ResumeAnalysis />} />
        <Route path="/skill-gap" element={<SkillGap />} />
        <Route path="/recommendations" element={<Recommendations />} />
        <Route path="/roadmap" element={<Roadmap />} />
        <Route path="/resume-improvement" element={<ResumeImprovement />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
