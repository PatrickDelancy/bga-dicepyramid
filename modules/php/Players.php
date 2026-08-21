<?php

namespace Bga\Games\DicePyramid;

trait PlayersTrait
{
    function dbGetScore($player_id)
    {
        return $this->bga->playerScore->get($player_id);
    }
    function dbSetScore($player_id, $count)
    {
        $this->bga->playerScore->set($player_id, $count);
    }
    function dbSetAuxScore($player_id, $score)
    {
        $this->bga->playerScoreAux->set($player_id, $score);
    }
    function dbIncScore($player_id, $inc)
    {
        $count = $this->dbGetScore($player_id);
        if ($inc != 0) {
            $count += $inc;
            $this->dbSetScore($player_id, $count);
        }
        return $count;
    }
}
