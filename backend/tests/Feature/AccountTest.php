<?php
namespace Tests\Feature;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;
class AccountTest extends TestCase {
    use RefreshDatabase;
    function test_token_and_admin_access_boundary(): void {
        $token=$this->postJson('/api/register',['name'=>'Student','email'=>'student@g.msuiit.edu.ph','password'=>'Unique-test-password1!','admin'=>true])->assertOk()->json('token');
        $this->withToken($token)->getJson('/api/data')->assertOk()->assertJsonPath('user.admin',false);
        $this->getJson('/api/admin')->assertForbidden();
        $this->postJson('/api/access')->assertOk();
        $this->postJson('/api/review/access_requests/1',['status'=>'approved'])->assertForbidden();
        $admin=User::factory()->create(['admin'=>true]);
        $this->actingAs($admin)->postJson('/site/review/access_requests/1',['status'=>'approved'])->assertOk();
        $this->assertDatabaseHas('access_requests',['reviewer_id'=>$admin->id,'status'=>'approved']);
        $this->assertDatabaseHas('users',['email'=>'student@g.msuiit.edu.ph','admin'=>1]);
    }
}
