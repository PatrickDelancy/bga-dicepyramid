<?php

/**
 *------
 * BGA framework: Gregory Isabelli & Emmanuel Colin & BoardGameArena
 * DicePyramid implementation : © Patrick Delancy <patrick.delancy@gmail.com>
 *
 * This code has been produced on the BGA studio platform for use on http://boardgamearena.com.
 * See http://en.boardgamearena.com/#!doc/Studio for more information.
 * -----
 *
 * Game.php
 *
 * This is the main file for your game logic.
 *
 * In this PHP file, you are going to defines the rules of the game.
 */

declare(strict_types=1);

namespace Bga\Games\DicePyramid;

use Bga\Games\DicePyramid\States\PlayerBeforeInitialRoll;

class Game extends \Bga\GameFramework\Table
{
    public const OPTION_POWER_RELICS = 110;
    public const OPTION_GREAT_PYRAMID = 120;
    public const OPTION_FACE_UP = 130;

    use PlayersTrait;
    use CardsTrait;
    use DiceTrait;

    public function __construct()
    {
        parent::__construct();

        $this->cards = $this->bga->deckFactory->createDeck("card");
    }

    /**
     * Compute and return the current game progression.
     *
     * The number returned must be an integer between 0 and 100.
     *
     * This method is called each time we are in a game state with the "updateGameProgression" property set to true.
     *
     * @return int
     */
    public function getGameProgression(): int
    {
        $totalCards = $this->tableOptions->get(Game::OPTION_GREAT_PYRAMID) === 1 ? 15 : 10;
        $completedCards =  ($totalCards - $this->cards->countCardsInLocation('pyramid'));

        return (int) min(100, max(0, ($completedCards / $totalCards) * 100));
    }

    private function setupPyramid(): void
    {
        $greatPyramid = $this->tableOptions->get(Game::OPTION_GREAT_PYRAMID) === 1;
        $faceUp = $this->tableOptions->get(Game::OPTION_FACE_UP) === 1;

        $this->cards->shuffle('deck');
        $entranceCard = $this->getSpecialCard(SpecialCardType::ENTRANCE);
        $treasureRoomCard = $this->getSpecialCard(SpecialCardType::TREASURE);
        $this->cards->moveCards([$entranceCard['id'], $treasureRoomCard['id']], 'temp');

        if ($greatPyramid) {
            $this->cards->pickCardsForLocation(9, 'deck', 'pyramid');
            $this->cards->moveCard($treasureRoomCard['id'], 'pyramid');
            $this->cards->shuffle('pyramid');
        } else {
            $this->cards->pickCardsForLocation(5, 'deck', 'pyramid');
            $this->cards->shuffle('pyramid');
            $this->cards->insertCard($treasureRoomCard['id'], 'pyramid', 0);
        }

        $this->cards->pickCardsForLocation($greatPyramid ? 4 : 3, 'deck', 'firstRow');
        $this->cards->moveCard($entranceCard['id'], 'firstRow');
        $this->cards->shuffle('firstRow');

        $firstRowCards = $this->getCardsInLocation('firstRow');
        $this->flipCards(array_map(fn($card) => $card['id'], $firstRowCards), true);
        if ($faceUp) {
            $this->flipCards(array_map(fn($card) => $card['id'], $this->getCardsInLocation('pyramid')), true);
        }

        foreach ($firstRowCards as $card) {
            $this->cards->insertCardOnExtremePosition($card['id'], 'pyramid', true);
        }
    }

    /**
     * Migrate database.
     *
     * You don't have to care about this until your game has been published on BGA. Once your game is on BGA, this
     * method is called everytime the system detects a game running with your old database scheme. In this case, if you
     * change your database scheme, you just have to apply the needed changes in order to update the game database and
     * allow the game to continue to run with your new version.
     *
     * @param int $from_version
     * @return void
     */
    public function upgradeTableDb($fromVersion)
    {
        //       if ($from_version <= 1404301345)
        //       {
        //            // ! important ! Use DBPREFIX_<table_name> for all tables
        //
        //            $sql = "ALTER TABLE DBPREFIX_xxxxxxx ....";
        //            $this->applyDbUpgradeToAllDB( $sql );
        //       }
        //
        //       if ($from_version <= 1405061421)
        //       {
        //            // ! important ! Use DBPREFIX_<table_name> for all tables
        //
        //            $sql = "CREATE TABLE DBPREFIX_xxxxxxx ....";
        //            $this->applyDbUpgradeToAllDB( $sql );
        //       }
    }

    /*
     * Gather all information about current game situation (visible by the current player).
     *
     * The method is called each time the game interface is displayed to a player, i.e.:
     *
     * - when the game starts
     * - when a player refreshes the game page (F5)
     */
    protected function getAllDatas(int $currentPlayerId): array
    {
        $result = [];

        $result["CARD_DATA"] = CardData::data();

        $result["players"] = $this->getCollectionFromDb("SELECT `player_id` `id`, `player_score` `score` FROM `player`");
        foreach ($result["players"] as &$player) {
            $player['id'] = intval($player['id']);
        }

        $pyramidCards = $this->getCardsInLocation('pyramid') ?? [];
        $result["pyramid"] = count($pyramidCards) == 0 ? [] : array_map(fn($c) => $c['flipped'] ? $c : $this->cardIdOnly($c), $pyramidCards);
        $result["relics"] = $this->getCardsInLocation('relics');
        $result["dice"] = $this->getDice();
        $result["maxRelics"] = $this->bga->globals->get('max_relics');
        $result["powerRelics"] = $this->tableOptions->get(Game::OPTION_POWER_RELICS) === 1;
        $result["greatPyramid"] = $this->tableOptions->get(Game::OPTION_GREAT_PYRAMID) === 1;
        $result["faceUp"] = $this->tableOptions->get(Game::OPTION_FACE_UP) === 1;

        $activeRelicId = $this->getActiveRelicId();
        if ($activeRelicId) {
            $result["activeRelic"] = $this->getCard($activeRelicId);
        }

        return $result;
    }

    /**
     * This method is called only once, when a new game is launched. In this method, you must setup the game
     *  according to the game rules, so that the game is ready to be played.
     */
    protected function setupNewGame($players, $options = [])
    {
        // TODO: award different number of points based on game variant?

        // Set the colors of the players with HTML color code. The default below is red/green/blue/orange/brown. The
        // number of colors defined here must correspond to the maximum number of players allowed for the gams.
        $gameinfos = $this->getGameinfos();
        $default_colors = $gameinfos['player_colors'];

        $queryValues = [];
        foreach ($players as $player_id => $player) {
            // Now you can access both $player_id and $player array
            $queryValues[] = vsprintf("('%s', '%s', '%s', '%s', '%s')", [
                $player_id,
                array_shift($default_colors),
                $player["player_canal"],
                addslashes($player["player_name"]),
                addslashes($player["player_avatar"]),
            ]);
        }

        // Create players based on generic information.
        //
        // NOTE: You can add extra field on player table in the database (see dbmodel.sql) and initialize
        // additional fields directly here.
        $this->DbQuery(
            sprintf(
                "INSERT INTO player (player_id, player_color, player_canal, player_name, player_avatar) VALUES %s",
                implode(",", $queryValues)
            )
        );

        $this->reattributeColorsBasedOnPreferences($players, $gameinfos["player_colors"]);
        $this->reloadPlayersBasicInfos();

        // Init global values with their initial values.

        $this->bga->globals->set('max_relics', $this->tableOptions->get(Game::OPTION_POWER_RELICS) === 1 ? 2 : 5);

        // Dummy content.
        //$this->setGameStateInitialValue("my_first_global_variable", 0);

        // Init game statistics.
        //
        // NOTE: statistics used in this file must be defined in your `stats.inc.php` file.

        // Dummy content.
        $this->bga->tableStats->init('turns_count', 0);
        $this->bga->playerStats->init([
            'turns_count',
            'rooms_taken',
            'relics_used',
            'relics_used_unforced',
            'relics_discarded',
            'relics_lost',
        ], 0);

        $cards = array();
        for ($value = 1; $value <= 15; $value++) {
            $cards[] = array('type' => $value, 'type_arg' => 1, 'nbr' => 1);
        }

        $this->cards->createCards($cards, 'deck');
        $this->setupPyramid();
        $this->rollDice();

        // Activate first player once everything has been initialized and ready.
        $this->activeNextPlayer();

        $this->dbSetScore((int) $this->getActivePlayerId(), -30);

        return PlayerBeforeInitialRoll::class;
    }
}
