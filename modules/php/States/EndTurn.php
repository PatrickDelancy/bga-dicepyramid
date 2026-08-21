<?php

declare(strict_types=1);

namespace Bga\Games\DicePyramid\States;

use Bga\GameFramework\States\GameState;
use Bga\GameFramework\StateType;
use Bga\Games\DicePyramid\Game;
use Bga\Games\DicePyramid\SpecialCardType;

class EndTurn extends GameState
{
    public function __construct(protected Game $game)
    {
        parent::__construct($game, id: 19, type: StateType::GAME, name: 'endTurn', updateGameProgression: true);
    }

    public function onEnteringState(int $activePlayerId): int|string
    {
        $this->game->clearCardsUsed();
        $treasureRoom = $this->game->getCardsOfTypeInLocation(SpecialCardType::TREASURE->value, 'relics');
        $this->game->incStat(1, 'turns_count');
        $this->game->incStat(1, 'turns_count', $activePlayerId);
        if (empty($treasureRoom)) {
            $this->game->giveExtraTime($activePlayerId);
            $this->game->activeNextPlayer();
            return PlayerBeforeInitialRoll::class;
        }

        $this->game->dbSetScore($activePlayerId, 30);
        return 99;
    }
}