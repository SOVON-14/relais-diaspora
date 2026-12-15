<?php

namespace App\Http\Controllers;

use App\Http\Requests\LoginRequest;
use App\Http\Requests\OtpVerifyRequest;
use App\Http\Requests\RegisterRequest;
use App\Models\Otp;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class AuthController extends Controller
{
    public function register(RegisterRequest $request): JsonResponse
    {
        $data = $request->validated();

        $user = User::create([
            'pseudonyme' => $data['pseudonyme'],
            'email' => $data['email'],
            'password' => $data['password'],
            'role' => $data['role'] ?? 'client',
            'statut' => ($data['role'] ?? 'client') === 'intervenant' ? 'en_attente' : 'valide',
            'consentement_le' => now(),
            'langue' => $data['langue'] ?? 'fr',
            'pays_id' => $data['pays_id'] ?? null,
            'ville_id' => $data['ville_id'] ?? null,
            'quartier_id' => $data['quartier_id'] ?? null,
        ]);

        if ($user->role === 'intervenant') {
            $this->createOtp($user, 'inscription');
        }

        return response()->json([
            'user' => $user->load('pays', 'ville', 'quartier'),
            'token' => $user->createToken('mobile')->plainTextToken,
        ], 201);
    }

    public function login(LoginRequest $request): JsonResponse
    {
        $user = User::where('email', $request->validated('email'))->first();

        if (! $user || ! Hash::check($request->validated('password'), $user->password)) {
            return response()->json(['message' => 'Identifiants invalides.'], 401);
        }

        if ($user->statut === 'suspendu') {
            return response()->json(['message' => 'Compte suspendu.'], 403);
        }

        return response()->json([
            'user' => $user->load('pays', 'ville', 'quartier'),
            'token' => $user->createToken('mobile')->plainTextToken,
        ]);
    }

    public function otpVerify(OtpVerifyRequest $request): JsonResponse
    {
        $data = $request->validated();
        $objet = $data['objet'] ?? 'inscription';

        $otp = Otp::where('user_id', $request->user()->id)
            ->where('objet', $objet)
            ->whereNull('consomme_le')
            ->where('expire_le', '>', now())
            ->latest()
            ->first();

        if (! $otp || $otp->tentatives >= 5) {
            $otp?->increment('tentatives');

            return response()->json(['message' => 'Code invalide, expire ou trop de tentatives.'], 422);
        }

        if (! hash_equals($otp->code_hash, hash('sha256', $data['code']))) {
            $otp->increment('tentatives');

            return response()->json(['message' => 'Code invalide ou expire.'], 422);
        }

        $otp->update(['consomme_le' => now()]);

        return response()->json(['message' => 'Code accepte.']);
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json(null, 204);
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json($request->user()->load('pays', 'ville', 'quartier'));
    }

    private function createOtp(User $user, string $objet): void
    {
        $code = (string) random_int(100000, 999999);

        Otp::create([
            'user_id' => $user->id,
            'email' => $user->email,
            'objet' => $objet,
            'code_hash' => hash('sha256', $code),
            'expire_le' => now()->addMinutes(10),
        ]);

        // OTP simule : le code est journalise, pas encore de SMS/email reel.
        logger()->info("OTP {$objet} pour {$user->email} : {$code}");
    }
}
