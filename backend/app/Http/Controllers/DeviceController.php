<?php

namespace App\Http\Controllers;

use App\Http\Requests\SearchDevicesRequest;
use App\Http\Requests\StoreDeviceRequest;
use App\Http\Resources\CreatedDeviceResource;
use App\Http\Resources\DeviceDetailResource;
use App\Http\Resources\DeviceSummaryResource;
use App\Repositories\DeviceRepository;
use App\Services\RegisterDevice;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class DeviceController
{
    public function __construct(private readonly DeviceRepository $devices) {}

    public function index(): AnonymousResourceCollection
    {
        return DeviceSummaryResource::collection($this->devices->allWithLatestPing());
    }

    public function search(SearchDevicesRequest $request): JsonResponse
    {
        $page = $this->devices->search($request->validated('q'), $request->validated('cursor'));

        return response()->json([
            'devices' => $page->devices->map->only(['uuid', 'name']),
            'next_cursor' => $page->nextCursor,
        ]);
    }

    public function store(StoreDeviceRequest $request, RegisterDevice $registerDevice): CreatedDeviceResource
    {
        $device = $registerDevice->handle($request->validated('uuid'), $request->validated('name'));

        return new CreatedDeviceResource($device);
    }

    public function show(string $uuid): DeviceDetailResource
    {
        return new DeviceDetailResource($this->devices->findWithLatestPing($uuid));
    }
}
