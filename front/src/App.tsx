import { Navigate, Route, Routes } from 'react-router-dom'
import Connexion from './pages/auth/Connexion'
import Inscription from './pages/auth/Inscription'
import VerificationOTP from './pages/auth/VerificationOTP'
import Accueil from './pages/Accueil'
import NouvelleDemande from './pages/demands/Nouvelle'
import DetailDemande from './pages/demands/Detail'
import Missions from './pages/missions/Liste'
import DetailMission from './pages/missions/Detail'
import Conversation from './pages/chat/Conversation'
import Paiement from './pages/payments/Paiement'
import Profil from './pages/profil/Profil'

function App() {
  return (
    <Routes>
      <Route path="/connexion" element={<Connexion />} />
      <Route path="/inscription" element={<Inscription />} />
      <Route path="/verification-otp" element={<VerificationOTP />} />

      <Route path="/" element={<Accueil />} />
      <Route path="/demandes/nouvelle" element={<NouvelleDemande />} />
      <Route path="/demandes/:id" element={<DetailDemande />} />
      <Route path="/missions" element={<Missions />} />
      <Route path="/missions/:id" element={<DetailMission />} />
      <Route path="/missions/:id/chat" element={<Conversation />} />
      <Route path="/missions/:id/paiement" element={<Paiement />} />
      <Route path="/profil" element={<Profil />} />

      <Route path="*" element={<Navigate to="/connexion" replace />} />
    </Routes>
  )
}

export default App
