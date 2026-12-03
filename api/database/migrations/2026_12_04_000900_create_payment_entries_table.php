<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('payment_entries', function (Blueprint $table) {
            $table->id();
            $table->foreignId('payment_id')->constrained()->cascadeOnDelete();
            $table->enum('sens', ['debit', 'credit', 'blocage', 'deblocage']);
            $table->unsignedInteger('montant');
            $table->string('reference', 100);
            $table->string('motif', 255);
            $table->timestamp('created_at')->nullable();

            $table->index('payment_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('payment_entries');
    }
};
