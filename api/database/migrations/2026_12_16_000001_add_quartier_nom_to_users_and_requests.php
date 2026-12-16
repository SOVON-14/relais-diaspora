<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('pays_nom', 100)->nullable()->after('pays_id');
            $table->string('ville_nom', 100)->nullable()->after('ville_id');
            $table->string('quartier_nom', 100)->nullable()->after('quartier_id');
        });

        Schema::table('requests', function (Blueprint $table) {
            $table->string('quartier_nom', 100)->nullable()->after('quartier_id');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn(['pays_nom', 'ville_nom', 'quartier_nom']);
        });

        Schema::table('requests', function (Blueprint $table) {
            $table->dropColumn('quartier_nom');
        });
    }
};
