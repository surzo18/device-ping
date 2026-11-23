<?php

namespace App\Repositories;

use App\Models\Device;
use Illuminate\Database\Eloquent\Collection;

final readonly class DeviceSearchPage
{
    /** @param Collection<int, Device> $devices */
    public function __construct(
        public Collection $devices,
        public ?string $nextCursor,
    ) {}
}
