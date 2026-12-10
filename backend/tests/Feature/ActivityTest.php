<?php
namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ActivityTest extends TestCase
{
    use RefreshDatabase;

    public function test_reports_open_in_full_and_stay_private(): void
    {
        $admin=User::factory()->create(['admin'=>true]);
        $student=User::factory()->create();
        Sanctum::actingAs($student);
        $this->postJson('/api/reports',['category'=>'bug','title'=>'Calendar issue','description'=>'The complete report with all reproduction steps.','page'=>'Calendar'])->assertOk();
        $notice=DB::table('notices')->where('user_id',$admin->id)->first();
        $this->getJson('/api/notices/'.$notice->id.'/report')->assertForbidden();
        $this->getJson('/api/activity')->assertJsonCount(0,'notices');
        Sanctum::actingAs($admin);
        $this->getJson('/api/notices/'.$notice->id.'/report')->assertOk()->assertJsonPath('description','The complete report with all reproduction steps.')->assertJsonPath('reporter_email',$student->email);
        DB::table('notices')->where('id',$notice->id)->update(['message'=>'Website report: Calendar issue (bug)']);
        $this->getJson('/api/notices/'.$notice->id.'/report')->assertOk()->assertJsonPath('title','Calendar issue');
        Sanctum::actingAs(User::factory()->create(['admin'=>true]));
        $this->getJson('/api/notices/'.$notice->id.'/report')->assertNotFound();
    }
}
