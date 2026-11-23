<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class SearchDevicesRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'q' => ['bail', 'nullable', 'string', 'max:255', 'encoding:UTF-8', 'not_regex:/\x00/'],
            'cursor' => ['sometimes', 'bail', 'required', 'integer', 'min:1'],
        ];
    }
}
