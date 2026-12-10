<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('event_media', function (Blueprint $table) {
            $table->foreignId('event_id')->primary()->constrained()->cascadeOnDelete();
            $table->longText('content');
            $table->string('mime_type', 64);
            $table->timestamps();
        });

        Schema::create('profile_media', function (Blueprint $table) {
            $table->foreignId('user_id')->primary()->constrained()->cascadeOnDelete();
            $table->longText('content');
            $table->string('mime_type', 64);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('profile_media');
        Schema::dropIfExists('event_media');
    }
};
