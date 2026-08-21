<?php

declare(strict_types=1);

namespace Bga\Games\DicePyramid\States;

use Bga\GameFramework\States\GameState;
use Bga\GameFramework\States\PossibleAction;
use Bga\GameFramework\StateType;
use Bga\Games\DicePyramid\Game;

class PlayerDiscardRelic extends GameState
{
    public function __construct(protected Game $game)
    {
        parent::__construct(
            $game,
            id: 15,
            type: StateType::ACTIVE_PLAYER,
            name: 'playerDiscardRelic',
            description: clienttranslate('${actplayer} must discard down to ${maxRelics} relics'),
            descriptionMyTurn: clienttranslate('${you} must discard down to ${maxRelics} relics'),
        );
    }

    public function getArgs(): array
    {
        return ['maxRelics' => $this->game->globals->get('max_relics')];
    }

    #[PossibleAction]
    public function actDiscardRelic(int $cardId, int $activePlayerId): string
    {
        $card = $this->game->getCard($cardId);
        if ($card['location'] != 'relics') {
            throw new \BgaUserException(clienttranslate('You cannot discard a relic you have not acquired yet'));
        }

        $this->game->cards->moveCard($card['id'], 'discard');
        $this->game->incStat(1, 'relics_lost', $activePlayerId);
        $this->game->notify->all('discardRelic', clienttranslate('${playerName} discards ${relic_name} down to limit'), [
            'playerName' => $this->game->getActivePlayerName(),
            'relic_name' => CARD_DATA[$card['type']]['relic']['name'],
            'relicCard' => $card,
            'i18n' => ['relic_name'],
        ]);

        return EndTurn::class;
    }

    public function zombie(int $playerId): string
    {
        return EndTurn::class;
    }
}