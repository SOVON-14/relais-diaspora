import { Navigate, Route, Routes } from 'react-router-dom'
import Connexion from './pages/auth/Connexion'
import Inscription from './pages/auth/Inscription'
import VerificationOTP from './pages/auth/VerificationOTP'
import Accueil from './pages/Accueil'

function App() {
  return (
    <Routes>
      <Route path="/" element={<Accueil />} /> 
      <Route path="/connexion" element={<Connexion />} />
      <Route path="/inscription" element={<Inscription />} />
      <Route path="/verification-otp" element={<VerificationOTP />} />
      <Route path="*" element={<Navigate to="/connexion" replace />} />
    </Routes>
  )
}

export default App