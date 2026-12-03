<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('requests', function (Blueprint $table) {
            $table->id();
            $table->foreignId('client_id')->constrained('users')->restrictOnDelete();
            $table->enum('type', ['course', 'service', 'maison', 'construction']);
            $table->string('titre', 140);
            $table->text('description');
            $table->string('lieu');
            $table->foreignId('quartier_id')->nullable()->constrained()->nullOnDelete();
            $table->unsignedInteger('budget_plafond')->nullable();
            $table->string('delai_souhaite', 100)->nullable();
            $table->enum('statut', ['brouillon', 'publiee', 'attribuee', 'en_cours', 'cloturee', 'annulee'])->default('brouillon');
            $table->jsonb('details')->nullable();
            $table->timestamps();

            $table->index(['statut', 'type']);
            $table->index('quartier_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('requests');
    }
};
