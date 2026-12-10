import { Link } from 'react-router-dom'
function Inscription() {
  return (
    <div className="min-h-screen bg-beige flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-md bg-white p-8 rounded-2xl shadow-sm">

        <h1 className="text-2xl font-bold text-vert mb-2">
          Créer un compte
        </h1>

        <p className="text-gray-500 mb-6">
          Rejoignez Relais Diaspora.
        </p>

        <form className="space-y-4">

          <div>
            <label className="block text-sm font-medium mb-2">
              Votre rôle
            </label>

            <select className="w-full border rounded-xl p-3">
              <option value="">Choisir un rôle</option>
              <option value="client">Client diaspora</option>
              <option value="intervenant">Intervenant</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">
              Pseudonyme public
            </label>

            <input
              type="text"
              placeholder="Votre pseudonyme"
              className="w-full border rounded-xl p-3"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">
              Adresse e-mail
            </label>

            <input
              type="email"
              placeholder="Votre adresse e-mail"
              className="w-full border rounded-xl p-3"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">
              Mot de passe
            </label>

            <input
              type="password"
              placeholder="Créer un mot de passe"
              className="w-full border rounded-xl p-3"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">
              Pays
            </label>

            <input
              type="text"
              placeholder="Exemple : Togo"
              className="w-full border rounded-xl p-3"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">
              Ville
            </label>

            <input
              type="text"
              placeholder="Exemple : Lomé"
              className="w-full border rounded-xl p-3"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">
              Quartier
            </label>

            <input
              type="text"
              placeholder="Votre quartier"
              className="w-full border rounded-xl p-3"
            />
          </div>

          <button
            type="submit"
            className="w-full bg-vert text-white font-bold py-3 rounded-xl"
          >
            Créer mon compte
          </button>

        </form>

        <p className="text-center text-sm text-gray-500 mt-6">
  Vous souhaitez vérifier votre compte ?{' '}
  <Link
    to="/verification-otp"
    className="text-vert font-bold hover:underline"
  >
    Vérifier mon compte
  </Link>
</p>
      </div>
    </div>
  )
}

export default Inscription
