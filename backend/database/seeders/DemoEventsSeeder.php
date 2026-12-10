<?php
namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class DemoEventsSeeder extends Seeder
{
    public function run(): void
    {
        $student=DB::table('users')->where('email','student@campuscal.test')->first();
        $organizer=DB::table('users')->where('email','organizer@campuscal.test')->first();
        $admin=DB::table('users')->where('admin',true)->orderBy('id')->first();
        if (!$student || !$organizer || !$admin) throw new \RuntimeException('Create the CampusCal demo accounts before seeding demo events.');
        foreach([
            [$student->id,['campus_id'=>'CC-DEMO-0002','college'=>'College of Computer Studies','program'=>'BS Computer Science','year_level'=>'3rd Year','phone'=>'+63 900 000 0002','bio'=>'Student demo profile for CampusCal.']],
            [$organizer->id,['campus_id'=>'CC-DEMO-0003','college'=>'College of Engineering and Technology','program'=>'BS Civil Engineering','year_level'=>'4th Year','phone'=>'+63 900 000 0003','bio'=>'Student organizer demo profile for CampusCal.']],
            [$admin->id,['campus_id'=>'CC-DEMO-0004','college'=>'Office of Student Affairs','program'=>'Campus Administrator','phone'=>'+63 900 000 0004','bio'=>'Administrator demo profile for CampusCal.']],
        ] as [$userId,$profile]) DB::table('users')->where('id',$userId)->whereNull('campus_id')->update($profile);

        Storage::disk('public')->put('posters/campuscal-demo.jpg',file_get_contents(public_path('images/graduation.jpg')));
        $events=[
            ['title'=>'Campus Technology & Innovation Week','category'=>'Campus Event','organizer'=>'MSU-IIT Student Council','venue'=>'MSU-IIT Gymnasium','description'=>'A week of student-led technology showcases, hands-on workshops, and campus innovation talks.','days'=>2,'start'=>'09:00','end'=>'16:00','participants'=>'Students, faculty, and campus organizations','user_id'=>$organizer->id,'status'=>'approved','reviewer_id'=>$admin->id],
            ['title'=>'MSU-IIT Student Research Colloquium','category'=>'Room Change','organizer'=>'College of Engineering and Technology','venue'=>'Engineering Theater','description'=>'Student researchers present current projects and discuss practical applications with the campus community.','days'=>4,'start'=>'13:00','end'=>'16:30','participants'=>'Research presenters, faculty, and students','user_id'=>$organizer->id,'status'=>'approved','reviewer_id'=>$admin->id],
            ['title'=>'College of Engineering Open House','category'=>'Campus Event','organizer'=>'College of Engineering and Technology','venue'=>'CET Main Building','description'=>'Explore student projects, laboratories, and engineering programs during the college open house.','days'=>9,'start'=>'10:00','end'=>'15:00','participants'=>'Prospective students, families, faculty, and students','user_id'=>$organizer->id,'status'=>'approved','reviewer_id'=>$admin->id],
            ['title'=>'Student Leadership Summit','category'=>'Campus Event','organizer'=>'Campus Student Organizations','venue'=>'Cassak Hall Auditorium','description'=>'A proposed day of leadership workshops and collaboration for student organization officers.','days'=>12,'start'=>'08:30','end'=>'15:00','participants'=>'Student organization officers','user_id'=>$organizer->id,'status'=>'pending','reviewer_id'=>null],
            ['title'=>'Campus Arts and Culture Night','category'=>'Cancelled Activity','organizer'=>'MSU-IIT Student Council','venue'=>'MSU-IIT Amphitheater','description'=>'A campus evening celebrating student performances, music, and local culture.','days'=>15,'start'=>'17:00','end'=>'20:00','participants'=>'Students and campus guests','user_id'=>$admin->id,'status'=>'cancelled','reviewer_id'=>$admin->id],
        ];
        $ids=[];
        foreach($events as $event){
            $id=DB::table('events')->where(['user_id'=>$event['user_id'],'title'=>$event['title']])->value('id');
            if(!$id){
                $days=$event['days'];unset($event['days']);
                $id=DB::table('events')->insertGetId($event+['date'=>now()->addDays($days)->toDateString(),'poster'=>'posters/campuscal-demo.jpg','reviewed_at'=>in_array($event['status'],['approved','cancelled'],true)?now():null,'participants'=>$event['participants']]);
            }
            $ids[$event['title']]=$id;
        }

        $colloquium=$ids['MSU-IIT Student Research Colloquium'];
        if(!DB::table('venue_change_requests')->where(['event_id'=>$colloquium,'to_venue'=>'Engineering Theater','status'=>'approved'])->exists()){
            DB::table('venue_change_requests')->insert(['event_id'=>$colloquium,'user_id'=>$organizer->id,'from_venue'=>'CET Lecture Hall 1','to_venue'=>'Engineering Theater','status'=>'approved','reviewer_id'=>$admin->id,'reviewed_at'=>now(),'created_at'=>now(),'updated_at'=>now()]);
        }
        DB::table('event_pins')->insertOrIgnore(['user_id'=>$student->id,'event_id'=>$ids['Campus Technology & Innovation Week'],'reminder_for'=>null,'created_at'=>now(),'updated_at'=>now()]);
        $message='Venue changed for MSU-IIT Student Research Colloquium: CET Lecture Hall 1 → Engineering Theater';
        foreach(DB::table('users')->pluck('id') as $userId){
            if(!DB::table('notices')->where(['user_id'=>$userId,'message'=>$message])->exists())DB::table('notices')->insert(['user_id'=>$userId,'message'=>$message,'created_at'=>now()]);
        }
    }
}
