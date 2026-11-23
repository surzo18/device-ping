<?php

namespace App\Http\Controllers;

use App\Http\Requests\StorePingRequest;
use App\Models\Device;
use Illuminate\Http\JsonResponse;

class StorePingController
{
    public function __invoke(StorePingRequest $request): JsonResponse
    {
        $device = Device::findByUuidOrFail($request->validated('uuid'));
        $device->pings()->create(['battery_percent' => $request->validated('battery_percent')]);

        return response()->json(['status' => 'ok']);
    }
}
