<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreDeviceRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        $uuid = $this->input('uuid');

        if (is_string($uuid)) {
            $this->merge(['uuid' => strtolower($uuid)]);
        }
    }

    public function rules(): array
    {
        return [
            'uuid' => ['bail', 'required', 'string', 'uuid', Rule::unique('devices', 'uuid')],
            'name' => ['required', 'string', 'max:255'],
        ];
    }
}
