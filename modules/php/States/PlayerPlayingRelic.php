<?php

declare(strict_types=1);

namespace Bga\Games\DicePyramid\States;

use Bga\GameFramework\States\GameState;
use Bga\GameFramework\States\PossibleAction;
use Bga\GameFramework\StateType;
use Bga\Games\DicePyramid\Game;
use Bga\Games\DicePyramid\RelicAction;

class PlayerPlayingRelic extends GameState
{
    public function __construct(protected Game $game)
    {
        parent::__construct(
            $game,
            id: 14,
            type: StateType::ACTIVE_PLAYER,
            name: 'playerPlayingRelic',
            description: clienttranslate('${actplayer} must select dice to use the ${relic_name} relic'),
            descriptionMyTurn: clienttranslate('${you} must select dice to use the ${relic_name} relic'),
        );
    }

    public function getArgs(): array
    {
        $card = $this->game->getCard($this->game->getActiveRelicId());
        return [
            'relic_name' => CARD_DATA[$card['type']]['relic']['name'],
            'i18n' => ['relic_name'],
            'card' => $card,
            'actionName' => CARD_DATA[$card['type']]['relic']['action'],
            'diceCount' => CARD_DATA[$card['type']]['relic']['diceCount'] ?? null,
            'diceValues' => CARD_DATA[$card['type']]['relic']['diceValues'] ?? null,
        ];
    }

    #[PossibleAction]
    public function actPlayRelicOnDice(string $diceIds, string $actionName, int $activePlayerId): string
    {
        $card = $this->game->getCard($this->game->getActiveRelicId());
        if ($card['location'] != 'relics') {
            throw new \BgaUserException(clienttranslate('You can only play relics you have acquired'));
        }
        if ($card['used']) {
            throw new \BgaUserException(clienttranslate('This relic has already been used this turn'));
        }

        $dice = $this->game->getDice();
        $diceIdArray = array_map('intval', explode(',', $diceIds));
        switch ($actionName) {
            case RelicAction::FLIP->value:
                foreach ($diceIdArray as $diceId) {
                    $dice[$diceId]['value'] = 7 - $dice[$diceId]['value'];
                }
                break;
            case RelicAction::REROLL->value:
                $dice = $this->game->rollDiceWithoutStorage($dice, $diceIdArray);
                break;
            case RelicAction::TURN_UP->value:
                foreach ($diceIdArray as $diceId) {
                    $dice[$diceId]['value'] = $dice[$diceId]['value'] == 6 ? 1 : $dice[$diceId]['value'] + 1;
                }
                break;
            case RelicAction::TURN_DOWN->value:
                foreach ($diceIdArray as $diceId) {
                    $dice[$diceId]['value'] = $dice[$diceId]['value'] == 1 ? 6 : $dice[$diceId]['value'] - 1;
                }
                break;
        }

        $this->game->setDice($dice);
        $powerRelics = $this->game->getGameStateValue('rule_powerrelics') == 1;
        if ($powerRelics) {
            $this->game->setCardUsed($card['id'], true);
            $card = $this->game->getCard($card['id']);
        } else {
            $this->game->cards->moveCard($card['id'], 'discard');
        }
        $this->game->clearActiveRelicId();
        $this->game->incStat(1, 'relics_used', $activePlayerId);
        $rerolls = $this->game->globals->get('rerolls');
        if ($rerolls > 0) {
            $this->game->incStat(1, 'relics_used_unforced', $activePlayerId);
        }

        $this->game->notify->all($powerRelics ? 'playPowerRelic' : 'playRelic', clienttranslate('After playing relic, dice faces are ${rolled_values}'), [
            'rolled_values' => implode(', ', array_map(fn($die) => $die['value'], $dice)),
            'dice' => $dice,
            'affectedDiceIds' => $diceIdArray,
            'diceAction' => $actionName,
            'rerolls' => $rerolls,
            'takeableCards' => $this->game->getTakeableCards($dice),
            'relicCard' => $card,
        ]);

        return PlayerTurn::class;
    }

    #[PossibleAction]
    public function actCancelPlayingRelic(): string
    {
        $card = $this->game->getCard($this->game->getActiveRelicId());
        $this->game->clearActiveRelicId();
        $this->game->notify->all('cancelPlayingRelic', clienttranslate('${playerName} chooses not to play ${relic_name}'), [
            'playerName' => $this->game->getActivePlayerName(),
            'relic_name' => CARD_DATA[$card['type']]['relic']['name'],
            'relicCard' => $card,
            'i18n' => ['relic_name'],
        ]);

        return PlayerTurn::class;
    }

    public function zombie(int $playerId): string
    {
        $this->game->clearActiveRelicId();
        return PlayerTurn::class;
    }
}