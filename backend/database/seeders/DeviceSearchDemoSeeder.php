<?php

namespace Database\Seeders;

use App\Models\Device;
use Illuminate\Database\Seeder;

class DeviceSearchDemoSeeder extends Seeder
{
    public function run(): void
    {
        $groups = [
            'Warehouse thermometer' => range(101, 112),
            'Office air sensor' => range(201, 210),
            'Workshop vibration sensor' => range(301, 308),
        ];

        foreach ($groups as $name => $serials) {
            foreach ($serials as $serial) {
                Device::firstOrCreate(
                    ['uuid' => sprintf('7e74ea19-192b-8000-b239-%012d', $serial)],
                    ['name' => "$name $serial"],
                );
            }
        }
    }
}
