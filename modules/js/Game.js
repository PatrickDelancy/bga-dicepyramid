import { cardHelpDialog } from "./cardInfo.js";
/**
 *------
 * BGA framework: © Gregory Isabelli <gisabelli@boardgamearena.com> & Emmanuel Colin <ecolin@boardgamearena.com>
 * Dice Pyramid implementation : © Patrick Delancy <patrick.delancy@gmail.com>
 *
 * This code has been produced on the BGA studio platform for use on http://boardgamearena.com.
 * See http://en.boardgamearena.com/#!doc/Studio for more information.
 * -----
 *
 * dicepyramid.ts
 *
 * In this file, you are describing the logic of your user interface, in Typescript language.
 *
 */
// Game preference id (see gamepreferences.json) and its values.
const PREF_ANIMATION_SPEED = 122;
const ANIMATION_SPEED_NORMAL = 1;
const ANIMATION_SPEED_FAST = 2;
const ANIMATION_SPEED_OFF = 3;
// bga-dice's "rollOutPauseAndBack" effect = roll (duration) + 500ms pause + 250ms slide back.
const ROLL_OUT_PAUSE_AND_BACK_EXTRA_MS = 750;
export class Game {
    constructor(bga) {
        this.isUiInitialized = false;
        this.diceRollVersion = 0;
        this.pyramidChoiceCardId = null;
        this.takeablePyramidCards = [];
        this.relicChoiceCardId = null;
        this.discardRelicChoiceCardId = null;
        this.bga = bga;
    }
    async initializeLibraries() {
        [this.BgaAnimations, this.BgaCards, this.BgaDice] = await Promise.all([
            importEsmLib("bga-animations", "1.x"),
            importEsmLib("bga-cards", "1.x"),
            importEsmLib("bga-dice", "1.x"),
        ]);
        this.animationManager = new this.BgaAnimations.Manager({
            animationsActive: () => this.animationsActive(),
        });
        this.cardManager = new this.BgaCards.Manager({
            animationManager: this.animationManager,
            type: "dicepyramid-card",
            getId: (card) => `card-${card.id}`,
            setupDiv: (card, div) => {
                if (card.flipped)
                    div.classList.add(`flipped`);
            },
            setupFrontDiv: (card, div) => {
                let cardEl = div.parentElement.parentElement;
                if (card.type)
                    cardEl.classList.add(`card-type-${card.type}`);
                cardEl.classList.toggle("used", card.used);
                if (card.type && card.type_arg) {
                    div.style.backgroundPositionY = `${((card.type_arg - 1) * 100) / 1}%`;
                    div.style.backgroundPositionX = `${((card.type - 1) * 100) / 15}%`;
                    const tooltipHtml = cardHelpDialog(card, this.CARDINFO[card.type]);
                    if (tooltipHtml) {
                        this.bga.gameui.addTooltipHtml(div.id, tooltipHtml, 500);
                    }
                }
            },
            setupBackDiv: (card, div) => {
            },
            isCardVisible: (card) => Boolean(card.type),
            cardWidth: 140,
            cardHeight: 202,
        });
        this.diceManager = new this.BgaDice.Manager({
            animationManager: this.animationManager,
            type: "dicepyramid-die",
            getId: (die) => `die-${die.id}`,
            getDieFace: (die) => die.face,
            size: 60,
            borderRadius: 12,
        });
    }
    /*
              setup:
              
              This method must set up the game user interface according to current game situation specified
              in parameters.
              
              The method is called each time the game interface is displayed to a player, ie:
              _ when the game starts
              _ when a player refreshes the game page (F5)
              
              "gamedatas" argument contains all datas retrieved by your "getAllDatas" PHP method.
          */
    async setup(gamedatas) {
        var _a, _b;
        await this.initializeLibraries();
        this.gamedatas = gamedatas;
        this.CARDINFO = gamedatas.CARD_DATA;
        this.bga.gameArea.getElement().insertAdjacentHTML("afterbegin", `
      <span id="discard"></span>
      <div id="table">
        <div id="pyramid" class="pyramid">
          <div id="pyramid-stock" class="pyramid-stock"></div>
        </div>
        <div id="dice-box" class="dice-box">
          <div id="dice-box-header" class="dice-box-header"></div>
          <div id="dice" class="dice"></div>
          <div id="dice-box-commands" class="dice-box-commands"></div>
          <div id="playing-relic" class="playing-relic"></div>
        </div>
        <div id="relics" class="relics">
          <div id="relic-header" class="relic-header">${gamedatas.powerRelics ? _("Power Relics") : _("Relics")}<i class="fa6-solid fa6-magnifying-glass magnifying-glass"></i><i id="pin-relic-header" class="fa6-solid fa6-thumbtack pin"></i></div>
          <div id="relic-stock" class="relic-stock"></div>
        </div>
        <a href="#dice-box" id="scroll-to-dice" aria-label="${_("Jump to dice")}" title="${_("Jump to dice")}"><i class="fa6-solid fa6-dice"></i><i class="fa6-solid fa6-arrow-down"></i></a>
        <div id="pyramid-card-commands" class="card-commands"></div>
        <div id="relic-card-commands" class="card-commands"></div>
      </div>`);
        this.discardStock = new this.BgaCards.VoidStock(this.cardManager, document.getElementById("discard"));
        this.diceStock = new this.BgaDice.SlotStock(this.diceManager, document.getElementById("dice"), {
            slotsIds: [0, 1, 2, 3, 4],
            mapDieToSlot: (die) => die.id,
        });
        document.getElementById("relic-header").addEventListener("click", (e) => {
            let el = document.getElementById("relics");
            el.classList.toggle("expanded");
            if (!(el.classList.contains("expanded") || el.classList.contains("pinned")))
                this.relicStock.unselectAll();
        });
        document.getElementById("pin-relic-header").addEventListener("click", (e) => {
            e.preventDefault();
            e.stopPropagation();
            let el = document.getElementById("relics");
            el.classList.toggle("pinned");
            if (!(el.classList.contains("expanded") || el.classList.contains("pinned")))
                this.relicStock.unselectAll();
        });
        document.getElementById("pyramid-card-commands").addEventListener("click", (e) => {
            e.preventDefault();
            e.stopPropagation();
        });
        document.getElementById("relic-card-commands").addEventListener("click", (e) => {
            e.preventDefault();
            e.stopPropagation();
        });
        document.getElementById("scroll-to-dice").addEventListener("click", (event) => {
            event.preventDefault();
            event.stopPropagation();
            document.getElementById("dice-box").scrollIntoView({ behavior: "smooth", block: "center" });
        });
        this.pyramidStock = new this.BgaCards.SlotStock(this.cardManager, document.getElementById(`pyramid-stock`), {
            slotsIds: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14],
            mapCardToSlot: (card) => card.location_arg,
            slotClasses: ["pyramid-slot"],
            direction: "row",
        });
        if (gamedatas.pyramid) {
            this.pyramidStock.addCards(gamedatas.pyramid);
        }
        this.playingRelicStock = new this.BgaCards.LineStock(this.cardManager, document.getElementById("playing-relic"));
        this.relicStock = new this.BgaCards.LineStock(this.cardManager, document.getElementById(`relic-stock`), { direction: "row" });
        if (gamedatas.relics) {
            this.relicStock.addCards(gamedatas.relics);
        }
        if (gamedatas.dice) {
            this.diceStock.addDice(this.toDiceArray(gamedatas.dice));
        }
        if (gamedatas.activeRelic) {
            this.playingRelicStock.addCard(gamedatas.activeRelic);
        }
        // Setup game notifications to handle (see "setupNotifications" method below)
        this.setupNotifications();
        this.isUiInitialized = true;
        const stateArgs = (_b = (_a = gamedatas.gamestate) === null || _a === void 0 ? void 0 : _a.args) !== null && _b !== void 0 ? _b : {};
        this.onEnteringState(gamedatas.gamestate.name, stateArgs);
        this.onUpdateActionButtons(gamedatas.gamestate.name, stateArgs);
    }
    ///////////////////////////////////////////////////
    //// Game & client states
    // onEnteringState: this method is called each time we are entering into a new game state.
    //                  You can use this method to perform some user interface changes at this moment.
    //
    onEnteringState(stateName, e) {
        if (!this.isUiInitialized) {
            return;
        }
        switch (stateName) {
            case "playerBeforeInitialRoll":
                // Start of a new turn: clear local relic usage state so power relics can be used again.
                this.relicStock.getCards().forEach((card) => {
                    if (card.used) {
                        this.relicStock.addCard(Object.assign(Object.assign({}, card), { used: false }));
                    }
                });
                break;
        }
    }
    // onLeavingState: this method is called each time we are leaving a game state.
    //                 You can use this method to perform some user interface changes at this moment.
    //
    onLeavingState(stateName) {
        if (!this.isUiInitialized) {
            return;
        }
        switch (stateName) {
            case "playerTurn":
            case "playerPlayingRelic":
            default:
                this.disableDiceSelection();
                if (this.pyramidChoiceCardId == null) {
                    this.pyramidStock.setSelectionMode("none");
                }
                if (this.relicChoiceCardId == null && this.discardRelicChoiceCardId == null) {
                    this.relicStock.setSelectionMode("none");
                }
                document
                    .getElementById("table")
                    .append(document.getElementById("pyramid-card-commands"), document.getElementById("relic-card-commands"));
                document.getElementById("dice-box-commands").innerHTML = "";
                document.getElementById("dice-box-header").innerHTML = "";
                document.getElementById("pyramid-card-commands").innerHTML = "";
                document.getElementById("relic-card-commands").innerHTML = "";
                break;
        }
    }
    // onUpdateActionButtons: in this method you can manage "action buttons" that are displayed in the
    //                        action status bar (ie: the HTML links in the status bar).
    //
    onUpdateActionButtons(stateName, args) {
        var _a, _b, _c, _d, _e, _f, _g, _h;
        if (!this.isUiInitialized) {
            return;
        }
        const deselectDice = () => {
            var _a;
            this.clearSelectedDice(true);
            (_a = document.getElementById("btnRerollSelectedDice")) === null || _a === void 0 ? void 0 : _a.classList.add("disabled");
        };
        const deselectPyramidCards = () => {
            this.pyramidStock.unselectAll(true);
            document.getElementById("table").appendChild(document.getElementById("pyramid-card-commands"));
        };
        const deselectRelicCards = () => {
            this.relicStock.unselectAll(true);
            document.getElementById("table").appendChild(document.getElementById("relic-card-commands"));
        };
        if (this.bga.players.isCurrentPlayerActive()) {
            switch (stateName) {
                case "playerBeforeInitialRoll": {
                    this.disableDiceSelection();
                    this.pyramidStock.setSelectionMode("single", []);
                    this.relicStock.setSelectionMode("none");
                    this.bga.statusBar.addActionButton(_("Roll Dice"), () => {
                        this.bga.actions.performAction("actPlayInitialRoll", {});
                    }, {
                        id: "btnPlayInitialRoll",
                        color: "primary",
                        classes: "attention delayed-start",
                        destination: document.getElementById("dice-box-commands"),
                    });
                    break;
                }
                case "playerTurn": {
                    this.takeablePyramidCards = (_a = args.takeableCards) !== null && _a !== void 0 ? _a : [];
                    this.bga.statusBar.addActionButton(_("End Game (defeat)"), () => {
                        this.bga.actions.performAction("actGiveUp", {});
                    }, {
                        id: "btnGiveUp",
                        color: "alert",
                        classes: "disabled",
                    });
                    this.enableDefeatButton(!args.rerolls && this.relicStock.getCards().length == 0 && !((_b = args.takeableCards) === null || _b === void 0 ? void 0 : _b.length));
                    // Dice
                    if (args.rerolls) {
                        document.getElementById("dice-box").dataset["action"] = "reroll";
                        this.setDiceSelectable({}, (selectedDice) => {
                            var _a;
                            (_a = document.getElementById("btnRerollSelectedDice")) === null || _a === void 0 ? void 0 : _a.classList.toggle("disabled", selectedDice.length === 0);
                            deselectPyramidCards();
                            deselectRelicCards();
                        });
                    }
                    else {
                        this.disableDiceSelection();
                        if (this.gamedatas.gamestate["descriptionmyturnnorerolls"]) {
                            this.bga.statusBar.setTitle(this.gamedatas.gamestate["descriptionmyturnnorerolls"], args);
                        }
                    }
                    // Dice Button
                    let diceBoxCmd = document.getElementById("dice-box-commands");
                    this.bga.statusBar.addActionButton(this.bga.gameui.format_string(_("Re-roll (${rerolls_remaining} roll(s) left)"), {
                        rerolls_remaining: args.rerolls,
                    }), () => {
                        var _a;
                        if (diceBoxCmd.classList.contains("submitting"))
                            return;
                        diceBoxCmd.classList.add("submitting");
                        const selectedDice = this.getSelectedDice();
                        const diceIds = selectedDice.map((die) => die.id);
                        (_a = this.bga.actions
                            .performAction("actRerollDice", {
                            diceIds,
                        })) === null || _a === void 0 ? void 0 : _a.then(() => diceBoxCmd.classList.remove("submitting"));
                    }, {
                        id: "btnRerollSelectedDice",
                        color: "primary",
                        classes: "disabled",
                        destination: diceBoxCmd,
                    });
                    // Pyramid
                    this.pyramidStock.setSelectionMode("single", this.takeablePyramidCards);
                    this.pyramidStock.onSelectionChange = (selection, lastChange) => {
                        if (this.keepSelectedOnRetap(this.pyramidStock, selection, lastChange, this.pyramidChoiceCardId))
                            return;
                        if (selection.length > 0) {
                            deselectDice();
                            deselectRelicCards();
                            this.pyramidChoiceCardId = selection[0].id;
                            this.bga.states.setClientState("client_pyramidChoice", {
                                descriptionmyturn: _("Confirm this room"),
                                args: { cardId: selection[0].id },
                            });
                        }
                        else {
                            if (this.pyramidChoiceCardId != null) {
                                this.pyramidChoiceCardId = null;
                                this.bga.states.restoreServerGameState();
                            }
                            document.getElementById("table").appendChild(document.getElementById("pyramid-card-commands"));
                        }
                    };
                    // Relics
                    this.relicStock.setSelectionMode("single");
                    this.relicStock.onSelectionChange = (selection, lastChange) => {
                        if (this.keepSelectedOnRetap(this.relicStock, selection, lastChange, this.relicChoiceCardId))
                            return;
                        if (selection.length > 0) {
                            deselectDice();
                            deselectPyramidCards();
                            this.relicChoiceCardId = selection[0].id;
                            this.bga.states.setClientState("client_relicChoice", {
                                descriptionmyturn: _("Choose what to do with this relic"),
                                args: { cardId: selection[0].id },
                            });
                        }
                        else {
                            if (this.relicChoiceCardId != null) {
                                this.relicChoiceCardId = null;
                                this.bga.states.restoreServerGameState();
                                this.relicStock.setSelectionMode("single");
                            }
                            document.getElementById("table").appendChild(document.getElementById("relic-card-commands"));
                        }
                    };
                    break;
                }
                case "client_pyramidChoice": {
                    const cardId = Number((_c = args === null || args === void 0 ? void 0 : args.cardId) !== null && _c !== void 0 ? _c : (_d = args === null || args === void 0 ? void 0 : args.args) === null || _d === void 0 ? void 0 : _d.cardId);
                    const selectedCard = this.pyramidStock.getCards().find((card) => card.id === cardId);
                    if (selectedCard == null) {
                        this.pyramidChoiceCardId = null;
                        this.bga.states.restoreServerGameState();
                        break;
                    }
                    const pyramidCommands = document.getElementById("pyramid-card-commands");
                    this.cardManager.getCardElement(selectedCard).appendChild(pyramidCommands);
                    this.bga.statusBar.addActionButton(_("Complete Room"), () => this.choosePyramidCard(selectedCard.id), { id: "btnTakeRoom", color: "primary", destination: pyramidCommands });
                    this.bga.statusBar.addActionButton(_("Cancel"), () => {
                        this.pyramidChoiceCardId = null;
                        this.bga.states.restoreServerGameState();
                        this.pyramidStock.unselectAll(true);
                        this.pyramidStock.setSelectionMode("single", this.takeablePyramidCards);
                    }, { id: "btnCancelPyramidChoice", color: "alert", destination: pyramidCommands });
                    break;
                }
                case "client_relicChoice": {
                    const cardId = Number((_e = args === null || args === void 0 ? void 0 : args.cardId) !== null && _e !== void 0 ? _e : (_f = args === null || args === void 0 ? void 0 : args.args) === null || _f === void 0 ? void 0 : _f.cardId);
                    const selectedCard = this.relicStock.getCards().find((card) => card.id === cardId);
                    if (selectedCard == null) {
                        this.relicChoiceCardId = null;
                        this.bga.states.restoreServerGameState();
                        break;
                    }
                    const relicCommands = document.getElementById("relic-card-commands");
                    this.cardManager.getCardElement(selectedCard).appendChild(relicCommands);
                    if (!selectedCard.used) {
                        this.bga.statusBar.addActionButton(_("Play Relic"), () => this.chooseRelicAction("actPlayRelic", selectedCard.id), { id: "btnUseRelic", color: "primary", destination: relicCommands });
                    }
                    this.bga.statusBar.addActionButton(_("Discard for new turn"), () => this.chooseRelicAction("actTurnDiscardRelic", selectedCard.id), { id: "btnDiscardRelicForNewTurn", color: "secondary", destination: relicCommands });
                    this.bga.statusBar.addActionButton(_("Cancel"), () => {
                        this.relicChoiceCardId = null;
                        this.bga.states.restoreServerGameState();
                        this.relicStock.unselectAll(true);
                        this.relicStock.setSelectionMode("single");
                    }, { id: "btnCancelRelicChoice", color: "alert", destination: relicCommands });
                    break;
                }
                case "playerPlayingRelic": {
                    // cancel button
                    this.bga.statusBar.addActionButton(_("Cancel"), () => this.bga.actions.performAction("actCancelPlayingRelic", {}), { id: "btnCancel", color: "alert" });
                    if (args.diceCount != null && Math.max(...args.diceCount) > 1) {
                        document.getElementById("dice-box-header").innerText = this.bga.gameui.format_string(_("Select ${diceCount} dice"), {
                            diceCount: args.diceCount.join("/"),
                        });
                    }
                    let dice = this.getDice();
                    let selectableDiceIds = args.diceValues
                        ? dice.filter((d) => args.diceValues.includes(d.value)).map((d) => d.id)
                        : [0, 1, 2, 3, 4];
                    // Dice
                    const onSelectionChangedForRelic = (selectedDice) => {
                        let enableCmd = false;
                        if (args.diceCount == null || args.diceCount.length == 0) {
                            enableCmd = selectedDice.length > 0;
                        }
                        else if (args.diceCount.includes(selectedDice.length)) {
                            enableCmd = true;
                        }
                        let canTurnUp = !selectedDice.find((d) => d.value == 6);
                        let canTurnDown = !selectedDice.find((d) => d.value == 1);
                        document.querySelectorAll(".btn-play-relic-on-dice").forEach((el) => {
                            if (el.id == "btnPlayRelicTurnUp") {
                                el.classList.toggle("disabled", !(enableCmd && canTurnUp));
                            }
                            else if (el.id == "btnPlayRelicTurnDown") {
                                el.classList.toggle("disabled", !(enableCmd && canTurnDown));
                            }
                            else {
                                el.classList.toggle("disabled", !enableCmd);
                            }
                        });
                    };
                    this.setDiceSelectable({
                        ids: selectableDiceIds,
                        count: args.diceCount == null ? null : Math.max(...args.diceCount),
                    }, onSelectionChangedForRelic);
                    setTimeout(() => onSelectionChangedForRelic(this.getSelectedDice()), 100);
                    document.getElementById("dice-box").dataset["action"] = args.actionName;
                    if (args.actionName == "turnup" || args.actionName == "turnupdown") {
                        this.bga.statusBar.addActionButton(_("Add 1"), () => {
                            const selectedDice = this.getSelectedDice();
                            this.bga.actions.performAction("actPlayRelicOnDice", {
                                diceIds: selectedDice.map((die) => die.id),
                                direction: "up",
                            });
                        }, {
                            id: "btnPlayRelicTurnUp",
                            color: "primary",
                            classes: "disabled btn-play-relic-on-dice",
                            destination: document.getElementById("dice-box-commands"),
                        });
                    }
                    if (args.actionName == "turndown" || args.actionName == "turnupdown") {
                        this.bga.statusBar.addActionButton(_("Subtract 1"), () => {
                            const selectedDice = this.getSelectedDice();
                            this.bga.actions.performAction("actPlayRelicOnDice", {
                                diceIds: selectedDice.map((die) => die.id),
                                direction: "down",
                            });
                        }, {
                            id: "btnPlayRelicTurnDown",
                            color: "primary",
                            classes: "disabled btn-play-relic-on-dice",
                            destination: document.getElementById("dice-box-commands"),
                        });
                    }
                    if (!args.actionName.startsWith("turn")) {
                        let actionName = _("Submit");
                        switch (args.actionName) {
                            case "flip":
                                actionName = _("Flip");
                                break;
                            case "reroll":
                                actionName = _("Reroll");
                                break;
                        }
                        // Relic action button
                        this.bga.statusBar.addActionButton(actionName, () => {
                            const selectedDice = this.getSelectedDice();
                            this.bga.actions.performAction("actPlayRelicOnDice", {
                                diceIds: selectedDice.map((die) => die.id),
                                direction: "up",
                            });
                        }, {
                            id: "btnPlayRelicOnDice",
                            color: "primary",
                            classes: "disabled btn-play-relic-on-dice",
                            destination: document.getElementById("dice-box-commands"),
                        });
                    }
                    break;
                }
                case "client_discardRelicChoice": {
                    const cardId = Number((_g = args === null || args === void 0 ? void 0 : args.cardId) !== null && _g !== void 0 ? _g : (_h = args === null || args === void 0 ? void 0 : args.args) === null || _h === void 0 ? void 0 : _h.cardId);
                    const selectedCard = this.relicStock.getCards().find((card) => card.id === cardId);
                    if (selectedCard == null) {
                        this.discardRelicChoiceCardId = null;
                        this.bga.states.restoreServerGameState();
                        break;
                    }
                    const relicCommands = document.getElementById("relic-card-commands");
                    this.cardManager.getCardElement(selectedCard).appendChild(relicCommands);
                    this.bga.statusBar.addActionButton(_("Discard"), () => this.chooseForcedRelicDiscard(selectedCard.id), { id: "btnDiscardRelic", color: "primary", destination: relicCommands });
                    this.bga.statusBar.addActionButton(_("Cancel"), () => {
                        this.discardRelicChoiceCardId = null;
                        this.bga.states.restoreServerGameState();
                        this.relicStock.unselectAll(true);
                        this.relicStock.setSelectionMode("single");
                    }, { id: "btnCancelDiscardRelicChoice", color: "alert", destination: relicCommands });
                    break;
                }
                case "playerDiscardRelic": {
                    document.getElementById("relics").classList.add("expanded");
                    // Relics
                    this.relicStock.setSelectionMode("single");
                    this.relicStock.onSelectionChange = (selection, lastChange) => {
                        if (this.keepSelectedOnRetap(this.relicStock, selection, lastChange, this.discardRelicChoiceCardId))
                            return;
                        if (selection.length > 0) {
                            deselectDice();
                            deselectPyramidCards();
                            this.discardRelicChoiceCardId = selection[0].id;
                            this.bga.states.setClientState("client_discardRelicChoice", {
                                descriptionmyturn: _("Confirm this relic discard"),
                                args: { cardId: selection[0].id },
                            });
                        }
                        else {
                            if (this.discardRelicChoiceCardId != null) {
                                this.discardRelicChoiceCardId = null;
                                this.bga.states.restoreServerGameState();
                                this.relicStock.setSelectionMode("single");
                            }
                            document.getElementById("table").appendChild(document.getElementById("relic-card-commands"));
                        }
                    };
                }
            }
        }
        else if (!this.isReadOnly()) {
            switch (stateName) {
                case "playCard": {
                    break;
                }
            }
        }
    }
    ///////////////////////////////////////////////////
    //// Utility methods
    /*
      
          Here, you can defines some utility methods that you can use everywhere in your javascript
          script.
      
      */
    isReadOnly() {
        return this.bga.players.isCurrentPlayerSpectator() || typeof g_replayFrom != "undefined" || g_archive_mode;
    }
    // The selected card carries its command buttons, so a tap that just misses a button lands on
    // the card and bga-cards would unselect it, hiding the buttons. Keep it selected instead;
    // the Cancel button (or picking another card) is the way out.
    keepSelectedOnRetap(stock, selection, lastChange, choiceCardId) {
        if (selection.length > 0 || lastChange == null || choiceCardId == null || lastChange.id !== choiceCardId) {
            return false;
        }
        stock.selectCard(lastChange, true);
        return true;
    }
    getAnimationSpeed() {
        return Number(this.bga.userPreferences.get(PREF_ANIMATION_SPEED)) || ANIMATION_SPEED_NORMAL;
    }
    animationsActive() {
        return this.bga.gameui.bgaAnimationsActive() && this.getAnimationSpeed() !== ANIMATION_SPEED_OFF;
    }
    enableDefeatButton(enabled = true) {
        var _a;
        (_a = document.getElementById("btnGiveUp")) === null || _a === void 0 ? void 0 : _a.classList.toggle("disabled", !enabled);
    }
    chooseRelicAction(action, cardId) {
        var _a;
        this.relicChoiceCardId = null;
        this.bga.states.restoreServerGameState();
        (_a = this.bga.actions
            .performAction(action, { cardId })) === null || _a === void 0 ? void 0 : _a.then(() => document.getElementById("relics").classList.remove("expanded"));
    }
    choosePyramidCard(cardId) {
        this.pyramidChoiceCardId = null;
        this.bga.states.restoreServerGameState();
        this.bga.actions.performAction("actTakeRoom", { cardId });
    }
    chooseForcedRelicDiscard(cardId) {
        var _a;
        this.discardRelicChoiceCardId = null;
        this.bga.states.restoreServerGameState();
        (_a = this.bga.actions
            .performAction("actDiscardRelic", { cardId })) === null || _a === void 0 ? void 0 : _a.then(() => document.getElementById("relics").classList.remove("expanded"));
    }
    setDiceValues(dice, animatedDiceIds, effect = "rollOutPauseAndBack") {
        const updatedDiceById = new Map(this.toDiceArray(dice).map((die) => [die.id, die]));
        const managedDice = this.getDice();
        managedDice.forEach((die) => Object.assign(die, updatedDiceById.get(die.id)));
        const diceToRoll = animatedDiceIds == null ? managedDice : managedDice.filter((die) => animatedDiceIds.includes(die.id));
        let duration = [400, 600];
        if (this.getAnimationSpeed() === ANIMATION_SPEED_FAST) {
            // Skip the roll-out/pause/back sequence: just spin the dice in place.
            duration = [200, 300];
            effect = "turn";
        }
        const animationDuration = !this.animationsActive()
            ? 0
            : effect === "rollOutPauseAndBack"
                ? duration[1] + ROLL_OUT_PAUSE_AND_BACK_EXTRA_MS
                : duration[1];
        const rollVersion = ++this.diceRollVersion;
        const rollingDieElements = diceToRoll.map((die) => this.diceManager.getDieElement(die));
        rollingDieElements.forEach((element) => {
            element.classList.add("bga-dice_rolling-die");
            element.dataset.rollVersion = `${rollVersion}`;
        });
        this.diceStock.rollDice(diceToRoll, { duration, effect });
        setTimeout(() => {
            rollingDieElements.forEach((element) => {
                if (element.dataset.rollVersion === `${rollVersion}`) {
                    element.classList.remove("bga-dice_rolling-die");
                }
            });
        }, animationDuration);
        return this.bga.gameui.wait(animationDuration);
    }
    getSelectedDice() {
        return this.diceStock.getSelection();
    }
    getDice() {
        return this.diceStock.getDice();
    }
    clearSelectedDice(silent = false) {
        this.diceStock.unselectAll(silent);
    }
    disableDiceSelection() {
        if (this.bga.players.isCurrentPlayerSpectator())
            return;
        this.diceStock.setSelectionMode("none");
    }
    setDiceSelectable(options, onSelectionChanged) {
        const selectableDice = this.getDice().filter((die) => options.ids == null || options.ids.includes(die.id));
        this.diceStock.setSelectionMode(options.count === 1 ? "single" : "multiple", selectableDice);
        this.diceStock.onSelectionChange = (selection, lastChange) => {
            if (options.count != null && selection.length > options.count) {
                this.diceStock.unselectDie(lastChange, true);
                onSelectionChanged === null || onSelectionChanged === void 0 ? void 0 : onSelectionChanged(this.getSelectedDice());
                return;
            }
            onSelectionChanged === null || onSelectionChanged === void 0 ? void 0 : onSelectionChanged(selection);
        };
        if (options.count === 5) {
            selectableDice.forEach((die) => this.diceStock.selectDie(die, true));
            onSelectionChanged === null || onSelectionChanged === void 0 ? void 0 : onSelectionChanged(this.getSelectedDice());
        }
    }
    toDiceArray(dice) {
        return Object.values(dice).map((die) => (Object.assign(Object.assign({}, die), { face: die.value })));
    }
    ///////////////////////////////////////////////////
    //// Player's action
    /*
      
          Here, you are defining methods to handle player's action (ex: results of mouse click on
          game objects).
          
          Most of the time, these methods:
          _ check the action is possible at this game state.
          _ make a call to the game server
      
      */
    ///////////////////////////////////////////////////
    //// Reaction to cometD notifications
    /*
          setupNotifications:
          
          In this method, you associate each of your game notifications with your local method to handle it.
          
          Note: game notification names correspond to "$this->notify->all" and "$this->notify->player" calls in
                  your dicepyramid.game.php file.
      
      */
    setupNotifications() {
        this.bga.notifications.setupPromiseNotifications({
            // Each handler returns its own animation promise, so no artificial floor is needed.
            minDuration: 1,
            onStart: () => this.lockInterface(),
            onEnd: () => this.unlockInterface(),
        });
    }
    // Prevent dice/cards/buttons from being clicked while a notification's animation is still playing.
    lockInterface() {
        document.body.classList.add("dp-interaction-locked");
    }
    unlockInterface() {
        document.body.classList.remove("dp-interaction-locked");
    }
    notif_pyramidSetup(args) {
        return this.pyramidStock.addCards(args.cards);
    }
    notif_initialRoll(args) {
        return this.notif_reRoll(args);
    }
    notif_reRoll(args) {
        var _a, _b;
        this.clearSelectedDice();
        const animation = this.setDiceValues(args.dice, args.rolledDiceIds);
        this.takeablePyramidCards = (_a = args.takeableCards) !== null && _a !== void 0 ? _a : [];
        this.pyramidStock.setSelectableCards(args.takeableCards);
        let btn = document.getElementById("btnRerollSelectedDice");
        if (btn) {
            btn.innerText = this.bga.gameui.format_string(_("Re-roll (${rerolls_remaining} roll(s) left)"), {
                rerolls_remaining: args.rerolls,
            });
        }
        if (!args.rerolls) {
            this.disableDiceSelection();
        }
        this.enableDefeatButton(!args.rerolls && this.relicStock.getCards().length == 0 && !((_b = args.takeableCards) === null || _b === void 0 ? void 0 : _b.length));
        return animation;
    }
    notif_takeRoom(args) {
        const animation = this.relicStock.addCard(args.card);
        for (const card of args.flippedCards) {
            this.pyramidStock.setCardVisible(card, true);
        }
        return animation;
    }
    notif_playRelic(args) {
        if (args.dice) {
            this.clearSelectedDice();
            const animation = this.setDiceValues(args.dice, args.affectedDiceIds, args.diceAction === "reroll" ? "rollOutPauseAndBack" : "turn");
            return animation.then(() => this.updateRelicStock(args));
        }
        return this.updateRelicStock(args);
    }
    updateRelicStock(args) {
        if (args.takeableCards) {
            this.takeablePyramidCards = args.takeableCards;
            this.pyramidStock.setSelectableCards(args.takeableCards);
        }
        if (args.relicCard) {
            try {
                if (args.powerRelic) {
                    return this.relicStock.addCard(args.relicCard);
                }
                else {
                    return this.discardStock.addCard(args.relicCard);
                }
            }
            catch (_a) {
                return Promise.resolve(false);
            }
        }
        return Promise.resolve(false);
    }
    notif_playPowerRelic(args) {
        args.powerRelic = true;
        return this.notif_playRelic(args);
    }
    notif_discardRelic(args) {
        try {
            return this.discardStock.addCard(args.relicCard);
        }
        catch (_a) {
            return Promise.resolve(false);
        }
    }
    notif_playingRelic(args) {
        return this.playingRelicStock.addCard(args.relicCard);
    }
    notif_cancelPlayingRelic(args) {
        return this.relicStock.addCard(args.relicCard);
    }
}
