<x-mail::message>
# Votre code de vérification

Bonjour,

Voici votre code pour finaliser votre inscription en tant qu'intervenant sur **Relais Diaspora** :

<x-mail::panel>
**{{ $code }}**
</x-mail::panel>

Ce code expire dans **10 minutes**. Si vous n'êtes pas à l'origine de cette demande, ignorez cet e-mail.

À très vite,<br>
{{ config('app.name') }}
</x-mail::message>
