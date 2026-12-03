<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('mission_steps', function (Blueprint $table) {
            $table->id();
            $table->foreignId('mission_id')->constrained()->cascadeOnDelete();
            $table->foreignId('auteur_id')->constrained('users')->restrictOnDelete();
            $table->enum('type', ['depart', 'etape', 'preuve', 'compte_rendu', 'litige']);
            $table->text('commentaire')->nullable();
            $table->string('chemin_photo')->nullable();
            $table->unsignedSmallInteger('position');
            $table->timestamp('created_at')->nullable();

            $table->index(['mission_id', 'position']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('mission_steps');
    }
};
