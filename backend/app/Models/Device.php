<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Device extends Model
{
    protected $fillable = ['uuid', 'name'];

    public function pings(): HasMany
    {
        return $this->hasMany(Ping::class);
    }

    public function latestPing(): HasOne
    {
        return $this->hasOne(Ping::class)->ofMany([
            'created_at' => 'max',
            'id' => 'max',
        ]);
    }

    public static function findByUuidOrFail(string $uuid): self
    {
        return static::query()->where('uuid', strtolower($uuid))->firstOrFail();
    }
}
