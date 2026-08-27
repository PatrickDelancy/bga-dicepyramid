<?php

declare(strict_types=1);

namespace Bga\Games\DicePyramid\States;

use Bga\GameFramework\States\GameState;
use Bga\GameFramework\StateType;
use Bga\Games\DicePyramid\Game;

class InitialDiceRoll extends GameState
{
    public function __construct(protected Game $game)
    {
        parent::__construct($game, id: 11, type: StateType::GAME, name: 'initialDiceRoll');
    }

    public function onEnteringState(): string
    {
        $dice = $this->game->rollDice();
        $this->game->setDice($dice);
        $this->game->bga->globals->set('rerolls', 2);

        $this->game->notify->all('initialRoll', clienttranslate('Initial roll is ${rolled_values}'), [
            'rolled_values' => implode(', ', array_map(fn($die) => $die['value'], $dice)),
            'dice' => $dice,
        ]);

        return PlayerTurn::class;
    }
}