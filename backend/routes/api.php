<?php

use App\Http\Controllers\DeviceController;
use App\Http\Controllers\StorePingController;
use Illuminate\Support\Facades\Route;

Route::get('/devices', [DeviceController::class, 'index']);
Route::post('/devices', [DeviceController::class, 'store']);
Route::get('/devices/search', [DeviceController::class, 'search']);
Route::get('/devices/{uuid}', [DeviceController::class, 'show'])->whereUuid('uuid');

Route::post('/devices/{uuid}/ping', StorePingController::class)->whereUuid('uuid');
Route::post('/ping', StorePingController::class);
