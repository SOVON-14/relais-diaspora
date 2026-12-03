<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('offers', function (Blueprint $table) {
            $table->id();
            $table->foreignId('request_id')->constrained()->cascadeOnDelete();
            $table->foreignId('intervenant_id')->constrained('users')->restrictOnDelete();
            $table->unsignedInteger('prix');
            $table->string('delai', 100);
            $table->text('message')->nullable();
            $table->enum('statut', ['proposee', 'acceptee', 'refusee', 'retiree', 'expiree'])->default('proposee');
            $table->timestamps();

            $table->index(['request_id', 'statut']);
            $table->index('intervenant_id');
        });

        if (DB::getDriverName() === 'pgsql') {
            DB::statement("CREATE UNIQUE INDEX offers_one_acceptee_par_request ON offers (request_id) WHERE statut = 'acceptee'");
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('offers');
    }
};
