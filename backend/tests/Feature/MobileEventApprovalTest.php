<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class MobileEventApprovalTest extends TestCase
{
    use RefreshDatabase;

    public function test_students_submit_and_administrators_approve_on_mobile(): void
    {
        $student = User::factory()->create();
        $viewer = User::factory()->create();
        $admin = User::factory()->create(['admin' => true]);
        $png = base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/aGcAAAAASUVORK5CYII=');
        $event = [
            'title' => 'Campus Seminar',
            'description' => 'Seminar for students',
            'category' => 'Academic & Research',
            'organizer' => 'Student Council',
            'venue' => 'Campus Hall',
            'date' => today()->addDay()->toDateString(),
            'start' => '09:00',
            'end' => '10:00',
            'poster' => UploadedFile::fake()->createWithContent('poster.png', $png),
        ];

        Sanctum::actingAs($admin);
        $this->post('/api/events', $event)->assertForbidden();
        $this->assertDatabaseCount('events', 0);

        Sanctum::actingAs($student);
        $this->post('/api/events', $event)->assertOk();
        $this->getJson('/api/admin')->assertForbidden();
        $this->postJson('/api/review/events/1', ['status' => 'approved'])->assertForbidden();

        Sanctum::actingAs($viewer);
        $this->get('/api/events/1/poster')->assertNotFound();
        $this->getJson('/api/data')->assertJsonCount(0, 'events');

        Sanctum::actingAs($admin);
        $this->getJson('/api/admin')->assertJsonPath('events.0.title', 'Campus Seminar');
        $this->getJson('/api/activity')->assertJsonPath('pending_events', 1)->assertJsonPath('notices.0.message', 'Event submitted #1: Campus Seminar');
        $this->get('/api/events/1/poster')->assertOk()->assertHeader('Content-Type', 'image/png');
        $this->postJson('/api/review/events/1', ['status' => 'approved'])->assertOk();
        $this->postJson('/api/review/events/1', ['status' => 'approved'])->assertNotFound();
        $this->getJson('/api/admin')->assertJsonCount(0, 'events');
        $this->getJson('/api/activity')->assertJsonPath('pending_events', 0);
        Sanctum::actingAs($student);
        $this->getJson('/api/activity')->assertJsonCount(1, 'notices')->assertJsonPath('notices.0.message', 'Event approved #1: Campus Seminar');

        Sanctum::actingAs($viewer);
        $this->getJson('/api/data')->assertJsonPath('events.0.status', 'approved');
        $this->get('/api/events/1/poster')->assertOk();
    }
}
