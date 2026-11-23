<?php

namespace Tests\Feature;

use App\Services\RegisterDevice;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Foundation\Testing\TestCase;
use Illuminate\Validation\ValidationException;

class RegisterDeviceTest extends TestCase
{
    use RefreshDatabase;

    public function test_registration_treats_uuid_case_consistently_outside_http(): void
    {
        $uuid = '550e8400-e29b-41d4-a716-446655440000';
        $registerDevice = $this->app->make(RegisterDevice::class);

        $device = $registerDevice->handle(strtoupper($uuid), 'Sensor 01');

        $this->assertSame($uuid, $device->uuid);
        $this->assertDatabaseHas('devices', ['uuid' => $uuid, 'name' => 'Sensor 01']);
        $this->expectException(ValidationException::class);
        $registerDevice->handle($uuid, 'Duplicate');
    }
}
