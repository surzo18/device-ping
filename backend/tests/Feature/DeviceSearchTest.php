<?php

namespace Tests\Feature;

use App\Models\Device;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Foundation\Testing\TestCase;
use Illuminate\Support\Str;
use PHPUnit\Framework\Attributes\DataProvider;

class DeviceSearchTest extends TestCase
{
    use RefreshDatabase;

    public function test_pages_are_bounded_and_stable_when_a_new_device_is_registered(): void
    {
        $this->getJson('/api/devices/search')->assertOk()->assertExactJson([
            'devices' => [], 'next_cursor' => null,
        ]);

        $matches = [];
        for ($index = 1; $index <= 20; $index++) {
            $matches[] = $this->register("Warehouse {$index}");
            $this->register("Office {$index}");
        }
        $newestFirst = array_reverse($matches);
        $firstPage = array_slice($newestFirst, 0, 10);
        $secondPage = array_slice($newestFirst, 10);
        $cursor = (string) $firstPage[9]->id;

        $this->getJson('/api/devices/search?q=WAREHOUSE')->assertOk()->assertExactJson([
            'devices' => array_map(fn (Device $device) => $device->only('uuid', 'name'), $firstPage),
            'next_cursor' => $cursor,
        ]);

        $this->register('Warehouse added during paging');
        $this->getJson('/api/devices/search?q=WAREHOUSE&cursor='.$cursor)->assertOk()->assertExactJson([
            'devices' => array_map(fn (Device $device) => $device->only('uuid', 'name'), $secondPage),
            'next_cursor' => null,
        ]);
    }

    public function test_searches_names_and_partial_uuids_and_escapes_wildcards(): void
    {
        $target = $this->register('SLUŽBA ČERPADLO %_! [*?]', '3f6e25b5-092e-4bcf-8a7c-f2780b7d407f');
        $this->register('Other unit', '6c393d2d-f97f-470a-b1de-1affdd79f005');

        foreach (['  8A7C-F278  ', 'čerpadlo', 'Žba čer', '%', '_', '!', 'čerpadlo %_! [*?]'] as $term) {
            $this->getJson('/api/devices/search?'.http_build_query(['q' => $term]))
                ->assertOk()->assertExactJson([
                    'devices' => [$target->only('uuid', 'name')], 'next_cursor' => null,
                ]);
        }

        $this->getJson('/api/devices/search?q=unregistered')
            ->assertOk()->assertExactJson(['devices' => [], 'next_cursor' => null]);
        $this->getJson('/api/devices/search')
            ->assertOk()->assertJsonPath('devices.0.name', 'Other unit')->assertJsonPath('next_cursor', null);
        $this->getJson('/api/devices')
            ->assertOk()->assertJsonCount(2)->assertJsonPath('0.uuid', $target->uuid)
            ->assertJsonStructure([['uuid', 'name', 'last_battery_percent']]);
    }

    #[DataProvider('invalidParameters')]
    public function test_rejects_invalid_search_parameters(string $field, mixed $value): void
    {
        $this->getJson('/api/devices/search?'.http_build_query([$field => $value]))
            ->assertUnprocessable()->assertJsonValidationErrors($field);
    }

    public static function invalidParameters(): array
    {
        return [
            'non-numeric cursor' => ['cursor', 'next'],
            'zero cursor' => ['cursor', '0'],
            'missing cursor value' => ['cursor', ''],
            'cursor outside bigint' => ['cursor', '9999999999999999999999999'],
            'non-text query' => ['q', ['sensor']],
            'long query' => ['q', str_repeat('x', 256)],
        ];
    }

    private function register(string $name, ?string $uuid = null): Device
    {
        return Device::create(['uuid' => $uuid ?? (string) Str::uuid(), 'name' => $name]);
    }
}
