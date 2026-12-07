<?php

use App\Models\Mission;
use Illuminate\Support\Facades\Broadcast;

Broadcast::channel('App.Models.User.{id}', function ($user, $id) {
    return (string) $user->id === (string) $id;
});

Broadcast::channel('mission.{mission}', function ($user, $mission) {
    $mission = Mission::find($mission);

    if (! $mission) {
        return false;
    }

    return $mission->client_id === $user->id
        || $mission->intervenant_id === $user->id
        || in_array($user->role, ['responsable', 'admin'], true);
});
