<?php

declare(strict_types=1);

namespace Bga\Games\DicePyramid\States;

use Bga\GameFramework\States\GameState;
use Bga\GameFramework\States\PossibleAction;
use Bga\GameFramework\StateType;
use Bga\GameFramework\UserException;
use Bga\Games\DicePyramid\CardData;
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
        return ['maxRelics' => $this->game->bga->globals->get('max_relics')];
    }

    #[PossibleAction]
    public function actDiscardRelic(int $cardId, int $activePlayerId): string
    {
        $card = $this->game->getCard($cardId);
        if ($card['location'] != 'relics') {
            throw new UserException(clienttranslate('You cannot discard a relic you have not acquired yet'));
        }

        $this->game->cards->moveCard($card['id'], 'discard');
        $this->game->bga->playerStats->inc('relics_lost', 1, $activePlayerId);
        $this->game->notify->all('discardRelic', clienttranslate('${player_name} discards ${relic_name} down to limit'), [
            'player_id' => $activePlayerId,
            'player_name' => $this->game->getPlayerNameById($activePlayerId),
            'relic_name' => CardData::data()[$card['type']]['relic']['name'],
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