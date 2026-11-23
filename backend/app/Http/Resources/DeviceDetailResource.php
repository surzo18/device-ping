<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;

class DeviceDetailResource extends DeviceSummaryResource
{
    public function toArray(Request $request): array
    {
        return [
            ...parent::toArray($request),
            'last_ping' => $this->latestPing?->created_at->toIso8601ZuluString(),
        ];
    }
}
