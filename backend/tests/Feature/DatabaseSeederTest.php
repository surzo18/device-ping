<?php

namespace Tests\Feature;

use App\Models\Device;
use Database\Seeders\DeviceSearchDemoSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Foundation\Testing\TestCase;

class DatabaseSeederTest extends TestCase
{
    use RefreshDatabase;

    public function test_seeding_registers_the_demo_device_and_preserves_it_on_subsequent_runs(): void
    {
        $uuid = '550e8400-e29b-41d4-a716-446655440000';
        $this->seed();

        $this->getJson('/api/devices')->assertOk()->assertExactJson([
            ['uuid' => $uuid, 'name' => 'Sensor 01', 'last_battery_percent' => null],
        ]);

        $device = Device::query()->sole();
        $device->update(['name' => 'Renamed sensor']);
        $ping = $device->pings()->create(['battery_percent' => 0]);

        $this->seed();

        $this->assertDatabaseCount('devices', 1);
        $this->assertDatabaseHas('devices', ['id' => $device->id, 'uuid' => $uuid, 'name' => 'Renamed sensor']);
        $this->assertDatabaseCount('pings', 1);
        $this->assertDatabaseHas('pings', ['id' => $ping->id, 'device_id' => $device->id, 'battery_percent' => 0]);
    }

    public function test_optional_search_examples_can_be_reseeded_after_use(): void
    {
        $this->seed();
        $this->seed(DeviceSearchDemoSeeder::class);
        $this->assertDatabaseCount('devices', 31);
        $this->assertDatabaseCount('pings', 0);

        $device = Device::where('name', 'Warehouse thermometer 101')->firstOrFail();
        $device->update(['name' => 'Receiving dock']);
        $this->postJson('/api/ping', ['uuid' => $device->uuid, 'battery_percent' => 75])->assertOk();
        $this->seed(DeviceSearchDemoSeeder::class);

        $this->assertDatabaseCount('devices', 31);
        $this->assertDatabaseCount('pings', 1);
        $this->assertDatabaseHas('devices', ['uuid' => $device->uuid, 'name' => 'Receiving dock']);
        $this->assertDatabaseHas('pings', ['device_id' => $device->id, 'battery_percent' => 75]);
    }
}
