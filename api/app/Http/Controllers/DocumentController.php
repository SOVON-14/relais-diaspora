<?php

namespace App\Http\Controllers;

use App\Models\UserDocument;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

class DocumentController extends Controller
{
    /**
     * Upload d'une piece justificative (CNI, justificatif, autre).
     * Disque prive ; les metadonnees EXIF des images sont supprimees par re-encodage.
     */
    public function store(Request $request): JsonResponse
    {
        $user = $request->user();

        $data = $request->validate([
            'type' => ['required', 'in:cni,justificatif,autre'],
            'document' => ['required', 'file', 'mimes:jpg,jpeg,png,pdf', 'max:5120'],
        ]);

        $fichier = $this->stripExif($request->file('document'));
        $chemin = $fichier->store("users/{$user->id}/documents", 'local');

        $document = UserDocument::create([
            'user_id' => $user->id,
            'type' => $data['type'],
            'chemin' => $chemin,
            'statut' => 'en_attente',
        ]);

        return response()->json($document, 201);
    }

    public function index(Request $request): JsonResponse
    {
        $documents = $request->user()->documents()->latest()->get();

        return response()->json(['data' => $documents]);
    }

    /**
     * Telechargement admin de la piece (disque prive : jamais public).
     */
    public function file(Request $request, UserDocument $document): StreamedResponse
    {
        $user = $request->user();
        $autorise = $document->user_id === $user->id
            || in_array($user->role, ['responsable', 'admin'], true);
        abort_unless($autorise, 403);

        abort_unless(Storage::disk('local')->exists($document->chemin), 404);

        return Storage::disk('local')->response($document->chemin);
    }

    /**
     * Re-encode les images via GD pour supprimer les metadonnees EXIF.
     * shortcut: PNG perd les informations de palette avancees, acceptable pour des justificatifs.
     */
    private function stripExif(UploadedFile $fichier): UploadedFile
    {
        $mime = $fichier->getMimeType();

        if (! in_array($mime, ['image/jpeg', 'image/png'], true)
            || ! function_exists('imagecreatefromstring')) {
            return $fichier;
        }

        $source = @imagecreatefromstring((string) file_get_contents($fichier->getRealPath()));
        if (! $source) {
            return $fichier;
        }

        $tmp = tempnam(sys_get_temp_dir(), 'img').'.'.$fichier->extension();
        $ok = $mime === 'image/png'
            ? imagepng($source, $tmp)
            : imagejpeg($source, $tmp, 90);
        imagedestroy($source);

        abort_unless($ok && file_exists($tmp), 422, 'Image illisible.');

        return new UploadedFile($tmp, $fichier->getClientOriginalName(), $mime, null, true);
    }
}
