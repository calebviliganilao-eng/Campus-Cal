<?php
use App\Http\Controllers\Bulletin;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\{Auth,DB,Hash,Password,Route};
use Illuminate\Validation\ValidationException;
use Illuminate\Validation\Rules\Password as PasswordRule;

Route::middleware('throttle:8,1')->group(function(){
    foreach(['login','register'] as $action) Route::post($action,function(Request $r)use($action){
        $rules=['email'=>'required|email|max:254','password'=>'required|string|max:128'];
        if($action==='register') {
            if (is_string($r->input('email'))) $r->merge(['email'=>strtolower(trim($r->input('email')))]);
            $rules=['name'=>'required|string|max:100','email'=>['required','email','max:254','regex:/^[^@\s]+@g\.msuiit\.edu\.ph$/i','unique:users'],'password'=>['required','string','max:128',PasswordRule::min(10)->mixedCase()->numbers()->symbols()]];
        }
        $v=$r->validate($rules,['email.regex'=>'Use your MSU-IIT email address ending in @g.msuiit.edu.ph.']);
        if($action==='register') $u=User::create($v);
        else {
            $u=User::where('email',$v['email'])->first();
            if(!$u || !Hash::check($v['password'],$u->password))throw ValidationException::withMessages(['email'=>'Incorrect email or password.']);
        }
        if($r->is('api/*')) return ['token'=>$u->createToken('android')->plainTextToken,'admin'=>(bool)$u->admin];
        Auth::login($u);
        $r->session()->regenerate();
        return ['ok'=>true,'admin'=>(bool)$u->admin];
    });
    Route::post('forgot',function(Request $r){
        Password::sendResetLink($r->validate(['email'=>'required|email']));
        return ['message'=>'If registered, this address will receive a reset link.'];
    });
    Route::post('reset',function(Request $r){
        $v=$r->validate(['email'=>'required|email','token'=>'required|string','password'=>'required|string|min:10|max:128']);
        $result=Password::reset($v,function($u,$password){$u->password=$password;$u->setRememberToken(\Illuminate\Support\Str::random(60));$u->save();$u->tokens()->delete();DB::table('sessions')->where('user_id',$u->id)->delete();});
        abort_unless($result===Password::PASSWORD_RESET,422,'Reset link expired or invalid');
        return ['ok'=>true];
    });
});
Route::middleware($guard)->group(function(){
    Route::get('data',[Bulletin::class,'data']);
    Route::get('activity',[Bulletin::class,'activity']);
    Route::get('notices/{id}/report',[Bulletin::class,'reportDetails']);
    Route::post('reports',[Bulletin::class,'submitReport'])->middleware('throttle:5,1');
    Route::post('reports/{id}/resolve',[Bulletin::class,'resolveReport']);
    Route::post('events',[Bulletin::class,'submit']);
    Route::post('events/{id}/description-request',[Bulletin::class,'requestDescription']);
    Route::post('events/{id}/pin',[Bulletin::class,'pinEvent']);
    Route::delete('events/{id}/pin',[Bulletin::class,'unpinEvent']);
    Route::post('events/{id}/reminder-read',[Bulletin::class,'readPinnedReminder']);
    Route::get('profile/avatar',[Bulletin::class,'profileAvatar']);
    Route::get('admin',[Bulletin::class,'admin']);
    Route::post('users/{id}/role',[Bulletin::class,'changeUserRole']);
    Route::post('review/{table}/{id}',[Bulletin::class,'review']);
    Route::post('change/{id}',[Bulletin::class,'change']);
    Route::post('events/{id}/venue-request',[Bulletin::class,'requestVenue']);
    Route::post('venue-review/{id}',[Bulletin::class,'reviewVenue']);
    Route::post('description-review/{id}',[Bulletin::class,'reviewDescription']);
    Route::delete('events/{id}',[Bulletin::class,'deleteEvent']);
    Route::post('notices/{id}/read',function(Request $r,int $id){DB::table('notices')->where(['id'=>$id,'user_id'=>$r->user()->id])->update(['is_read'=>true]);return ['ok'=>true];});
    Route::post('profile',[Bulletin::class,'updateProfile']);
    Route::post('access',function(Request $r){
        DB::transaction(function()use($r){
            $u=User::whereKey($r->user()->id)->lockForUpdate()->first();
            abort_if($u->admin || DB::table('access_requests')->where(['user_id'=>$u->id,'status'=>'pending'])->exists(),409);
            DB::table('access_requests')->insert(['user_id'=>$u->id]);
        });return ['ok'=>true];
    });
    Route::post('read',function(Request $r){DB::table('notices')->where('user_id',$r->user()->id)->update(['is_read'=>true]);return ['ok'=>true];});
    Route::post('logout',function(Request $r){
        if($r->is('api/*'))$r->user()->currentAccessToken()->delete();
        else {Auth::logout();$r->session()->invalidate();$r->session()->regenerateToken();}
        return ['ok'=>true];
    });
});
