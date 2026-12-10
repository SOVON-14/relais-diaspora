function VerificationOTP() {
  return (
    <div className="min-h-screen bg-beige flex items-center justify-center px-4">
      <div className="w-full max-w-md bg-white p-8 rounded-2xl shadow-sm">

        <h1 className="text-2xl font-bold text-vert mb-2">
          Vérification de votre compte
        </h1>

        <p className="text-gray-500 mb-6">
          Entrez le code de vérification reçu par e-mail.
        </p>

        <form className="space-y-5">

          <div>
            <label className="block text-sm font-medium mb-2">
              Code OTP
            </label>

            <input
              type="text"
              maxLength={6}
              placeholder="Entrez les 6 chiffres"
              className="w-full border rounded-xl p-3 text-center tracking-widest text-xl"
            />
          </div>

          <button
            type="submit"
            className="w-full bg-vert text-white font-bold py-3 rounded-xl"
          >
            Vérifier mon code
          </button>

          <button
            type="button"
            className="w-full text-vert font-medium"
          >
            Renvoyer le code
          </button>

        </form>
      </div>
    </div>
  )
}

export default VerificationOTP
