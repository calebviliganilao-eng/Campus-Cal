<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
return new class extends Migration {
 public function up(): void {
  Schema::table('events',fn(Blueprint $t)=>$t->string('participants')->default(''));
  Schema::create('venue_change_requests',function(Blueprint $t){
   $t->id();$t->foreignId('event_id')->constrained()->cascadeOnDelete();
   $t->foreignId('user_id')->constrained();$t->string('from_venue');$t->string('to_venue');
   $t->string('status')->default('pending')->index();$t->foreignId('reviewer_id')->nullable()->constrained('users');
   $t->timestamp('reviewed_at')->nullable();$t->timestamps();
  });
 }
 public function down(): void {Schema::dropIfExists('venue_change_requests');Schema::table('events',fn(Blueprint $t)=>$t->dropColumn('participants'));}
};
