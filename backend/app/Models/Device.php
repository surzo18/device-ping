<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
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

    public function scopeMatchingTerm(Builder $query, string $term): void
    {
        if ($this->getConnection()->getDriverName() === 'sqlite' && ! mb_check_encoding($term, 'ASCII')) {
            // SQLite's built-in LOWER folds ASCII only. GLOB can match Unicode case pairs natively.
            $literal = strtr($term, ['[' => '[[]', '*' => '[*]', '?' => '[?]']);
            $glob = '*'.preg_replace_callback('/\p{L}/u', static function (array $match): string {
                return '['.mb_convert_case($match[0], MB_CASE_LOWER_SIMPLE, 'UTF-8')
                    .mb_convert_case($match[0], MB_CASE_UPPER_SIMPLE, 'UTF-8').']';
            }, $literal).'*';
            $query->whereRaw('(name GLOB ? OR uuid GLOB ?)', [$glob, $glob]);

            return;
        }

        $pattern = '%'.strtr($term, ['!' => '!!', '%' => '!%', '_' => '!_']).'%';
        $query->whereRaw(
            "(LOWER(name) LIKE LOWER(?) ESCAPE '!' OR LOWER(uuid) LIKE LOWER(?) ESCAPE '!')",
            [$pattern, $pattern],
        );
    }

    public static function findByUuidOrFail(string $uuid): self
    {
        return static::query()->where('uuid', strtolower($uuid))->firstOrFail();
    }
}
