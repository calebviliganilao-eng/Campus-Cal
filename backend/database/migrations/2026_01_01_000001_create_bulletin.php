<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        Schema::table('users', fn(Blueprint $t) => $t->boolean('admin')->default(false));
        foreach (['events','listings','access_requests'] as $name) {
            Schema::create($name,function(Blueprint $t) use ($name) {
                $t->id();
                $t->foreignId('user_id')->constrained();
                $t->string('status')->default('pending')->index();
                $t->foreignId('reviewer_id')->nullable()->constrained('users');
                $t->timestamp('reviewed_at')->nullable();
                if ($name === 'events') {
                    foreach (['title','category','organizer','venue','poster'] as $field) $t->string($field);
                    $t->text('description');
                    $t->date('date')->index();
                    $t->time('start');
                    $t->time('end');
                } elseif ($name === 'listings') {
                    $t->foreignId('event_id')->constrained();
                    $t->string('ticket_type');
                    $t->decimal('price',10,2);
                    $t->unsignedInteger('quantity');
                    $t->unsignedInteger('reserved')->default(0);
                    $t->unsignedInteger('sold')->default(0);
                    $t->string('proof');
                    $t->boolean('expiry_notified')->default(false);
                }
            });
        }
        Schema::create('orders',function(Blueprint $t){
            $t->id();
            $t->foreignId('user_id')->constrained();
            $t->foreignId('listing_id')->constrained();
            $t->unsignedInteger('quantity');
            $t->string('status')->index();
            $t->timestamp('expires_at')->index();
        });
        Schema::create('notices',function(Blueprint $t){
            $t->id();
            $t->foreignId('user_id')->constrained();
            $t->string('message');
            $t->timestamp('created_at');
            $t->boolean('is_read')->default(false);
        });
    }
    public function down(): void {
        foreach(['notices','orders','access_requests','listings','events'] as $table) Schema::dropIfExists($table);
        Schema::table('users',fn(Blueprint $t)=>$t->dropColumn('admin'));
    }
};
