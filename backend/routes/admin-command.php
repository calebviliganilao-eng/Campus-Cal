<?php
use App\Models\User;
use Illuminate\Support\Facades\{Artisan,Validator};
Artisan::command('campus:admin',function(){
    $v=['name'=>$this->ask('Full name'),'email'=>$this->ask('Email'),'password'=>$this->secret('Password (minimum 12 characters)')];
    Validator::make($v,['name'=>'required|max:100','email'=>'required|email|unique:users','password'=>'required|string|min:12|max:128'])->validate();
    $u=new User($v);$u->admin=true;$u->save();$this->info('Administrator created.');
});

