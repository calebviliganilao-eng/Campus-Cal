<?php
use App\Http\Controllers\Bulletin;
use Illuminate\Support\Facades\Route;

$guard='auth:sanctum';
require __DIR__.'/campus.php';
Route::get('events/{id}/poster', [Bulletin::class, 'poster'])->middleware($guard);
