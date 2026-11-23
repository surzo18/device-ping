<?php

namespace App\Http\Controllers;

use App\Http\Requests\StorePingRequest;
use App\Repositories\DeviceRepository;
use Illuminate\Http\JsonResponse;

class StorePingController
{
    public function __invoke(StorePingRequest $request, DeviceRepository $devices): JsonResponse
    {
        $devices->recordPing($request->validated('uuid'), $request->validated('battery_percent'));

        return response()->json(['status' => 'ok']);
    }
}
