<?php

namespace App\Http\Controllers;

use App\Http\Requests\SearchDevicesRequest;
use App\Http\Requests\StoreDeviceRequest;
use App\Http\Resources\CreatedDeviceResource;
use App\Http\Resources\DeviceDetailResource;
use App\Http\Resources\DeviceSummaryResource;
use App\Models\Device;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Validation\ValidationException;

class DeviceController
{
    private const SEARCH_PAGE_SIZE = 10;

    public function index(): AnonymousResourceCollection
    {
        $devices = Device::query()->with('latestPing')->orderBy('id')->get();

        return DeviceSummaryResource::collection($devices);
    }

    public function search(SearchDevicesRequest $request): JsonResponse
    {
        $query = Device::query()->select(['id', 'uuid', 'name'])->orderByDesc('id');

        $term = $request->validated('q');
        if ($term !== null) {
            $query->matchingTerm($term);
        }

        $cursor = $request->validated('cursor');
        if ($cursor !== null) {
            $query->where('id', '<', $cursor);
        }

        $matches = $query->limit(self::SEARCH_PAGE_SIZE + 1)->get();
        $page = $matches->take(self::SEARCH_PAGE_SIZE);

        return response()->json([
            'devices' => $page->map->only(['uuid', 'name']),
            'next_cursor' => $matches->count() > $page->count() ? (string) $page->last()->id : null,
        ]);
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
