import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout     from './components/Layout'
import Upload     from './pages/Upload'
import Dashboard  from './pages/Dashboard'
import Jobs       from './pages/Jobs'
import Chat       from './pages/Chat'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Navigate to="/upload" replace />} />
          <Route path="upload"    element={<Upload />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="jobs"      element={<Jobs />} />
          <Route path="chat"      element={<Chat />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
