<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('otps', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->string('email')->nullable();
            $table->enum('objet', ['inscription', 'remise', 'paiement']);
            $table->string('code_hash');
            $table->timestamp('expire_le');
            $table->timestamp('consomme_le')->nullable();
            $table->unsignedSmallInteger('tentatives')->default(0);
            $table->timestamp('created_at')->nullable();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('otps');
    }
};
