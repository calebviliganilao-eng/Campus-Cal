<?php
namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class PresentationEventsSeeder extends Seeder
{
    public function run(): void
    {
        $admin = DB::table('users')->where('admin', true)->orderBy('id')->value('id');
        if (!$admin) throw new \RuntimeException('An existing administrator is required.');
        $image = base64_encode(file_get_contents(public_path('images/graduation.jpg')));
        $events = [
            ['Campus Innovation Showcase', '2026-12-11', '09:00', '12:00', 'MSU-IIT Gymnasium', 'Technology', 'Explore student prototypes, software projects, and interactive demonstrations.'],
            ['Student Research Forum', '2026-12-12', '13:00', '16:00', 'Engineering Theater', 'Academic', 'Discover student research through short presentations and a moderated discussion.'],
            ['Student Leadership Workshop', '2026-12-14', '08:30', '12:00', 'Cassak Hall Auditorium', 'Workshop', 'Practice teamwork, project planning, and inclusive student leadership.'],
            ['Arts and Culture Showcase', '2026-12-16', '17:00', '19:30', 'MSU-IIT Amphitheater', 'Arts & Culture', 'Enjoy a sample program of music, dance, and student creative work.'],
            ['Campus Sports and Wellness Day', '2026-12-18', '07:00', '11:00', 'MSU-IIT Gymnasium', 'Sports', 'Join a sample schedule of friendly sports, fitness activities, and wellness sessions.'],
        ];
        DB::transaction(function () use ($events, $admin, $image) {
            foreach ($events as [$title, $date, $start, $end, $venue, $category, $description]) {
                $title .= ' [Presentation Demo]';
                if (DB::table('events')->where('title', $title)->exists()) continue;
                $id = DB::table('events')->insertGetId([
                    'user_id' => $admin, 'title' => $title,
                    'description' => 'Presentation demonstration only — not an official scheduled campus activity. '.$description,
                    'date' => $date, 'start' => $start, 'end' => $end, 'venue' => $venue,
                    'category' => $category, 'organizer' => 'CampusCal Presentation Team',
                    'participants' => 'Presentation participants', 'status' => 'approved',
                    'reviewer_id' => $admin, 'reviewed_at' => now(), 'poster' => 'database',
                ]);
                DB::table('event_media')->insert(['event_id' => $id, 'content' => $image, 'mime_type' => 'image/jpeg', 'created_at' => now(), 'updated_at' => now()]);
                $this->command->info($title.' | '.$date.' | ID '.$id);
            }
        });
        $this->command->info('Presentation demo events: '.DB::table('events')->where('title', 'like', '%[Presentation Demo]')->count());
    }
}
