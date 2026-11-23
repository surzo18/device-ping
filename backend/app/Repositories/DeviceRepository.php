<?php

namespace App\Repositories;

use App\Models\Device;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;

class DeviceRepository
{
    private const SEARCH_PAGE_SIZE = 10;

    public function createIfUuidAvailable(string $uuid, string $name): ?Device
    {
        $device = Device::query()->createOrFirst(['uuid' => $uuid], ['name' => $name]);

        return $device->wasRecentlyCreated ? $device : null;
    }

    /** @return Collection<int, Device> */
    public function allWithLatestPing(): Collection
    {
        return Device::query()->with('latestPing')->orderBy('id')->get();
    }

    public function findWithLatestPing(string $uuid): Device
    {
        return $this->byUuid($uuid)->with('latestPing')->firstOrFail();
    }

    public function recordPing(string $uuid, int $batteryPercent): void
    {
        $device = $this->byUuid($uuid)->firstOrFail(['id']);
        $device->pings()->create(['battery_percent' => $batteryPercent]);
    }

    public function search(?string $term, ?string $cursor): DeviceSearchPage
    {
        $query = Device::query()->select(['id', 'uuid', 'name'])->orderByDesc('id');
        if ($term !== null) {
            $this->filterByTerm($query, $term);
        }
        if ($cursor !== null) {
            $query->where('id', '<', $cursor);
        }

        $matches = $query->limit(self::SEARCH_PAGE_SIZE + 1)->get();
        $devices = $matches->take(self::SEARCH_PAGE_SIZE);
        $nextCursor = $matches->count() > self::SEARCH_PAGE_SIZE ? (string) $devices->last()->id : null;

        return new DeviceSearchPage($devices, $nextCursor);
    }

    /** @return Builder<Device> */
    private function byUuid(string $uuid): Builder
    {
        return Device::query()->where('uuid', strtolower($uuid));
    }

    /** @param Builder<Device> $query */
    private function filterByTerm(Builder $query, string $term): void
    {
        if ($query->getConnection()->getDriverName() === 'sqlite' && ! mb_check_encoding($term, 'ASCII')) {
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
}
