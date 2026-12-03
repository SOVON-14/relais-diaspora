<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('payments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('mission_id')->unique()->constrained()->restrictOnDelete();
            $table->unsignedInteger('montant');
            $table->enum('statut', ['initie', 'attente_fonds', 'sequestre', 'versement_envoye', 'attente_confirmation', 'cloture', 'litige'])->default('initie');
            $table->string('idempotency_key', 64)->unique();
            $table->string('preuve_remise')->nullable();
            $table->timestamp('cloturee_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('payments');
    }
};
