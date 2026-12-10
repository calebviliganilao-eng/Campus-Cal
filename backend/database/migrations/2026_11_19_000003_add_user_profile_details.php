<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        Schema::table('users', function (Blueprint $table) {
            $table->string('campus_id',40)->nullable()->unique();
            $table->string('college',160)->nullable();
            $table->string('program',160)->nullable();
            $table->string('year_level',32)->nullable();
            $table->string('phone',40)->nullable();
            $table->text('bio')->nullable();
            $table->string('avatar_path')->nullable();
        });
    }

    public function down(): void {
        Schema::table('users', fn (Blueprint $table) => $table->dropColumn(['campus_id','college','program','year_level','phone','bio','avatar_path']));
    }
};
