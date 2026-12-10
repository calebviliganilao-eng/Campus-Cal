<?php
namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Routing\Middleware\ThrottleRequests;
use Tests\TestCase;

class RegistrationTest extends TestCase
{
    use RefreshDatabase;

    public function test_registration_rules_apply_to_web_and_android(): void
    {
        $this->withoutMiddleware(ThrottleRequests::class);
        foreach (['site', 'api'] as $channel) {
            $valid = ['name'=>'QA Student', 'email'=>$channel.'@g.msuiit.edu.ph', 'password'=>'CampusTest12!'];
            foreach (['student@gmail.com', 'student@msuiit.edu.ph', 'student@g.msuiit.edu.ph.evil.test'] as $email) {
                $this->postJson('/'.$channel.'/register', [...$valid, 'email'=>$email])->assertUnprocessable()->assertJsonValidationErrors('email');
            }
            foreach (['campustest12!', 'CAMPUSTEST12!', 'CampusTesting!', 'CampusTest123', 'Aa1!short'] as $password) {
                $this->postJson('/'.$channel.'/register', [...$valid, 'password'=>$password])->assertUnprocessable()->assertJsonValidationErrors('password');
            }
            $this->assertDatabaseCount('users', $channel === 'site' ? 0 : 1);
            $this->postJson('/'.$channel.'/register', [...$valid, 'email'=>strtoupper($valid['email']), 'admin'=>true])->assertOk();
            $this->assertDatabaseHas('users', ['email'=>$valid['email'], 'admin'=>false]);
            $this->postJson('/'.$channel.'/register', $valid)->assertUnprocessable()->assertJsonValidationErrors('email');
        }
    }

    public function test_existing_non_campus_accounts_can_still_sign_in(): void
    {
        User::factory()->create(['email'=>'existing@example.test', 'password'=>'existing-password']);
        foreach (['site', 'api'] as $channel) {
            $this->postJson('/'.$channel.'/login', ['email'=>'existing@example.test', 'password'=>'existing-password'])->assertOk();
        }
    }
}
