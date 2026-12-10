<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        Schema::create('event_pins', function (Blueprint $table) {
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('event_id')->constrained()->cascadeOnDelete();
            $table->date('reminder_for')->nullable();
            $table->timestamps();
            $table->primary(['user_id', 'event_id']);
        });
    }

    public function down(): void { Schema::dropIfExists('event_pins'); }
};
