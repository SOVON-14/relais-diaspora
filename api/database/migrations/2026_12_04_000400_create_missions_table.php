<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('missions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('request_id')->unique()->constrained()->restrictOnDelete();
            $table->foreignId('offer_id')->unique()->constrained()->restrictOnDelete();
            $table->foreignId('client_id')->constrained('users')->restrictOnDelete();
            $table->foreignId('intervenant_id')->constrained('users')->restrictOnDelete();
            $table->enum('statut', ['attribuee', 'en_cours', 'preuve_deposee', 'en_route', 'livree', 'confirmee', 'litige', 'annulee'])->default('attribuee');
            $table->string('code_remise_hash')->nullable();
            $table->timestamp('adresse_visible_le')->nullable();
            $table->timestamp('cloturee_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('missions');
    }
};
