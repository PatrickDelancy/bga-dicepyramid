<?php

declare(strict_types=1);

namespace Bga\Games\DicePyramid;

trait DiceTrait
{
    public function getDice()
    {
        return $this->bga->globals->get('dice', []);
    }
    public function setDice($dice)
    {
        return $this->bga->globals->set('dice', $dice);
    }

    public function rollDice($idsToRoll = [0, 1, 2, 3, 4])
    {
        $dice = $this->rollDiceWithoutStorage(
            $this->bga->globals->get('dice'),
            $idsToRoll
        );

        $this->bga->globals->set('dice', $dice);
        return $dice;
    }

    public function rollDiceWithoutStorage($dice = [], $idsToRoll = [0, 1, 2, 3, 4])
    {
        for ($i = 0; $i < 5; $i++) {
            if (in_array($i, $idsToRoll)) {
                $dice[$i] = ['id' => $i, 'value' => bga_rand(1, 6)];
            }
        }
        return $dice;
    }
}
