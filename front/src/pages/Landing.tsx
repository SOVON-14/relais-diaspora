import { Link } from 'react-router-dom'
import Icone from '../components/Icone'
import type { NomIcone } from '../components/Icone'
import Carrousel from '../components/Carrousel'
import Reveal from '../components/Reveal'

const SLIDES: { src: string; alt: string; titre: string; texte: string }[] = [
  {
    src: '/images/hero-diaspora.png',
    alt: 'Un client de la diaspora et sa famille au Togo',
    titre: 'La diaspora, un pont entre deux mondes',
    texte: 'Vous êtes loin de vos proches ? Relais Diaspora crée le lien avec des intervenants de confiance sur place.',
  },
  {
    src: '/images/hero-services.png',
    alt: 'Des services locaux au Togo',
    titre: 'Des services locaux, sans distance',
    texte: 'Courses, ménage, bricolage, surveillance de maison : tout est possible, même à des milliers de kilomètres.',
  },
  {
    src: '/images/hero-intervenants.png',
    alt: 'Des intervenants qui bâtissent avec la diaspora',
    titre: 'Des intervenants, bâtissons ensemble',
    texte: 'Rejoignez la plateforme, recevez des missions près de chez vous et soyez payé en toute sécurité.',
  },
]

const MISSIONS: { icon: NomIcone; titre: string; texte: string }[] = [
  { icon: 'course', titre: 'Courses', texte: 'Achats et livraisons pour vos proches.' },
  { icon: 'service', titre: 'Services', texte: 'Ménage, bricolage, informatique, garde d’enfants.' },
  { icon: 'maison', titre: 'Maison vide', texte: 'Surveillance et entretien de votre logement.' },
  { icon: 'construction', titre: 'Construction', texte: 'Petits chantiers et travaux avec devis.' },
]

const CHIFFRES: { valeur: string; label: string }[] = [
  { valeur: '4', label: 'types de demandes' },
  { valeur: '195', label: 'pays couverts' },
  { valeur: '100 %', label: 'coordonnées protégées' },
  { valeur: '24/7', label: 'suivi de mission en temps réel' },
]

const ETAPES: { titre: string; texte: string }[] = [
  { titre: 'Publiez', texte: 'Décrivez votre besoin en quelques minutes : type, lieu, budget, délai.' },
  { titre: 'Choisissez une offre', texte: 'Les intervenants intéressés proposent prix et délai. Vous acceptez celle qui vous convient.' },
  { titre: 'Suivez et payez', texte: 'Chat modéré, appel audio, paiement séquestré jusqu’à votre confirmation de réception.' },
]

const CONFIANCE: { icon: NomIcone; titre: string; texte: string }[] = [
  { icon: 'cadenas', titre: 'Coordonnées protégées', texte: 'Les numéros et adresses sont masqués ; le chat est modéré automatiquement.' },
  { icon: 'appel', titre: 'Appel audio intégré', texte: 'Joignez votre intervenant sans jamais échanger de numéro de téléphone.' },
  { icon: 'litige', titre: 'Paiement séquestré', texte: 'L’argent est conservé puis versé à l’intervenant après votre confirmation.' },
  { icon: 'profil', titre: 'Intervenants vérifiés', texte: 'Pièces justificatives contrôlées par un responsable avant activation du compte.' },
]

const TEMOIGNAGES: { nom: string; role: string; texte: string }[] = [
  {
    nom: 'Afi',
    role: 'Cliente diaspora — Lomé',
    texte: 'Je suis à Paris, ma mère est à Lomé. J’ai fait vérifier son toit et faire ses courses sans me déplacer. Le chat protégé me rassure.',
  },
  {
    nom: 'Kossi',
    role: 'Intervenant — Cotonou',
    texte: 'Les missions sont claires, le paiement est garanti par la plateforme. Je sais exactement ce que j’ai à faire et quand je suis payé.',
  },
]

export default function Landing() {
  return (
    <div className="min-h-screen bg-beige">
      <header className="bg-vert text-white px-4 py-3 flex items-center justify-between sticky top-0 z-10">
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

      <main className="max-w-3xl mx-auto px-4 py-10 flex flex-col gap-14">
        <Reveal delai={0}>
<section className="text-center flex flex-col items-center gap-4">
          <span className="bg-dore/15 text-dore text-xs font-bold px-3 py-1 rounded-full">
            Diaspora & services de proximité
          </span>
          <h1 className="text-3xl sm:text-5xl font-bold text-vert leading-tight">
            Restez proche de vos proches,<br />où que vous soyez
          </h1>
          <p className="text-gray-600 max-w-xl text-lg">
            Relais Diaspora met en relation les diasporas avec des intervenants de confiance
            pour leurs courses, services et tâches du quotidien.
          </p>
          <div className="flex gap-3 mt-2">
            <Link
              to="/inscription"
              className="bg-vert text-white font-bold px-6 py-3 rounded-2xl btn-press"
            >
              Créer un compte
            </Link>
            <Link
              to="/connexion"
              className="bg-white border border-bordure text-vert font-bold px-6 py-3 rounded-2xl btn-press"
            >
              J’ai déjà un compte
            </Link>
          </div>
        </section>
</Reveal>

        <Carrousel>
          {SLIDES.map((s) => (
            <div className="relative overflow-hidden rounded-3xl min-h-72">
              <img
                src={s.src}
                alt={s.alt}
                className="absolute inset-0 w-full h-full object-cover"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-vert/90 via-vert/30 to-transparent" aria-hidden="true" />
              <div className="relative flex flex-col justify-end p-6 min-h-72">
                <p className="text-2xl font-bold text-white">{s.titre}</p>
                <p className="text-sm text-white/85 mt-1 max-w-md">{s.texte}</p>
              </div>
            </div>
          ))}
        </Carrousel>

        <Reveal delai={80}>
<section>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {CHIFFRES.map((c) => (
              <div key={c.label} className="bg-white rounded-2xl p-4 text-center shadow-sm card-hover">
                <p className="text-2xl font-bold text-vert">{c.valeur}</p>
                <p className="text-xs text-gray-500 mt-1">{c.label}</p>
              </div>
            ))}
          </div>
        </section>
</Reveal>

        <Reveal delai={160}>
<section>
          <h2 className="text-2xl font-bold text-vert text-center mb-6">Que puis-je demander ?</h2>
          <div className="grid grid-cols-2 gap-3">
            {MISSIONS.map((m) => (
              <div key={m.titre} className="bg-white rounded-2xl p-4 shadow-sm flex flex-col gap-2 card-hover">
                <Icone nom={m.icon} className="w-7 h-7 text-vert" />
                <p className="font-bold text-vert">{m.titre}</p>
                <p className="text-sm text-gray-500">{m.texte}</p>
              </div>
            ))}
          </div>
        </section>
</Reveal>

        <Reveal delai={240}>
<section>
          <h2 className="text-2xl font-bold text-vert text-center mb-2">Deux façons de rejoindre</h2>
          <p className="text-center text-gray-500 text-sm mb-6">
            Que vous ayez besoin d’une aide ou que vous vouliez en offrir une, il y a une place pour vous.
          </p>
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="bg-white rounded-3xl p-6 shadow-sm flex flex-col gap-3 card-hover">
              <span className="w-12 h-12 rounded-2xl bg-vert/10 text-vert flex items-center justify-center">
                <Icone nom="missions" className="w-6 h-6" />
              </span>
              <h3 className="font-bold text-vert text-lg">Je suis client diaspora</h3>
              <ul className="text-sm text-gray-600 flex flex-col gap-1.5">
                <li>• Publiez une demande en quelques minutes</li>
                <li>• Recevez des offres avec prix et délai</li>
                <li>• Suivez la mission en temps réel</li>
                <li>• Payez sans jamais donner vos coordonnées</li>
              </ul>
              <Link
                to="/inscription"
                className="mt-auto bg-vert text-white text-center font-bold py-2.5 rounded-xl"
              >
                Créer un compte client
              </Link>
            </div>
            <div className="bg-white rounded-3xl p-6 shadow-sm flex flex-col gap-3 card-hover">
              <span className="w-12 h-12 rounded-2xl bg-dore/15 text-dore flex items-center justify-center">
                <Icone nom="service" className="w-6 h-6" />
              </span>
              <h3 className="font-bold text-vert text-lg">Je suis intervenant</h3>
              <ul className="text-sm text-gray-600 flex flex-col gap-1.5">
                <li>• Parcourez les demandes près de chez vous</li>
                <li>• Proposez vos prix et délais</li>
                <li>• Communiquez via un chat sécurisé</li>
                <li>• Soyez payé après confirmation du client</li>
              </ul>
              <Link
                to="/inscription"
                className="mt-auto bg-dore text-white text-center font-bold py-2.5 rounded-xl"
              >
                Rejoindre comme intervenant
              </Link>
            </div>
          </div>
        </section>
</Reveal>

        <Reveal delai={320}>
<section>
          <h2 className="text-2xl font-bold text-vert text-center mb-6">Comment ça marche</h2>
          <ol className="flex flex-col gap-3">
            {ETAPES.map((e, i) => (
              <li key={e.titre} className="bg-white rounded-2xl p-4 shadow-sm flex gap-4 items-start card-hover">
                <span className="w-9 h-9 rounded-full bg-vert text-white font-bold flex items-center justify-center shrink-0">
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
</Reveal>

        <Reveal delai={400}>
<section>
          <h2 className="text-2xl font-bold text-vert text-center mb-6">La confiance, au centre du dispositif</h2>
          <div className="grid sm:grid-cols-2 gap-3">
            {CONFIANCE.map((c) => (
              <div key={c.titre} className="bg-white rounded-2xl p-4 shadow-sm flex gap-3 items-start card-hover">
                <span className="w-10 h-10 rounded-xl bg-vert/10 text-vert flex items-center justify-center shrink-0">
                  <Icone nom={c.icon} className="w-5 h-5" />
                </span>
                <div>
                  <p className="font-bold text-vert text-sm">{c.titre}</p>
                  <p className="text-xs text-gray-500 mt-0.5">{c.texte}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
</Reveal>

        <Reveal delai={480}>
<section>
          <h2 className="text-2xl font-bold text-vert text-center mb-6">Ils utilisent Relais Diaspora</h2>
          <div className="flex flex-col gap-3">
            {TEMOIGNAGES.map((t) => (
              <figure key={t.nom} className="bg-white rounded-2xl p-5 shadow-sm card-hover">
                <blockquote className="text-sm text-gray-600">« {t.texte} »</blockquote>
                <figcaption className="mt-3 text-xs">
                  <span className="font-bold text-vert">{t.nom}</span>
                  <span className="text-gray-400"> — {t.role}</span>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
</Reveal>

        <Reveal delai={560}>
<section className="bg-vert text-white rounded-3xl p-8 text-center flex flex-col gap-3">
          <h2 className="text-2xl font-bold">Prêt à vous lancer ?</h2>
          <p className="text-white/80 text-sm">
            Client diaspora ou intervenant, créez votre compte en 2 minutes.
          </p>
          <div className="flex gap-3 justify-center mt-2">
            <Link
              to="/inscription"
              className="bg-white text-vert font-bold px-6 py-3 rounded-2xl"
            >
              S’inscrire gratuitement
            </Link>
            <Link
              to="/connexion"
              className="border border-white/40 text-white font-bold px-6 py-3 rounded-2xl"
            >
              Connexion
            </Link>
          </div>
        </section>
</Reveal>
      </main>

      <footer className="border-t border-bordure py-8">
        <div className="max-w-3xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-center sm:text-left">
            <p className="font-bold text-vert">Relais Diaspora</p>
            <p className="text-xs text-gray-400 mt-1">
              Les coordonnées sont protégées, les échanges sont tracés.
            </p>
          </div>
          <nav className="flex gap-4 text-xs text-gray-500">
            <Link to="/connexion" className="hover:text-vert">Connexion</Link>
            <Link to="/inscription" className="hover:text-vert">Inscription</Link>
          </nav>
        </div>
      </footer>
    </div>
  )
}
