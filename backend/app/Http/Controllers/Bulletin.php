<?php
namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\{DB,Storage};

class Bulletin extends Controller
{
    private static function requireAdmin(Request $r): void { abort_unless($r->user()->admin,403); }
    private static function notice(int $user,string $message): void { DB::table('notices')->insert(['user_id'=>$user,'message'=>$message,'created_at'=>now()]); }

    function activity(Request $r): array
    {
        return ['notices'=>DB::table('notices')->where('user_id',$r->user()->id)->orderByDesc('id')->get(),
            'pending_events'=>$r->user()->admin?DB::table('events')->where('status','pending')->count():0];
    }

    function reportDetails(Request $r,int $id)
    {
        self::requireAdmin($r);
        $notice=DB::table('notices')->where(['id'=>$id,'user_id'=>$r->user()->id])->first();
        abort_unless($notice,404);
        $reports=DB::table('site_reports')->join('users','users.id','=','site_reports.user_id');
        if(preg_match('/^Website report #(\d+): /',$notice->message,$match)) $reports->where('site_reports.id',(int)$match[1]);
        else {
            abort_unless(preg_match('/^Website report: (.+) \((bug|question|feedback)\)$/s',$notice->message,$match),404);
            $reports->where('title',$match[1])->where('category',$match[2])->where('site_reports.created_at','<=',$notice->created_at)->orderByDesc('site_reports.id');
        }
        $report=$reports->first(['site_reports.*','users.name as reporter_name','users.email as reporter_email']);
        abort_unless($report,404);
        return $report;
    }

    function data(Request $r): array
    {
        $u=$r->user();
        $events=DB::table('events')->join('users as authors','authors.id','=','events.user_id')->whereIn('events.status',$u->admin?['pending','approved','cancelled']:['approved','cancelled'])->where('events.date','>=',now()->subMonthsNoOverflow(2)->toDateString())->orderBy('date')->orderBy('start')->get(['events.*','authors.name as written_by']);
        if (app()->environment('production')) {
            $events = $events->reject(fn($event) => in_array($event->title, config('campuscal.test_event_titles', []), true))->values();
        }
        $venueRequests=DB::table('venue_change_requests')->where('status','approved')
            ->orWhere(fn($query)=>$query->where('status','pending')->where('user_id',$u->id))
            ->orderByDesc('reviewed_at')->get(['event_id','from_venue','status']);
        $changes=$venueRequests->where('status','approved')->groupBy('event_id');
        $events->each(function($e)use($changes){$c=$changes->get($e->id)?->first();$e->previous_venue=$c?->from_venue;$e->participants=$e->participants??'';$e->poster_url=url('/site/events/'.$e->id.'/poster');});
        $submissions=DB::table('events')->join('users as authors','authors.id','=','events.user_id')->where('events.user_id',$u->id)->orderByDesc('events.id')->get(['events.*','authors.name as written_by']);
        $submissions->each(fn($e)=>$e->poster_url=url('/site/events/'.$e->id.'/poster'));
        return ['user'=>['id'=>$u->id,'name'=>$u->name,'email'=>$u->email,'admin'=>(bool)$u->admin,'campus_id'=>$u->campus_id,'college'=>$u->college,'program'=>$u->program,'year_level'=>$u->year_level,'phone'=>$u->phone,'bio'=>$u->bio,'avatar_path'=>$u->avatar_path,'avatar_url'=>$u->avatar_path?url('/site/profile/avatar'):null],
            'events'=>$events,'submissions'=>$submissions,'pending_events'=>$u->admin?DB::table('events')->where('status','pending')->count():0,
            'description_requests'=>DB::table('description_change_requests')->where('user_id',$u->id)->orderByDesc('id')->get(),
            'pending_venue_event_ids'=>$venueRequests->where('status','pending')->pluck('event_id')->values(),
            'pinned_events'=>DB::table('event_pins')->where('user_id',$u->id)->get(['event_id','reminder_for']),
            'notices'=>DB::table('notices')->where('user_id',$u->id)->orderByDesc('created_at')->limit(50)->get(),
            'access'=>DB::table('access_requests')->where('user_id',$u->id)->get()];
    }

    function updateProfile(Request $r): array
    {
        $v=$r->validate(['name'=>'required|string|max:100','campus_id'=>'nullable|string|max:40|unique:users,campus_id,'.$r->user()->id,'college'=>'nullable|string|max:160','program'=>'nullable|string|max:160','year_level'=>'nullable|in:1st Year,2nd Year,3rd Year,4th Year,5th Year,Graduate,Faculty / Staff','phone'=>'nullable|string|max:40','bio'=>'nullable|string|max:500','avatar'=>'nullable|image|mimes:jpg,jpeg,png,webp|max:3072']);
        $u=$r->user();$old=$u->avatar_path;$image=$r->file('avatar');unset($v['avatar']);
        DB::transaction(function()use($v,$u,$image){if($image){DB::table('profile_media')->updateOrInsert(['user_id'=>$u->id],['content'=>base64_encode($image->getContent()),'mime_type'=>$image->getMimeType(),'created_at'=>now(),'updated_at'=>now()]);$v['avatar_path']='database';}DB::table('users')->where('id',$u->id)->update($v);});
        if($image&&$old&&$old!=='database')Storage::disk('public')->delete($old);
        return ['ok'=>true];
    }

    private static function sendImage($media)
    {
        abort_unless($media&&in_array($media->mime_type,['image/jpeg','image/png','image/webp'],true),404);
        $content=base64_decode($media->content,true);abort_unless($content!==false,404);
        return response($content,200,['Content-Type'=>$media->mime_type,'Cache-Control'=>'private, max-age=300','X-Content-Type-Options'=>'nosniff']);
    }

    function poster(Request $r,int $id)
    {
        $e=DB::table('events')->where('id',$id)->first(['id','user_id','status','poster']);abort_unless($e,404);
        $u=$r->user();abort_unless(in_array($e->status,['approved','cancelled'],true)||($u&&($u->admin||(int)$u->id===(int)$e->user_id)),404);
        $media=DB::table('event_media')->where('event_id',$id)->first();if($media)return self::sendImage($media);
        if(!$e->poster||$e->poster==='database'||!Storage::disk('public')->exists($e->poster))return redirect('/images/graduation.jpg');
        return Storage::disk('public')->response($e->poster,null,['Cache-Control'=>'private, max-age=300','X-Content-Type-Options'=>'nosniff']);
    }

    function profileAvatar(Request $r)
    {
        $media=DB::table('profile_media')->where('user_id',$r->user()->id)->first();if($media)return self::sendImage($media);
        $path=$r->user()->avatar_path;abort_unless($path&&$path!=='database'&&Storage::disk('public')->exists($path),404);
        return Storage::disk('public')->response($path,null,['Cache-Control'=>'private, max-age=300','X-Content-Type-Options'=>'nosniff']);
    }

    function pinEvent(Request $r,int $id): array
    {
        $event=DB::table('events')->where(['id'=>$id,'status'=>'approved'])->first(['id','title','date','start','venue']);
        abort_unless($event,404);
        $inserted=DB::table('event_pins')->insertOrIgnore(['user_id'=>$r->user()->id,'event_id'=>$id,'created_at'=>now(),'updated_at'=>now()]);
        if($inserted)self::notice((int)$r->user()->id,"Saved event: {$event->title} is on {$event->date} at {$event->start} in {$event->venue}.");
        return ['ok'=>true];
    }

    function unpinEvent(Request $r,int $id): array
    {
        DB::table('event_pins')->where(['user_id'=>$r->user()->id,'event_id'=>$id])->delete();
        return ['ok'=>true];
    }

    function readPinnedReminder(Request $r,int $id): array
    {
        $date=DB::table('events')->where(['id'=>$id,'status'=>'approved'])->value('date');
        abort_unless($date,404);
        abort_unless(DB::table('event_pins')->where(['user_id'=>$r->user()->id,'event_id'=>$id])->update(['reminder_for'=>$date,'updated_at'=>now()]),404);
        return ['ok'=>true];
    }

    function submit(Request $r): array
    {
        abort_if($r->is('api/*') && $r->user()->admin, 403, 'Administrators can approve events in the mobile app.');
        $v=$r->validate(['title'=>'required|string|max:255','description'=>'required|string|max:10000','category'=>'required|string|max:100','date'=>'required|date','start'=>'required|date_format:H:i','end'=>'required|date_format:H:i|after:start','venue'=>'required|string|max:255','poster'=>'required|image|mimes:jpg,jpeg,png,webp|max:3072','organizer'=>'required|string|max:255','participants'=>'nullable|string|max:1000']);
        $image=$r->file('poster');$v['poster']='database';$v['user_id']=$r->user()->id;$v['status']=$r->user()->admin?'approved':'pending';
        $v['participants']=$v['participants']??'';DB::transaction(function()use($v,$image){$id=DB::table('events')->insertGetId($v);DB::table('event_media')->insert(['event_id'=>$id,'content'=>base64_encode($image->getContent()),'mime_type'=>$image->getMimeType(),'created_at'=>now(),'updated_at'=>now()]);
            if($v['status']==='pending')foreach(DB::table('users')->where('admin',true)->pluck('id') as $admin)self::notice((int)$admin,'Event submitted #'.$id.': '.$v['title']);
        });return ['ok'=>true];
    }

    function submitReport(Request $r): array
    {
        $v=$r->validate(['category'=>'required|in:bug,question,feedback','title'=>'required|string|min:3|max:120','description'=>'required|string|min:10|max:3000','page'=>'required|string|max:80']);
        $id=DB::table('site_reports')->insertGetId(['user_id'=>$r->user()->id,...$v,'status'=>'open','created_at'=>now(),'updated_at'=>now()]);
        foreach(DB::table('users')->where('admin',true)->pluck('id') as $admin) self::notice((int)$admin,'Website report #'.$id.': '.$v['title'].' ('.$v['category'].')');
        return ['ok'=>true,'id'=>$id];
    }

    function requestDescription(Request $r,int $id): array
    {
        $v=$r->validate(['description'=>'required|string|min:10|max:10000']);
        return DB::transaction(function()use($r,$id,$v){
            $e=DB::table('events')->where('id',$id)->lockForUpdate()->first();
            abort_unless($e&&(int)$e->user_id===(int)$r->user()->id&&$e->status==='approved'&&!$r->user()->admin,403,'Only the event creator can request changes to an approved event.');
            abort_if($e->description===$v['description'],422,'Write a description that differs from the current one.');
            abort_if(DB::table('description_change_requests')->where(['event_id'=>$id,'status'=>'pending'])->exists(),409,'A description change is already awaiting review.');
            DB::table('description_change_requests')->insert(['event_id'=>$id,'user_id'=>$r->user()->id,'current_description'=>$e->description,'proposed_description'=>$v['description'],'status'=>'pending','created_at'=>now(),'updated_at'=>now()]);
            return ['ok'=>true];
        });
    }

    function reviewDescription(Request $r,int $id): array
    {
        self::requireAdmin($r);$v=$r->validate(['status'=>'required|in:approved,rejected']);
        return DB::transaction(function()use($r,$id,$v){
            $q=DB::table('description_change_requests')->where('id',$id)->lockForUpdate()->first();abort_unless($q&&$q->status==='pending',404);
            $e=DB::table('events')->where('id',$q->event_id)->lockForUpdate()->first();abort_unless($e,404);
            $now=now();
            if($v['status']==='approved')DB::table('events')->where('id',$e->id)->update(['description'=>$q->proposed_description,'updated_at'=>$now]);
            DB::table('description_change_requests')->where('id',$id)->update(['status'=>$v['status'],'reviewer_id'=>$r->user()->id,'reviewed_at'=>$now,'updated_at'=>$now]);
            self::notice((int)$q->user_id,'Your requested description change for '.$e->title.' was '.$v['status'].'.');
            return ['ok'=>true];
        });
    }

    function requestVenue(Request $r,int $id): array
    {
        $v=$r->validate(['venue'=>'required|string|max:255']);
        return DB::transaction(function()use($r,$id,$v){$e=DB::table('events')->where('id',$id)->lockForUpdate()->first();abort_unless($e&&(int)$e->user_id===(int)$r->user()->id&&$e->status==='approved',403,'Only the event creator can request a venue change.');abort_if($e->venue===$v['venue'],422,'Choose a different venue.');abort_if(DB::table('venue_change_requests')->where(['event_id'=>$id,'status'=>'pending'])->exists(),409,'A venue change is already awaiting review.');DB::table('venue_change_requests')->insert(['event_id'=>$id,'user_id'=>$r->user()->id,'from_venue'=>$e->venue,'to_venue'=>$v['venue'],'status'=>'pending','created_at'=>now(),'updated_at'=>now()]);return ['ok'=>true];});
    }

    function reviewVenue(Request $r,int $id): array
    {
        self::requireAdmin($r);$v=$r->validate(['status'=>'required|in:approved,rejected']);
        return DB::transaction(function()use($r,$id,$v){$q=DB::table('venue_change_requests')->where('id',$id)->lockForUpdate()->first();abort_unless($q&&$q->status==='pending',404);$now=now();DB::table('venue_change_requests')->where('id',$id)->update(['status'=>$v['status'],'reviewer_id'=>$r->user()->id,'reviewed_at'=>$now,'updated_at'=>$now]);if($v['status']==='approved'){DB::table('events')->where('id',$q->event_id)->update(['venue'=>$q->to_venue]);$title=DB::table('events')->where('id',$q->event_id)->value('title');foreach(DB::table('users')->pluck('id') as $uid)self::notice($uid,"Venue changed for {$title}: {$q->from_venue} → {$q->to_venue}");}return ['ok'=>true];});
    }

    function admin(Request $r): array
    {
        self::requireAdmin($r);$descriptions=DB::table('description_change_requests')->join('events','events.id','=','description_change_requests.event_id')->join('users','users.id','=','description_change_requests.user_id')->where('description_change_requests.status','pending')->orderBy('description_change_requests.created_at')->get(['description_change_requests.*','events.title as event_title','events.date as event_date','events.start as event_start','events.venue as event_venue','events.poster','users.name as author']);$descriptions->each(fn($q)=>$q->poster_url=url('/site/events/'.$q->event_id.'/poster'));return ['events'=>DB::table('events')->join('users','users.id','=','events.user_id')->where('events.status','pending')->orderBy('events.id')->get(['events.*','users.name as author']),
            'access_requests'=>DB::table('access_requests')->join('users','users.id','=','access_requests.user_id')->where('access_requests.status','pending')->orderBy('access_requests.id')->get(['access_requests.*','users.name as requester_name','users.email as requester_email','users.campus_id']),
            'venue_requests'=>DB::table('venue_change_requests')->join('events','events.id','=','venue_change_requests.event_id')->join('users','users.id','=','venue_change_requests.user_id')->where('venue_change_requests.status','pending')->orderBy('venue_change_requests.created_at')->get(['venue_change_requests.*','events.title','events.date as event_date','events.start as event_start','events.end as event_end','users.name as author','users.email as requester_email']),
            'description_requests'=>$descriptions,
            'users'=>DB::table('users')->orderBy('name')->get(['id','name','email','admin']),
            'reports'=>DB::table('site_reports')->join('users','users.id','=','site_reports.user_id')->orderBy('site_reports.status')->orderByDesc('site_reports.id')->limit(100)->get(['site_reports.*','users.name as reporter_name','users.email as reporter_email'])];
    }

    function changeUserRole(Request $r,int $id): array
    {
        self::requireAdmin($r);
        $makeAdmin=$r->validate(['role'=>'required|in:admin,student'])['role']==='admin';
        return DB::transaction(function()use($r,$id,$makeAdmin){
            $admins=DB::table('users')->where('admin',true)->orderBy('id')->lockForUpdate()->pluck('id');
            $target=DB::table('users')->where('id',$id)->lockForUpdate()->first(['id','admin']);
            abort_unless($target,404);
            if((bool)$target->admin===$makeAdmin)return ['ok'=>true];
            abort_if((int)$target->id===(int)$r->user()->id,403,'You cannot change your own administrator role.');
            abort_if($target->admin&&!$makeAdmin&&$admins->count()<=1,422,'At least one administrator account must remain.');
            DB::table('users')->where('id',$id)->update(['admin'=>$makeAdmin,'updated_at'=>now()]);
            return ['ok'=>true];
        });
    }

    function resolveReport(Request $r,int $id): array
    {
        self::requireAdmin($r);$updated=DB::table('site_reports')->where('id',$id)->where('status','open')->update(['status'=>'resolved','reviewed_by'=>$r->user()->id,'reviewed_at'=>now(),'updated_at'=>now()]);
        abort_unless($updated,404,'Report not found or already resolved.');
        return ['ok'=>true];
    }

    function review(Request $r,string $table,int $id): array
    {
        self::requireAdmin($r);abort_unless(in_array($table,['events','access_requests'],true),404);$v=$r->validate(['status'=>'required|in:approved,rejected']);
        $row=DB::table($table)->where('id',$id)->where('status','pending')->first();abort_unless($row,404);
        return DB::transaction(function()use($r,$table,$id,$v,$row){
            $updated=DB::table($table)->where(['id'=>$id,'status'=>'pending'])->update(['status'=>$v['status'],'reviewer_id'=>$r->user()->id,'reviewed_at'=>now()]);abort_unless($updated,404);
            if($table==='access_requests'&&$v['status']==='approved')DB::table('users')->where('id',$row->user_id)->update(['admin'=>true]);
            if($table==='events')self::notice((int)$row->user_id,'Event '.$v['status'].' #'.$id.': '.$row->title);
            return ['ok'=>true];
        });
    }

    function change(Request $r,int $id): array
    {
        self::requireAdmin($r);$v=$r->validate(['venue'=>'sometimes|required|string|max:255','date'=>'sometimes|required|date','start'=>'sometimes|required|date_format:H:i','end'=>'sometimes|required|date_format:H:i|after:start','title'=>'sometimes|required|string|max:255','description'=>'sometimes|required|string|max:10000','category'=>'sometimes|required|string|max:100','organizer'=>'sometimes|required|string|max:255','participants'=>'nullable|string|max:1000','status'=>'sometimes|in:approved,cancelled']);
        return DB::transaction(function()use($r,$id,$v){$e=DB::table('events')->where('id',$id)->lockForUpdate()->first();abort_unless($e,404);DB::table('events')->where('id',$id)->update($v);if(isset($v['status'])&&$v['status']==='cancelled'&&$e->status!=='cancelled')foreach(DB::table('users')->pluck('id') as $uid)self::notice($uid,"Cancelled activity: {$e->title}");if(isset($v['venue'])&&$e->venue!==$v['venue']){DB::table('venue_change_requests')->insert(['event_id'=>$id,'user_id'=>$r->user()->id,'from_venue'=>$e->venue,'to_venue'=>$v['venue'],'status'=>'approved','reviewer_id'=>$r->user()->id,'reviewed_at'=>now(),'created_at'=>now(),'updated_at'=>now()]);$title=$e->title;foreach(DB::table('users')->pluck('id') as $uid)self::notice($uid,"Venue changed for {$title}: {$e->venue} → {$v['venue']}");}return ['ok'=>true];});
    }

    function deleteEvent(Request $r,int $id): array
    {
        self::requireAdmin($r);$e=DB::table('events')->where('id',$id)->first();abort_unless($e,404);DB::transaction(function()use($id){$listingIds=DB::table('listings')->where('event_id',$id)->pluck('id');DB::table('orders')->whereIn('listing_id',$listingIds)->delete();DB::table('listings')->where('event_id',$id)->delete();DB::table('venue_change_requests')->where('event_id',$id)->delete();DB::table('events')->where('id',$id)->delete();});if($e->poster&&$e->poster!=='database')Storage::disk('public')->delete($e->poster);return ['ok'=>true];
    }

}
