<?php
use App\Http\Controllers\Bulletin;
use Illuminate\Support\Facades\Route;
Route::view('/', 'campus')->name('login');
Route::view('/reset-password/{token}','campus')->name('password.reset');
Route::get('/site/events/{id}/poster',[Bulletin::class,'poster']);
Route::prefix('site')->group(function(){ $guard='auth'; require __DIR__.'/campus.php'; });
Route::get('/site/bulletin',fn()=>['events'=>\Illuminate\Support\Facades\DB::table('events')->where('status','approved')->orderBy('date')->orderBy('start')->get(['id','title','date','start','end','venue','organizer','description','category','poster'])->each(function($e){$e->poster_url=url('/site/events/'.$e->id.'/poster');})]);
