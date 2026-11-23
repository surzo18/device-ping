<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreDeviceRequest;
use App\Http\Resources\CreatedDeviceResource;
use App\Http\Resources\DeviceDetailResource;
use App\Http\Resources\DeviceSummaryResource;
use App\Models\Device;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Validation\ValidationException;

class DeviceController
{
    public function index(): AnonymousResourceCollection
    {
        $devices = Device::query()->with('latestPing')->orderBy('id')->get();

        return DeviceSummaryResource::collection($devices);
    }

    public function store(StoreDeviceRequest $request): CreatedDeviceResource
    {
        try {
            $device = Device::create($request->validated());
        } catch (UniqueConstraintViolationException) {
            // Another registration can claim the UUID after request validation.
            throw ValidationException::withMessages(['uuid' => __('validation.unique', ['attribute' => 'uuid'])]);
        }

        return new CreatedDeviceResource($device);
    }

    public function show(string $uuid): DeviceDetailResource
    {
        $device = Device::findByUuidOrFail($uuid)->load('latestPing');

        return new DeviceDetailResource($device);
    }
}
