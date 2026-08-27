<?php

declare(strict_types=1);

namespace Bga\Games\DicePyramid\States;

use Bga\GameFramework\States\GameState;
use Bga\GameFramework\States\PossibleAction;
use Bga\GameFramework\Actions\Types\IntArrayParam;
use Bga\GameFramework\StateType;
use Bga\GameFramework\UserException;
use Bga\Games\DicePyramid\CardData;
use Bga\Games\DicePyramid\Game;
use Bga\Games\DicePyramid\SpecialCardType;

class PlayerTurn extends GameState
{
    public function __construct(protected Game $game)
    {
        parent::__construct(
            $game,
            id: 12,
            type: StateType::ACTIVE_PLAYER,
            name: 'playerTurn',
            description: clienttranslate('${actplayer} can reroll dice, take a room, use a relic or discard a relic'),
            descriptionMyTurn: clienttranslate('${you} can reroll dice, take a room, use a relic or discard a relic'),
        );
    }

    public function getArgs(int $activePlayerId): array
    {
        $dice = $this->game->getDice();
        return [
            'player_id' => $activePlayerId,
            'dice' => $dice,
            'rerolls' => $this->game->bga->globals->get('rerolls'),
            'takeableCards' => $this->game->getTakeableCards($dice),
        ];
    }

    #[PossibleAction]
    public function actRerollDice(#[IntArrayParam(min: 1, max: 5)] array $diceIds, int $activePlayerId): string
    {
        $rerolls = $this->game->bga->globals->get('rerolls');
        if ($rerolls <= 0) {
            throw new UserException(clienttranslate('No more rerolls allowed'));
        }

        if (count(array_unique($diceIds)) !== count($diceIds) || array_filter($diceIds, fn(int $dieId) => $dieId < 0 || $dieId > 4)) {
            throw new UserException(clienttranslate('Select one to five distinct dice'));
        }

        $dice = $this->game->rollDice($diceIds);
        $rerolls = $this->game->bga->globals->inc('rerolls', -1);

        $this->game->notify->all('reRoll', clienttranslate('${player_name} rerolls dice, resulting in ${rolled_values}'), [
            'player_id' => $activePlayerId,
            'player_name' => $this->game->getPlayerNameById($activePlayerId),
            'rolled_values' => implode(', ', array_map(fn($die) => $die['value'], $dice)),
            'dice' => $dice,
            'rolledDiceIds' => $diceIds,
            'rerolls' => $rerolls,
            'takeableCards' => $this->game->getTakeableCards($dice),
        ]);

        return PlayerTurn::class;
    }

    #[PossibleAction]
    public function actTakeRoom(int $cardId, int $activePlayerId): string
    {
        $card = $this->game->getCard($cardId);
        $dice = $this->game->getDice();
        if (!$this->game->canTakeRoomCard($card, $dice)) {
            throw new UserException(clienttranslate('The selected room cannot be completed with the current dice'));
        }

        $this->game->cards->moveCard($cardId, 'relics');
        $card = $this->game->getCard($cardId);
        $pyramidCards = $this->game->getCardsInLocation('pyramid');
        $flippedCards = empty($pyramidCards)
            ? []
            : array_values(array_filter($pyramidCards, fn($pyramidCard) => $this->game->shouldCardBeVisible($pyramidCard, $pyramidCards)));
        $this->game->flipCards(array_map(fn($pyramidCard) => $pyramidCard['id'], $flippedCards), true);

        $this->game->bga->playerStats->inc('rooms_taken', 1, $activePlayerId);
        $this->game->notify->all('takeRoom', clienttranslate('${player_name} acquires the relic ${relic_name}'), [
            'player_id' => $activePlayerId,
            'player_name' => $this->game->getPlayerNameById($activePlayerId),
            'relic_name' => CardData::data()[$card['type']]['relic']['name'],
            'card' => $card,
            'flippedCards' => $flippedCards,
            'i18n' => ['relic_name'],
        ]);

        $maxRelics = $this->game->bga->globals->get('max_relics');
        $relics = $this->game->getCardsInLocation('relics');
        return $card['type'] != SpecialCardType::TREASURE->value && count($relics) > $maxRelics
            ? PlayerDiscardRelic::class
            : EndTurn::class;
    }

    #[PossibleAction]
    public function actPlayRelic(int $cardId, int $activePlayerId): string
    {
        $card = $this->game->getCard($cardId);
        if ($card['location'] != 'relics') {
            throw new UserException(clienttranslate('You can only play relics you have acquired'));
        }
        if ($card['used']) {
            throw new UserException(clienttranslate('This relic has already been used this turn'));
        }
        if ($card['type'] == SpecialCardType::TREASURE->value) {
            throw new UserException(clienttranslate('Ankh cannot be played as a relic'));
        }

        $this->game->setActiveRelicId($card['id']);
        $this->game->notify->all('playingRelic', clienttranslate('${player_name} is playing ${relic_name}'), [
            'player_id' => $activePlayerId,
            'player_name' => $this->game->getPlayerNameById($activePlayerId),
            'relic_name' => CardData::data()[$card['type']]['relic']['name'],
            'relicCard' => $card,
            'i18n' => ['relic_name'],
        ]);

        return PlayerPlayingRelic::class;
    }

    #[PossibleAction]
    public function actTurnDiscardRelic(int $cardId, int $activePlayerId): string
    {
        $card = $this->game->getCard($cardId);
        if ($card['location'] != 'relics') {
            throw new UserException(clienttranslate('You cannot discard a relic you have not acquired yet'));
        }

        $this->game->cards->moveCard($card['id'], 'discard');
        $this->game->bga->playerStats->inc('relics_discarded', 1, $activePlayerId);
        $this->game->notify->all('discardRelic', clienttranslate('${player_name} discards ${relic_name} to begin a new turn'), [
            'player_id' => $activePlayerId,
            'player_name' => $this->game->getPlayerNameById($activePlayerId),
            'relic_name' => CardData::data()[$card['type']]['relic']['name'],
            'relicCard' => $card,
            'i18n' => ['relic_name'],
        ]);

        return EndTurn::class;
    }

    #[PossibleAction]
    public function actGiveUp(): int
    {
        return 99;
    }

    public function zombie(int $playerId): string
    {
        return EndTurn::class;
    }
}