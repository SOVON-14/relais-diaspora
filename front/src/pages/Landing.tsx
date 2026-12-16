import { Link } from 'react-router-dom'
import Icone from '../components/Icone'
import type { NomIcone } from '../components/Icone'

const MISSIONS: { icon: NomIcone; titre: string; texte: string }[] = [
  { icon: 'course', titre: 'Courses', texte: 'Courses, achats et livraisons pour vos proches.' },
  { icon: 'service', titre: 'Services', texte: 'Ménage, bricolage, informatique, garde d’enfants.' },
  { icon: 'maison', titre: 'Maison vide', texte: 'Surveillance et entretien de votre logement.' },
  { icon: 'construction', titre: 'Construction', texte: 'Petits chantiers et travaux avec devis.' },
]

const ETAPES: { titre: string; texte: string }[] = [
  { titre: 'Publiez', texte: 'Décrivez votre besoin en quelques minutes.' },
  { titre: 'Un intervenant accepte', texte: 'Vous choisissez parmi les offres reçues.' },
  { titre: 'Suivez et payez', texte: 'Chat modéré, appel audio, paiement séquestré jusqu’à confirmation.' },
]

export default function Landing() {
  return (
    <div className="min-h-screen bg-beige">
      <header className="bg-vert text-white px-4 py-3 flex items-center justify-between">
        <span className="font-bold">Relais Diaspora</span>
        <nav className="flex gap-2">
          <Link
            to="/connexion"
            className="px-4 py-2 rounded-xl text-sm font-semibold bg-white/10 hover:bg-white/20 transition-colors"
          >
            Connexion
          </Link>
          <Link
            to="/inscription"
            className="px-4 py-2 rounded-xl text-sm font-bold bg-white text-vert"
          >
            S’inscrire
          </Link>
        </nav>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-10 flex flex-col gap-12">
        <section className="text-center flex flex-col items-center gap-4">
          <h1 className="text-3xl sm:text-4xl font-bold text-vert leading-tight">
            Restez proche de vos proches,<br />où que vous soyez
          </h1>
          <p className="text-gray-600 max-w-xl">
            Relais Diaspora met en relation les diasporas avec des intervenants de confiance
            pour leurs courses, services et tâches du quotidien.
          </p>
          <div className="flex gap-3 mt-2">
            <Link
              to="/inscription"
              className="bg-vert text-white font-bold px-6 py-3 rounded-2xl"
            >
              Créer un compte
            </Link>
            <Link
              to="/connexion"
              className="bg-white border border-bordure text-vert font-bold px-6 py-3 rounded-2xl"
            >
              J’ai déjà un compte
            </Link>
          </div>
        </section>

        <section>
          <h2 className="text-xl font-bold text-vert text-center mb-6">Que puis-je demander ?</h2>
          <div className="grid grid-cols-2 gap-3">
            {MISSIONS.map((m) => (
              <div key={m.titre} className="bg-white rounded-2xl p-4 shadow-sm flex flex-col gap-2">
                <Icone nom={m.icon} className="w-7 h-7 text-vert" />
                <p className="font-bold text-vert">{m.titre}</p>
                <p className="text-sm text-gray-500">{m.texte}</p>
              </div>
            ))}
          </div>
        </section>

        <section>
          <h2 className="text-xl font-bold text-vert text-center mb-6">Comment ça marche</h2>
          <ol className="flex flex-col gap-3">
            {ETAPES.map((e, i) => (
              <li key={e.titre} className="bg-white rounded-2xl p-4 shadow-sm flex gap-4 items-start">
                <span className="w-8 h-8 rounded-full bg-vert text-white font-bold flex items-center justify-center shrink-0">
                  {i + 1}
                </span>
                <div>
                  <p className="font-bold text-vert">{e.titre}</p>
                  <p className="text-sm text-gray-500">{e.texte}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className="bg-vert text-white rounded-3xl p-6 flex flex-col gap-3">
          <h2 className="text-lg font-bold">La confiance, au centre du dispositif</h2>
          <ul className="flex flex-col gap-2 text-sm">
            <li className="flex items-center gap-2">
              <Icone nom="cadenas" className="w-4 h-4 shrink-0" />
              Coordonnées jamais échangées — chat modéré automatiquement
            </li>
            <li className="flex items-center gap-2">
              <Icone nom="appel" className="w-4 h-4 shrink-0" />
              Appel audio intégré pour chaque mission
            </li>
            <li className="flex items-center gap-2">
              <Icone nom="litige" className="w-4 h-4 shrink-0" />
              Paiement séquestré, versé à l’intervenant après confirmation
            </li>
            <li className="flex items-center gap-2">
              <Icone nom="profil" className="w-4 h-4 shrink-0" />
              Intervenants vérifiés par un responsable avant activation
            </li>
          </ul>
        </section>

        <section className="text-center flex flex-col gap-3 pb-6">
          <h2 className="text-xl font-bold text-vert">Prêt à vous lancer ?</h2>
          <p className="text-sm text-gray-500">
            Client diaspora ou intervenant, créez votre compte en 2 minutes.
          </p>
          <Link
            to="/inscription"
            className="bg-vert text-white font-bold py-3 rounded-2xl"
          >
            S’inscrire gratuitement
          </Link>
        </section>
      </main>

      <footer className="border-t border-bordure py-6 text-center text-xs text-gray-400">
        Relais Diaspora — Les coordonnées sont protégées, les échanges sont tracés.
      </footer>
    </div>
  )
}
