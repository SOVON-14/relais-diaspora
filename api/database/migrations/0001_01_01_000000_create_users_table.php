<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('users', function (Blueprint $table) {
            $table->id();
            $table->string('pseudonyme', 40)->unique();
            $table->string('email')->unique();
            $table->string('password');
            $table->enum('role', ['client', 'intervenant', 'responsable', 'admin'])->default('client');
            $table->enum('statut', ['en_attente', 'valide', 'rejete', 'suspendu'])->default('en_attente');
            $table->timestamp('consentement_le')->nullable();
            $table->string('langue', 5)->default('fr');
            $table->foreignId('pays_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('ville_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('quartier_id')->nullable()->constrained()->nullOnDelete();
            $table->string('photo_chemin')->nullable();
            $table->text('phone_chiffre')->nullable();
            $table->rememberToken();
            $table->softDeletes();
            $table->timestamps();
        });

        Schema::create('sessions', function (Blueprint $table) {
            $table->string('id')->primary();
            $table->foreignId('user_id')->nullable()->index();
            $table->string('ip_address', 45)->nullable();
            $table->text('user_agent')->nullable();
            $table->longText('payload');
            $table->integer('last_activity')->index();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('users');
        Schema::dropIfExists('sessions');
    }
};
