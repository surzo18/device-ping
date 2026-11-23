<?php

namespace App\Repositories;

use App\Models\Device;

class DeviceRepository
{
    public function createIfUuidAvailable(string $uuid, string $name): ?Device
    {
        $device = Device::query()->createOrFirst(['uuid' => $uuid], ['name' => $name]);

        return $device->wasRecentlyCreated ? $device : null;
    }
}
