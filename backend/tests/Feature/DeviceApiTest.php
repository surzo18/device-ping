<?php

namespace Tests\Feature;

use App\Http\Requests\StoreDeviceRequest;
use App\Models\Device;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Foundation\Testing\TestCase;
use Illuminate\Support\Carbon;
use PHPUnit\Framework\Attributes\DataProvider;

class DeviceApiTest extends TestCase
{
    use RefreshDatabase;

    private const UUID = '550e8400-e29b-41d4-a716-446655440000';
    private const OTHER_UUID = '7d2ee67c-2dda-42b0-8a2b-7e674b18cc18';

    public function test_registering_a_device_returns_its_id_and_persists_it(): void
    {
        $this->getJson('/api/devices')->assertOk()->assertExactJson([]);

        $fields = ['uuid' => self::UUID, 'name' => 'Sensor 01'];
        $response = $this->postJson('/api/devices', $fields)->assertCreated();

        $device = Device::query()->sole();
        $response->assertExactJson(['id' => $device->id, ...$fields]);
        $this->assertDatabaseHas('devices', $fields);
    }

    public function test_registration_validates_uuid_and_name_and_rejects_duplicate_uuid(): void
    {
        $this->post('/api/devices')
            ->assertUnprocessable()
            ->assertHeader('Content-Type', 'application/json')
            ->assertJsonValidationErrors(['uuid', 'name']);

        $this->postJson('/api/devices', ['uuid' => 'invalid', 'name' => '   '])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['uuid', 'name']);

        $this->postJson('/api/devices', ['uuid' => self::UUID, 'name' => str_repeat('x', 256)])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('name');

        $this->createDevice();
        $this->postJson('/api/devices', ['uuid' => strtoupper(self::UUID), 'name' => 'Duplicate'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('uuid');

        $this->assertDatabaseCount('devices', 1);
    }

    public function test_a_uuid_claimed_after_validation_returns_the_same_duplicate_error(): void
    {
        // A competing registration wins after validation and before the service writes.
        $this->app->afterResolving(StoreDeviceRequest::class, function (StoreDeviceRequest $request): void {
            $this->createDevice($request->validated('uuid'), 'First registration');
        });

        $fields = ['uuid' => self::UUID, 'name' => 'Duplicate'];
        $race = $this->postJson('/api/devices', $fields)
            ->assertUnprocessable()->assertJsonValidationErrors('uuid');
        $duplicate = $this->postJson('/api/devices', $fields)->assertUnprocessable();

        $this->assertSame($duplicate->json(), $race->json());
        $this->assertDatabaseCount('devices', 1);
        $this->assertDatabaseHas('devices', ['uuid' => self::UUID, 'name' => 'First registration']);
    }

    public function test_detail_has_null_values_before_the_first_ping(): void
    {
        $this->createDevice();

        $this->getJson('/api/devices/'.self::UUID)->assertOk()->assertExactJson([
            'uuid' => self::UUID,
            'name' => 'Sensor 01',
            'last_ping' => null,
            'last_battery_percent' => null,
        ]);
    }

    public function test_both_ping_routes_record_inclusive_bounds_for_the_same_device(): void
    {
        $device = $this->createDevice();

        $this->postJson('/api/devices/'.self::UUID.'/ping', ['battery_percent' => 0])
            ->assertOk()->assertExactJson(['status' => 'ok']);

        $this->postJson('/api/ping', ['uuid' => strtoupper(self::UUID), 'battery_percent' => 100])
            ->assertOk()->assertExactJson(['status' => 'ok']);

        $this->assertDatabaseHas('pings', ['device_id' => $device->id, 'battery_percent' => 0]);
        $this->assertDatabaseHas('pings', ['device_id' => $device->id, 'battery_percent' => 100]);
        $this->assertDatabaseCount('pings', 2);
    }

    public function test_detail_and_list_use_the_latest_ping_for_each_device(): void
    {
        $device = $this->createDevice();
        $this->createDevice(self::OTHER_UUID, 'Sensor 02');
        $newestTime = Carbon::parse('2026-05-26 10:00:00', 'UTC');
        $this->travelTo($newestTime);

        $device->pings()->create(['battery_percent' => 40]);
        $device->pings()->create(['battery_percent' => 0]);
        $this->travelTo($newestTime->copy()->subHour());
        $device->pings()->create(['battery_percent' => 90]);

        $this->getJson('/api/devices/'.strtoupper(self::UUID))->assertOk()->assertExactJson([
            'uuid' => self::UUID,
            'name' => 'Sensor 01',
            'last_ping' => '2026-05-26T10:00:00Z',
            'last_battery_percent' => 0,
        ]);

        $this->getJson('/api/devices')->assertOk()->assertExactJson([
            ['uuid' => self::UUID, 'name' => 'Sensor 01', 'last_battery_percent' => 0],
            ['uuid' => self::OTHER_UUID, 'name' => 'Sensor 02', 'last_battery_percent' => null],
        ]);
    }

    #[DataProvider('invalidBatteries')]
    public function test_both_ping_routes_reject_invalid_battery_values(array $fields): void
    {
        $this->createDevice();

        $this->postJson('/api/devices/'.self::UUID.'/ping', $fields)
            ->assertUnprocessable()->assertJsonValidationErrors('battery_percent');
        $this->postJson('/api/ping', ['uuid' => self::UUID, ...$fields])
            ->assertUnprocessable()->assertJsonValidationErrors('battery_percent');

        $this->assertDatabaseCount('pings', 0);
    }

    public static function invalidBatteries(): array
    {
        return [
            'missing' => [[]],
            'below minimum' => [['battery_percent' => -1]],
            'above maximum' => [['battery_percent' => 101]],
            'fractional' => [['battery_percent' => 4.5]],
            'string' => [['battery_percent' => '85']],
            'boolean' => [['battery_percent' => true]],
        ];
    }

    public function test_ping_from_form_requires_a_valid_uuid(): void
    {
        $this->postJson('/api/ping', ['battery_percent' => 50])
            ->assertUnprocessable()->assertJsonValidationErrors('uuid');

        $this->postJson('/api/ping', ['uuid' => 'invalid', 'battery_percent' => 50])
            ->assertUnprocessable()->assertJsonValidationErrors('uuid');
    }

    public function test_unknown_devices_return_json_404_for_detail_and_both_ping_routes(): void
    {
        $this->get('/api/devices/'.self::UUID)
            ->assertNotFound()->assertHeader('Content-Type', 'application/json');

        $this->postJson('/api/devices/'.self::UUID.'/ping', ['battery_percent' => 85])
            ->assertNotFound();
        $this->postJson('/api/ping', ['uuid' => self::UUID, 'battery_percent' => 85])
            ->assertNotFound();

        $this->assertDatabaseCount('pings', 0);
    }

    private function createDevice(string $uuid = self::UUID, string $name = 'Sensor 01'): Device
    {
        return Device::create(['uuid' => $uuid, 'name' => $name]);
    }
}
