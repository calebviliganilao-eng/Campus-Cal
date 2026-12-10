<?php
namespace Tests\Feature;
use App\Http\Controllers\Bulletin;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\{DB,Storage};
use Tests\TestCase;

class BulletinTest extends TestCase {
    use RefreshDatabase;
    function test_empty_install_and_shared_moderation_order_flow(): void {
        foreach(['users','events','listings','orders','notices'] as $t)$this->assertDatabaseCount($t,0);
        Storage::fake('public');Storage::fake('local');
        $seller=User::factory()->create();$buyer=User::factory()->create();$admin=User::factory()->create(['admin'=>true]);
        $this->actingAs($seller)->postJson('/api/profile',['name'=>'Seller','admin'=>true])->assertOk();
        $this->assertFalse((bool)$seller->fresh()->admin);
        $png=base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/aGcAAAAASUVORK5CYII=');
        $this->postJson('/api/events',['title'=>'Seminar','description'=>'Student seminar','organizer'=>'Council','category'=>'Talk','venue'=>'101','date'=>today()->addDay()->toDateString(),'start'=>'12:00','end'=>'14:00','poster'=>UploadedFile::fake()->createWithContent('poster.png',$png)])->assertOk();
        $this->getJson('/api/data')->assertJsonCount(0,'events');
        $this->actingAs($admin)->postJson('/site/review/events/1',['status'=>'approved'])->assertOk();
        $this->actingAs($seller)->getJson('/api/data')->assertJsonPath('events.0.title','Seminar');
        $this->postJson('/api/listings',['event_id'=>1,'price'=>20,'quantity'=>2,'ticket_type'=>'Admission','proof'=>UploadedFile::fake()->createWithContent('proof.png',$png)])->assertOk();
        $this->getJson('/api/proof/1')->assertForbidden();
        $this->postJson('/api/review/listings/1',['status'=>'approved'])->assertForbidden();
        $this->actingAs($admin)->postJson('/site/review/listings/1',['status'=>'approved'])->assertOk();
        $this->postJson('/site/change/1',['venue'=>'Room 202','date'=>today()->addDay()->toDateString(),'start'=>'13:00','end'=>'15:00'])->assertOk();
        $this->actingAs($buyer)->getJson('/api/data')->assertJsonPath('events.0.venue','Room 202');
        $this->assertTrue(DB::table('notices')->where('user_id',$buyer->id)->where('message','like','%Room 202%')->exists());
        $this->actingAs($buyer)->postJson('/api/listings/1/buy',['quantity'=>2])->assertOk();
        $this->postJson('/api/listings/1/buy',['quantity'=>1])->assertConflict();
        $this->postJson('/api/orders/1/confirmed')->assertForbidden();
        $this->postJson('/api/orders/1/cancelled')->assertOk();
        $this->postJson('/api/listings/1/buy',['quantity'=>1])->assertOk();
        $this->actingAs($seller)->postJson('/site/orders/2/confirmed')->assertOk();
        $this->getJson('/api/data')->assertJsonPath('listings.0.availability','Partially sold');
        $this->assertDatabaseHas('notices',['user_id'=>$seller->id,'message'=>'Order #2 for Seminar confirmed']);
        $this->actingAs($buyer)->postJson('/api/listings/1/buy',['quantity'=>1])->assertOk();
        $this->travel(2)->days();Bulletin::expire();Bulletin::expire();
        $this->assertDatabaseHas('orders',['id'=>3,'status'=>'expired']);
        $this->assertDatabaseHas('listings',['id'=>1,'reserved'=>0,'sold'=>1]);
        $this->assertSame(1,DB::table('notices')->where('message','Seminar expired with 1 unsold.')->count());
    }
}

