<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('pays', function (Blueprint $table) {
            $table->id();
            $table->string('iso_code', 2)->unique();
            $table->string('nom', 80)->unique();
            $table->timestamps();
        });

        Schema::create('villes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('pays_id')->constrained()->restrictOnDelete();
            $table->string('nom', 100);
            $table->timestamps();

            $table->unique(['pays_id', 'nom']);
        });

        Schema::create('quartiers', function (Blueprint $table) {
            $table->id();
            $table->foreignId('ville_id')->constrained()->restrictOnDelete();
            $table->string('nom', 100);
            $table->timestamps();

            $table->unique(['ville_id', 'nom']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('quartiers');
        Schema::dropIfExists('villes');
        Schema::dropIfExists('pays');
    }
};
