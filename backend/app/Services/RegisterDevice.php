<?php

namespace App\Services;

use App\Models\Device;
use App\Repositories\DeviceRepository;
use Illuminate\Validation\ValidationException;

class RegisterDevice
{
    public function __construct(private readonly DeviceRepository $devices) {}

    public function handle(string $uuid, string $name): Device
    {
        $device = $this->devices->createIfUuidAvailable(strtolower($uuid), $name);

        if ($device === null) {
            throw ValidationException::withMessages([
                'uuid' => __('validation.unique', ['attribute' => 'uuid']),
            ]);
        }

        return $device;
    }
}
