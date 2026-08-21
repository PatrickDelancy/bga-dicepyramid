<?php

declare(strict_types=1);

namespace Bga\Games\DicePyramid\States;

use Bga\GameFramework\States\GameState;
use Bga\GameFramework\States\PossibleAction;
use Bga\GameFramework\StateType;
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
            'rerolls' => $this->game->globals->get('rerolls'),
            'takeableCards' => $this->game->getTakeableCards($dice),
        ];
    }

    #[PossibleAction]
    public function actRerollDice(string $diceIds, int $activePlayerId): string
    {
        $rerolls = $this->game->globals->get('rerolls');
        if ($rerolls <= 0) {
            throw new \BgaUserException(clienttranslate('No more rerolls allowed'));
        }

        $diceIdArray = array_map('intval', explode(',', $diceIds));
        $dice = $this->game->rollDice($diceIdArray);
        $rerolls = $this->game->globals->inc('rerolls', -1);

        $this->game->notify->all('reRoll', clienttranslate('${playerName} rerolls dice, resulting in ${rolled_values}'), [
            'playerName' => $this->game->getActivePlayerName(),
            'rolled_values' => implode(', ', array_map(fn($die) => $die['value'], $dice)),
            'dice' => $dice,
            'rolledDiceIds' => $diceIdArray,
            'rerolls' => $rerolls,
            'takeableCards' => $this->game->getTakeableCards($dice),
        ]);

        return self::class;
    }

    #[PossibleAction]
    public function actTakeRoom(int $cardId, int $activePlayerId): string
    {
        $card = $this->game->getCard($cardId);
        $dice = $this->game->getDice();
        if (!$this->game->canTakeRoomCard($card, $dice)) {
            throw new \BgaUserException(sprintf(
                clienttranslate('The room %s cannot be completed with the dice %s'),
                $card['name'],
                implode(', ', array_map(fn($die) => $die['value'], $dice))
            ));
        }

        $this->game->cards->moveCard($cardId, 'relics');
        $card = $this->game->getCard($cardId);
        $pyramidCards = $this->game->getCardsInLocation('pyramid');
        $flippedCards = empty($pyramidCards)
            ? []
            : array_values(array_filter($pyramidCards, fn($pyramidCard) => $this->game->shouldCardBeVisible($pyramidCard, $pyramidCards)));
        $this->game->flipCards(array_map(fn($pyramidCard) => $pyramidCard['id'], $flippedCards), true);

        $this->game->incStat(1, 'rooms_taken', $activePlayerId);
        $this->game->notify->all('takeRoom', clienttranslate('${playerName} acquires the relic ${relic_name}'), [
            'playerName' => $this->game->getActivePlayerName(),
            'relic_name' => CARD_DATA[$card['type']]['relic']['name'],
            'card' => $card,
            'flippedCards' => $flippedCards,
            'i18n' => ['relic_name'],
        ]);

        $maxRelics = $this->game->globals->get('max_relics');
        $relics = $this->game->getCardsInLocation('relics');
        return $card['type'] != SpecialCardType::TREASURE->value && count($relics) > $maxRelics
            ? PlayerDiscardRelic::class
            : EndTurn::class;
    }

    #[PossibleAction]
    public function actPlayRelic(int $cardId): string
    {
        $card = $this->game->getCard($cardId);
        if ($card['location'] != 'relics') {
            throw new \BgaUserException(clienttranslate('You can only play relics you have acquired'));
        }
        if ($card['used']) {
            throw new \BgaUserException(clienttranslate('This relic has already been used this turn'));
        }
        if ($card['type'] == SpecialCardType::TREASURE->value) {
            throw new \BgaUserException(clienttranslate('Ankh cannot be played as a relic'));
        }

        $this->game->setActiveRelicId($card['id']);
        $this->game->notify->all('playingRelic', clienttranslate('${playerName} is playing ${relic_name}'), [
            'playerName' => $this->game->getActivePlayerName(),
            'relic_name' => CARD_DATA[$card['type']]['relic']['name'],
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
            throw new \BgaUserException(clienttranslate('You cannot discard a relic you have not acquired yet'));
        }

        $this->game->cards->moveCard($card['id'], 'discard');
        $this->game->incStat(1, 'relics_discarded', $activePlayerId);
        $this->game->notify->all('discardRelic', clienttranslate('${playerName} discards ${relic_name} to begin a new turn'), [
            'playerName' => $this->game->getActivePlayerName(),
            'relic_name' => CARD_DATA[$card['type']]['relic']['name'],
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