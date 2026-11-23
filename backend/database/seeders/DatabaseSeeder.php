<?php

namespace Database\Seeders;

use App\Models\Device;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        Device::firstOrCreate(
            ['uuid' => '550e8400-e29b-41d4-a716-446655440000'],
            ['name' => 'Sensor 01'],
        );
    }
}
