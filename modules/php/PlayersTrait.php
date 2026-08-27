<?php

declare(strict_types=1);

namespace Bga\Games\DicePyramid;

trait PlayersTrait
{
    public function dbGetScore(int $playerId): int
    {
        return $this->bga->playerScore->get($playerId);
    }
    public function dbSetScore(int $playerId, int $score): void
    {
        $this->bga->playerScore->set($playerId, $score);
    }
    public function dbSetAuxScore(int $playerId, int $score): void
    {
        $this->bga->playerScoreAux->set($playerId, $score);
    }
    public function dbIncScore(int $playerId, int $increment): int
    {
        $score = $this->dbGetScore($playerId);
        if ($increment !== 0) {
            $score += $increment;
            $this->dbSetScore($playerId, $score);
        }
        return $score;
    }
}
