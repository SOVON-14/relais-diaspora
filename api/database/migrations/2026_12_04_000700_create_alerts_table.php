<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('alerts', function (Blueprint $table) {
            $table->id();
            $table->enum('type', ['contact_coordonnees', 'contact_responsable', 'contournement', 'recidive', 'litige']);
            $table->foreignId('user_id')->constrained()->restrictOnDelete();
            $table->foreignId('mission_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('message_id')->nullable()->constrained()->nullOnDelete();
            $table->string('extrait', 140);
            $table->decimal('score', 4, 3);
            $table->enum('statut', ['nouvelle', 'en_cours', 'traitee'])->default('nouvelle');
            $table->text('decision')->nullable();
            $table->timestamp('created_at')->nullable();
            $table->timestamp('traitee_at')->nullable();

            $table->index(['statut', 'type']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('alerts');
    }
};
