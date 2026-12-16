import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import Connexion from './pages/auth/Connexion'
import Inscription from './pages/auth/Inscription'
import VerificationOTP from './pages/auth/VerificationOTP'
import BarreNavigation from './components/BarreNavigation'
import Landing from './pages/Landing'
import Accueil from './pages/Accueil'
import NouvelleDemande from './pages/demands/Nouvelle'
import DetailDemande from './pages/demands/Detail'
import Missions from './pages/missions/Liste'
import DetailMission from './pages/missions/Detail'
import Conversation from './pages/chat/Conversation'
import Paiement from './pages/payments/Paiement'
import Profil from './pages/profil/Profil'
import Admin from './pages/admin/Admin'
import AdminComptes from './pages/admin/AdminComptes'
import AdminAlertes from './pages/admin/AdminAlertes'
import AdminLitiges from './pages/admin/AdminLitiges'
// livekit-client est lourd : chargé uniquement quand on ouvre un appel.
const Appel = lazy(() => import('./pages/calls/Appel'))

function App() {
  return (
    <>
      <Routes>
      <Route path="/connexion" element={<Connexion />} />
      <Route path="/inscription" element={<Inscription />} />
      <Route path="/verification-otp" element={<VerificationOTP />} />

      <Route path="/" element={<Landing />} />
      <Route path="/app" element={<Accueil />} />
      <Route path="/demandes/nouvelle" element={<NouvelleDemande />} />
      <Route path="/demandes/:id" element={<DetailDemande />} />
      <Route path="/missions" element={<Missions />} />
      <Route path="/missions/:id" element={<DetailMission />} />
      <Route path="/missions/:id/chat" element={<Conversation />} />
      <Route path="/missions/:id/paiement" element={<Paiement />} />
      <Route path="/missions/:id/appel" element={<Suspense fallback={null}><Appel /></Suspense>} />
      <Route path="/profil" element={<Profil />} />

      <Route path="/admin" element={<Admin />} />
      <Route path="/admin/comptes" element={<AdminComptes />} />
      <Route path="/admin/alertes" element={<AdminAlertes />} />
      <Route path="/admin/litiges" element={<AdminLitiges />} />

      <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <BarreNavigation />
    </>
  )
}

export default App
