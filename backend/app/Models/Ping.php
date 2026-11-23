<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Ping extends Model
{
    public const UPDATED_AT = null;

    protected $fillable = ['battery_percent'];

    protected function casts(): array
    {
        return ['battery_percent' => 'integer'];
    }

    public function device(): BelongsTo
    {
        return $this->belongsTo(Device::class);
    }
}
