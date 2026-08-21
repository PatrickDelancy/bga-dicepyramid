<?php

declare(strict_types=1);

namespace Bga\Games\DicePyramid\States;

use Bga\GameFramework\States\GameState;
use Bga\GameFramework\States\PossibleAction;
use Bga\GameFramework\StateType;
use Bga\Games\DicePyramid\Game;

class PlayerBeforeInitialRoll extends GameState
{
    public function __construct(protected Game $game)
    {
        parent::__construct(
            $game,
            id: 10,
            type: StateType::ACTIVE_PLAYER,
            name: 'playerBeforeInitialRoll',
            description: clienttranslate('${actplayer} is starting a new turn and must roll the dice'),
            descriptionMyTurn: clienttranslate('${you} are starting a new turn and must roll the dice'),
        );
    }

    public function getArgs(): array
    {
        return [];
    }

    #[PossibleAction]
    public function actPlayInitialRoll(): string
    {
        return InitialDiceRoll::class;
    }

    public function zombie(int $playerId): string
    {
        return InitialDiceRoll::class;
    }
}