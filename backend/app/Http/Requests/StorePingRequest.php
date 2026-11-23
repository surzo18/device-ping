<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StorePingRequest extends FormRequest
{
    public function validationData(): array
    {
        return [
            'uuid' => $this->route('uuid') ?? $this->input('uuid'),
            'battery_percent' => $this->input('battery_percent'),
        ];
    }

    public function rules(): array
    {
        return [
            'uuid' => ['bail', 'required', 'string', 'uuid'],
            'battery_percent' => ['bail', 'required', 'integer:strict', 'between:0,100'],
        ];
    }
}
