<?php

declare(strict_types=1);

namespace Bga\Games\DicePyramid\States;

use Bga\GameFramework\States\GameState;
use Bga\GameFramework\States\PossibleAction;
use Bga\GameFramework\Actions\Types\IntArrayParam;
use Bga\GameFramework\Actions\Types\StringParam;
use Bga\GameFramework\StateType;
use Bga\GameFramework\UserException;
use Bga\Games\DicePyramid\CardData;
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
            'relic_name' => CardData::data()[$card['type']]['relic']['name'],
            'i18n' => ['relic_name'],
            'card' => $card,
            'actionName' => CardData::data()[$card['type']]['relic']['action'],
            'diceCount' => CardData::data()[$card['type']]['relic']['diceCount'] ?? null,
            'diceValues' => CardData::data()[$card['type']]['relic']['diceValues'] ?? null,
        ];
    }

    #[PossibleAction]
    public function actPlayRelicOnDice(
        #[IntArrayParam(min: 1, max: 5)] array $diceIds,
        #[StringParam(enum: ['up', 'down'])] string $direction,
        int $activePlayerId
    ): string {
        $card = $this->game->getCard($this->game->getActiveRelicId());
        if ($card['location'] != 'relics') {
            throw new UserException(clienttranslate('You can only play relics you have acquired'));
        }
        if ($card['used']) {
            throw new UserException(clienttranslate('This relic has already been used this turn'));
        }

        $dice = $this->game->getDice();
        $relic = CardData::data()[$card['type']]['relic'];
        $actionName = $relic['action'];
        $diceCount = $relic['diceCount'] ?? null;
        $diceValues = $relic['diceValues'] ?? null;
        if (count(array_unique($diceIds)) !== count($diceIds)
            || array_filter($diceIds, fn(int $dieId) => $dieId < 0 || $dieId > 4)
            || ($diceCount !== null && !in_array(count($diceIds), $diceCount, true))
            || ($diceValues !== null && array_filter($diceIds, fn(int $dieId) => !in_array($dice[$dieId]['value'], $diceValues, true)))) {
            throw new UserException(clienttranslate('Invalid dice selection for this relic'));
        }

        switch ($actionName) {
            case RelicAction::FLIP->value:
                foreach ($diceIds as $diceId) {
                    $dice[$diceId]['value'] = 7 - $dice[$diceId]['value'];
                }
                break;
            case RelicAction::REROLL->value:
                $dice = $this->game->rollDiceWithoutStorage($dice, $diceIds);
                break;
            case RelicAction::TURN_UP->value:
                foreach ($diceIds as $diceId) {
                    $dice[$diceId]['value'] = $dice[$diceId]['value'] == 6 ? 1 : $dice[$diceId]['value'] + 1;
                }
                break;
            case RelicAction::TURN_DOWN->value:
                foreach ($diceIds as $diceId) {
                    $dice[$diceId]['value'] = $dice[$diceId]['value'] == 1 ? 6 : $dice[$diceId]['value'] - 1;
                }
                break;
            case RelicAction::TURN->value:
                foreach ($diceIds as $diceId) {
                    if ($direction === 'up') {
                        $dice[$diceId]['value'] = $dice[$diceId]['value'] == 6 ? 1 : $dice[$diceId]['value'] + 1;
                    } else {
                        $dice[$diceId]['value'] = $dice[$diceId]['value'] == 1 ? 6 : $dice[$diceId]['value'] - 1;
                    }
                }
                break;
        }

        $this->game->setDice($dice);
        $powerRelics = $this->game->tableOptions->get(Game::OPTION_POWER_RELICS) === 1;
        if ($powerRelics) {
            $this->game->setCardUsed($card['id'], true);
            $card = $this->game->getCard($card['id']);
        } else {
            $this->game->cards->moveCard($card['id'], 'discard');
        }
        $this->game->clearActiveRelicId();
        $this->game->bga->playerStats->inc('relics_used', 1, $activePlayerId);
        $rerolls = $this->game->bga->globals->get('rerolls');
        if ($rerolls > 0) {
            $this->game->bga->playerStats->inc('relics_used_unforced', 1, $activePlayerId);
        }

        $this->game->notify->all($powerRelics ? 'playPowerRelic' : 'playRelic', clienttranslate('After playing relic, dice faces are ${rolled_values}'), [
            'rolled_values' => implode(', ', array_map(fn($die) => $die['value'], $dice)),
            'dice' => $dice,
            'affectedDiceIds' => $diceIds,
            'diceAction' => $actionName,
            'rerolls' => $rerolls,
            'takeableCards' => $this->game->getTakeableCards($dice),
            'relicCard' => $card,
        ]);

        return PlayerTurn::class;
    }

    #[PossibleAction]
    public function actCancelPlayingRelic(int $activePlayerId): string
    {
        $card = $this->game->getCard($this->game->getActiveRelicId());
        $this->game->clearActiveRelicId();
        $this->game->notify->all('cancelPlayingRelic', clienttranslate('${player_name} chooses not to play ${relic_name}'), [
            'player_id' => $activePlayerId,
            'player_name' => $this->game->getPlayerNameById($activePlayerId),
            'relic_name' => CardData::data()[$card['type']]['relic']['name'],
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