var jstpl_CardHelpDialog = function (card, cardInfo) { return "\n  <div class=\"card-help\">\n    <!-- <div class=\"card-help-header\">".concat(_(cardInfo.name), "</div> -->\n    <div class=\"card-help-content\">\n        <div class=\"room\">\n            <div class=\"image\" style=\"background-position: ").concat(((card.type - 1) * 100) / 15, "% ").concat(((card.type - 1) * 2 * 100) / 1, "%;\"></div>\n            <div class=\"text\">\n                <div class=\"card-name\">").concat(_(cardInfo.room.name), "</div>\n                <div class=\"card-effect\">").concat(_(cardInfo.room.text), "</div>\n            </div>\n        </div>\n        <div class=\"relic\">\n            <div class=\"image\" style=\"background-position: ").concat(((card.type - 1) * 100) / 15, "% ").concat((((card.type - 1) * 2 + 1) * 100) / 1, "%;\"></div>\n            <div class=\"text\">\n                <div class=\"card-name\">").concat(_(cardInfo.relic.name), "</div>\n                <div class=\"card-effect\">").concat(_(cardInfo.relic.text), "</div>\n            </div>\n        </div>\n    </div>\n  </div>"); };
define([
    "dojo", "dojo/_base/declare",
    "ebg/core/gamegui",
    "ebg/counter",
    "ebg/stock",
    getLibUrl("bga-animations", "1.x"),
    getLibUrl("bga-cards", "1.x"),
    getLibUrl("bga-dice", "1.x")
], function (dojo, declare, gamegui, counter, stock, BgaAnimations, BgaCards, BgaDice) {
    window.BgaAnimations = BgaAnimations;
    window.BgaCards = BgaCards;
    window.BgaDice = BgaDice;
    return declare("bgagame.dicepyramid", ebg.core.gamegui, new dicepyramid());
});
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
var __assign = (this && this.__assign) || function () {
    __assign = Object.assign || function(t) {
        for (var s, i = 1, n = arguments.length; i < n; i++) {
            s = arguments[i];
            for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p))
                t[p] = s[p];
        }
        return t;
    };
    return __assign.apply(this, arguments);
};
var dicepyramid = /** @class */ (function () {
    function dicepyramid() {
        var _this = this;
        this.diceRollVersion = 0;
        this.pyramidChoiceCardId = null;
        this.takeablePyramidCards = [];
        this.relicChoiceCardId = null;
        this.discardRelicChoiceCardId = null;
        console.log("dicepyramid constructor");
        // Here, you can init the global variables of your user interface
        // Example:
        // this.myGlobalValue = 0;
        this.animationManager = new BgaAnimations.Manager({
            animationsActive: function () { return gameui.bgaAnimationsActive(); },
        });
        this.cardManager = new BgaCards.Manager({
            animationManager: this.animationManager,
            type: "dicepyramid-card",
            getId: function (card) { return "card-".concat(card.id); },
            setupDiv: function (card, div) {
                if (card.flipped)
                    div.classList.add("flipped");
            },
            setupFrontDiv: function (card, div) {
                var cardEl = div.parentElement.parentElement;
                if (card.type)
                    cardEl.classList.add("card-type-".concat(card.type));
                cardEl.classList.toggle("used", card.used);
                if (card.type && card.type_arg) {
                    div.style.backgroundPositionY = "".concat(((card.type_arg - 1) * 100) / 1, "%");
                    div.style.backgroundPositionX = "".concat(((card.type - 1) * 100) / 15, "%");
                    var tooltipHtml = jstpl_CardHelpDialog(card, _this.CARDINFO[card.type]);
                    if (tooltipHtml) {
                        window.gameui.addTooltipHtml(div.id, tooltipHtml, 500);
                    }
                }
            },
            setupBackDiv: function (card, div) {
            },
            isCardVisible: function (card) { return Boolean(card.type); },
            cardWidth: 140,
            cardHeight: 202,
        });
        this.diceManager = new BgaDice.Manager({
            animationManager: this.animationManager,
            type: "dicepyramid-die",
            getId: function (die) { return "die-".concat(die.id); },
            getDieFace: function (die) { return die.face; },
            size: 60,
            borderRadius: 12,
        });
    }
    dicepyramid.prototype.onGameUserPreferenceChanged = function (prefId, pref_value) {
        var _a, _b;
        switch (prefId) {
            case 120: // card icon overlays
                console.log(this.prefs);
                for (var _i = 0, _c = Object.entries((_b = (_a = this.prefs) === null || _a === void 0 ? void 0 : _a[prefId]) === null || _b === void 0 ? void 0 : _b.values); _i < _c.length; _i++) {
                    var _d = _c[_i], i = _d[0], v = _d[1];
                    console.log(i, v);
                    v.cssPref && document.documentElement.classList.toggle(v.cssPref, pref_value == i);
                }
                break;
        }
    };
    /*
              setup:
              
              This method must set up the game user interface according to current game situation specified
              in parameters.
              
              The method is called each time the game interface is displayed to a player, ie:
              _ when the game starts
              _ when a player refreshes the game page (F5)
              
              "gamedatas" argument contains all datas retrieved by your "getAllDatas" PHP method.
          */
    dicepyramid.prototype.setup = function (gamedatas) {
        var _this = this;
        console.log("Starting game setup", gamedatas);
        this.CARDINFO = gamedatas.CARD_DATA;
        document.getElementById("game_play_area").insertAdjacentHTML("afterbegin", "\n      <span id=\"discard\"></span>\n      <div id=\"table\">\n        <div id=\"pyramid\" class=\"pyramid\">\n          <div id=\"pyramid-stock\" class=\"pyramid-stock\"></div>\n        </div>\n        <div id=\"dice-box\" class=\"dice-box\">\n          <div id=\"dice-box-header\" class=\"dice-box-header\"></div>\n          <div id=\"dice\" class=\"dice\"></div>\n          <div id=\"dice-box-commands\" class=\"dice-box-commands\"></div>\n          <div id=\"playing-relic\" class=\"playing-relic\"></div>\n        </div>\n        <div id=\"relics\" class=\"relics\">\n          <div id=\"relic-header\" class=\"relic-header\">".concat(gamedatas.powerRelics ? _("Power Relics") : _("Relics"), "<i class=\"fa6-solid fa6-magnifying-glass magnifying-glass\"></i><i id=\"pin-relic-header\" class=\"fa6-solid fa6-thumbtack pin\"></i></div>\n          <div id=\"relic-stock\" class=\"relic-stock\"></div>\n        </div>\n        <a href=\"#dice-box\" id=\"scroll-to-dice\" onclick=\"document.getElementById('dice-box').scrollIntoView({behavior:'smooth',block:'center'}); event?.preventDefault(); event?.stopPropagation();\"><i class=\"fa6-solid fa6-dice\"></i><i class=\"fa6-solid fa6-arrow-down\"></i></a>\n        <div id=\"pyramid-card-commands\" class=\"card-commands\"></div>\n        <div id=\"relic-card-commands\" class=\"card-commands\"></div>\n      </div>"));
        this.discardStock = new BgaCards.VoidStock(this.cardManager, document.getElementById("discard"));
        this.diceStock = new BgaDice.SlotStock(this.diceManager, document.getElementById("dice"), {
            slotsIds: [0, 1, 2, 3, 4],
            mapDieToSlot: function (die) { return die.id; },
        });
        document.getElementById("relic-header").addEventListener("click", function (e) {
            var el = document.getElementById("relics");
            el.classList.toggle("expanded");
            if (!(el.classList.contains("expanded") || el.classList.contains("pinned")))
                _this.relicStock.unselectAll();
        });
        document.getElementById("pin-relic-header").addEventListener("click", function (e) {
            e.preventDefault();
            e.stopPropagation();
            var el = document.getElementById("relics");
            el.classList.toggle("pinned");
            if (!(el.classList.contains("expanded") || el.classList.contains("pinned")))
                _this.relicStock.unselectAll();
        });
        document.getElementById("pyramid-card-commands").addEventListener("click", function (e) {
            e.preventDefault();
            e.stopPropagation();
        });
        document.getElementById("relic-card-commands").addEventListener("click", function (e) {
            e.preventDefault();
            e.stopPropagation();
        });
        this.pyramidStock = new BgaCards.SlotStock(this.cardManager, document.getElementById("pyramid-stock"), {
            slotsIds: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14],
            mapCardToSlot: function (card) { return card.location_arg; },
            slotClasses: ["pyramid-slot"],
            direction: "row",
        });
        if (gamedatas.pyramid) {
            this.pyramidStock.addCards(gamedatas.pyramid);
        }
        this.playingRelicStock = new BgaCards.LineStock(this.cardManager, document.getElementById("playing-relic"));
        this.relicStock = new BgaCards.LineStock(this.cardManager, document.getElementById("relic-stock"), { direction: "row" });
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
        console.log("Ending game setup");
    };
    ///////////////////////////////////////////////////
    //// Game & client states
    // onEnteringState: this method is called each time we are entering into a new game state.
    //                  You can use this method to perform some user interface changes at this moment.
    //
    dicepyramid.prototype.onEnteringState = function (stateName, e) {
        var _this = this;
        console.log("Entering state: " + stateName, e);
        // if ((this as any).isCurrentPlayerActive() == false || this.isReadOnly()) {
        //   console.log("Current player not active.");
        //   return;
        // }
        switch (stateName) {
            case "playerBeforeInitialRoll":
                // Start of a new turn: clear local relic usage state so power relics can be used again.
                this.relicStock.getCards().forEach(function (card) {
                    if (card.used) {
                        _this.relicStock.addCard(__assign(__assign({}, card), { used: false }));
                    }
                });
                break;
        }
    };
    // onLeavingState: this method is called each time we are leaving a game state.
    //                 You can use this method to perform some user interface changes at this moment.
    //
    dicepyramid.prototype.onLeavingState = function (stateName) {
        console.log("Leaving state: " + stateName);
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
    };
    // onUpdateActionButtons: in this method you can manage "action buttons" that are displayed in the
    //                        action status bar (ie: the HTML links in the status bar).
    //
    dicepyramid.prototype.onUpdateActionButtons = function (stateName, args) {
        var _this = this;
        var _a, _b, _c, _d, _e, _f, _g, _h;
        console.log("onUpdateActionButtons: " + stateName, args, this.isReadOnly());
        var deselectDice = function () {
            var _a;
            _this.clearSelectedDice(true);
            (_a = document.getElementById("btnRerollSelectedDice")) === null || _a === void 0 ? void 0 : _a.classList.add("disabled");
        };
        var deselectPyramidCards = function () {
            _this.pyramidStock.unselectAll(true);
            document.getElementById("table").appendChild(document.getElementById("pyramid-card-commands"));
        };
        var deselectRelicCards = function () {
            _this.relicStock.unselectAll(true);
            document.getElementById("table").appendChild(document.getElementById("relic-card-commands"));
        };
        if (this.isCurrentPlayerActive()) {
            switch (stateName) {
                case "playerBeforeInitialRoll": {
                    this.disableDiceSelection();
                    this.pyramidStock.setSelectionMode("single", []);
                    this.relicStock.setSelectionMode("none");
                    this.statusBar.addActionButton(_("Roll Dice"), function () {
                        _this.bgaPerformAction("actPlayInitialRoll", {});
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
                    this.statusBar.addActionButton(_("End Game (defeat)"), function () {
                        _this.bgaPerformAction("actGiveUp", {});
                    }, {
                        id: "btnGiveUp",
                        color: "alert",
                        classes: "disabled",
                    });
                    this.enableDefeatButton(!args.rerolls && this.relicStock.getCards().length == 0 && !((_b = args.takeableCards) === null || _b === void 0 ? void 0 : _b.length));
                    // Dice
                    if (args.rerolls) {
                        document.getElementById("dice-box").dataset["action"] = "reroll";
                        this.setDiceSelectable({}, function (selectedDice) {
                            var _a;
                            (_a = document.getElementById("btnRerollSelectedDice")) === null || _a === void 0 ? void 0 : _a.classList.toggle("disabled", selectedDice.length === 0);
                            deselectPyramidCards();
                            deselectRelicCards();
                        });
                    }
                    else {
                        this.disableDiceSelection();
                        if (this.gamedatas.gamestate["descriptionmyturnnorerolls"]) {
                            this.statusBar.setTitle(this.gamedatas.gamestate["descriptionmyturnnorerolls"], args);
                        }
                    }
                    // Dice Button
                    var diceBoxCmd_1 = document.getElementById("dice-box-commands");
                    this.statusBar.addActionButton(dojo.string.substitute(_("Re-roll (${rerolls_remaining} roll(s) left)"), {
                        rerolls_remaining: args.rerolls,
                    }), function () {
                        var _a;
                        if (diceBoxCmd_1.classList.contains("submitting"))
                            return;
                        diceBoxCmd_1.classList.add("submitting");
                        var selectedDice = _this.getSelectedDice();
                        console.log("Rerolling ", selectedDice);
                        var idsString = selectedDice.map(function (d) { return d.id; }).join(",");
                        console.log("Rerolling ", selectedDice, idsString);
                        (_a = _this
                            .bgaPerformAction("actRerollDice", {
                            diceIds: idsString,
                        })) === null || _a === void 0 ? void 0 : _a.then(function () { return diceBoxCmd_1.classList.remove("submitting"); });
                    }, {
                        id: "btnRerollSelectedDice",
                        color: "primary",
                        classes: "disabled",
                        destination: diceBoxCmd_1,
                    });
                    // Pyramid
                    this.pyramidStock.setSelectionMode("single", this.takeablePyramidCards);
                    this.pyramidStock.onSelectionChange = function (selection) {
                        if (selection.length > 0) {
                            deselectDice();
                            deselectRelicCards();
                            _this.pyramidChoiceCardId = selection[0].id;
                            _this.setClientState("client_pyramidChoice", {
                                descriptionmyturn: _("Confirm this room"),
                                args: { cardId: selection[0].id },
                            });
                        }
                        else {
                            if (_this.pyramidChoiceCardId != null) {
                                _this.pyramidChoiceCardId = null;
                                _this.restoreServerGameState();
                            }
                            document.getElementById("table").appendChild(document.getElementById("pyramid-card-commands"));
                        }
                    };
                    // Relics
                    this.relicStock.setSelectionMode("single");
                    this.relicStock.onSelectionChange = function (selection) {
                        if (selection.length > 0) {
                            deselectDice();
                            deselectPyramidCards();
                            _this.relicChoiceCardId = selection[0].id;
                            _this.setClientState("client_relicChoice", {
                                descriptionmyturn: _("Choose what to do with this relic"),
                                args: { cardId: selection[0].id },
                            });
                        }
                        else {
                            if (_this.relicChoiceCardId != null) {
                                _this.relicChoiceCardId = null;
                                _this.restoreServerGameState();
                                _this.relicStock.setSelectionMode("single");
                            }
                            document.getElementById("table").appendChild(document.getElementById("relic-card-commands"));
                        }
                    };
                    break;
                }
                case "client_pyramidChoice": {
                    var cardId_1 = Number((_c = args === null || args === void 0 ? void 0 : args.cardId) !== null && _c !== void 0 ? _c : (_d = args === null || args === void 0 ? void 0 : args.args) === null || _d === void 0 ? void 0 : _d.cardId);
                    var selectedCard_1 = this.pyramidStock.getCards().find(function (card) { return card.id === cardId_1; });
                    if (selectedCard_1 == null) {
                        this.pyramidChoiceCardId = null;
                        this.restoreServerGameState();
                        break;
                    }
                    var pyramidCommands = document.getElementById("pyramid-card-commands");
                    this.cardManager.getCardElement(selectedCard_1).appendChild(pyramidCommands);
                    this.statusBar.addActionButton(_("Complete Room"), function () { return _this.choosePyramidCard(selectedCard_1.id); }, { id: "btnTakeRoom", color: "primary", destination: pyramidCommands });
                    this.statusBar.addActionButton(_("Cancel"), function () {
                        _this.pyramidChoiceCardId = null;
                        _this.restoreServerGameState();
                        _this.pyramidStock.unselectAll(true);
                        _this.pyramidStock.setSelectionMode("single", _this.takeablePyramidCards);
                    }, { id: "btnCancelPyramidChoice", color: "secondary", destination: pyramidCommands });
                    break;
                }
                case "client_relicChoice": {
                    var cardId_2 = Number((_e = args === null || args === void 0 ? void 0 : args.cardId) !== null && _e !== void 0 ? _e : (_f = args === null || args === void 0 ? void 0 : args.args) === null || _f === void 0 ? void 0 : _f.cardId);
                    var selectedCard_2 = this.relicStock.getCards().find(function (card) { return card.id === cardId_2; });
                    if (selectedCard_2 == null) {
                        this.relicChoiceCardId = null;
                        this.restoreServerGameState();
                        break;
                    }
                    var relicCommands = document.getElementById("relic-card-commands");
                    this.cardManager.getCardElement(selectedCard_2).appendChild(relicCommands);
                    if (!selectedCard_2.used) {
                        this.statusBar.addActionButton(_("Play Relic"), function () { return _this.chooseRelicAction("actPlayRelic", selectedCard_2.id); }, { id: "btnUseRelic", color: "primary", destination: relicCommands });
                    }
                    this.statusBar.addActionButton(_("Discard for new turn"), function () { return _this.chooseRelicAction("actTurnDiscardRelic", selectedCard_2.id); }, { id: "btnDiscardRelicForNewTurn", color: "secondary", destination: relicCommands });
                    this.statusBar.addActionButton(_("Cancel"), function () {
                        _this.relicChoiceCardId = null;
                        _this.restoreServerGameState();
                        _this.relicStock.unselectAll(true);
                        _this.relicStock.setSelectionMode("single");
                    }, { id: "btnCancelRelicChoice", color: "secondary", destination: relicCommands });
                    break;
                }
                case "playerPlayingRelic": {
                    // cancel button
                    this.statusBar.addActionButton(_("Cancel"), function () { return _this.bgaPerformAction("actCancelPlayingRelic", {}); }, { id: "btnCancel", color: "secondary" });
                    if (args.diceCount != null && Math.max.apply(Math, args.diceCount) > 1) {
                        document.getElementById("dice-box-header").innerText = dojo.string.substitute(_("Select ${diceCount} dice"), {
                            diceCount: args.diceCount.join("/"),
                        });
                    }
                    var dice = this.getDice();
                    var selectableDiceIds = args.diceValues
                        ? dice.filter(function (d) { return args.diceValues.includes(d.value); }).map(function (d) { return d.id; })
                        : [0, 1, 2, 3, 4];
                    // Dice
                    var onSelectionChangedForRelic_1 = function (selectedDice) {
                        var enableCmd = false;
                        if (args.diceCount == null || args.diceCount.length == 0) {
                            enableCmd = selectedDice.length > 0;
                        }
                        else if (args.diceCount.includes(selectedDice.length)) {
                            enableCmd = true;
                        }
                        var canTurnUp = !selectedDice.find(function (d) { return d.value == 6; });
                        var canTurnDown = !selectedDice.find(function (d) { return d.value == 1; });
                        document.querySelectorAll(".btn-play-relic-on-dice").forEach(function (el) {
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
                        count: args.diceCount == null ? null : Math.max.apply(Math, args.diceCount),
                    }, onSelectionChangedForRelic_1);
                    setTimeout(function () { return onSelectionChangedForRelic_1(_this.getSelectedDice()); }, 100);
                    document.getElementById("dice-box").dataset["action"] = args.actionName;
                    if (args.actionName == "turnup" || args.actionName == "turnupdown") {
                        this.statusBar.addActionButton(_("Add 1"), function () {
                            var selectedDice = _this.getSelectedDice();
                            _this.bgaPerformAction("actPlayRelicOnDice", {
                                diceIds: selectedDice.map(function (d) { return d.id; }).join(","),
                                actionName: "turnup",
                            });
                        }, {
                            id: "btnPlayRelicTurnUp",
                            color: "primary",
                            classes: "disabled btn-play-relic-on-dice",
                            destination: document.getElementById("dice-box-commands"),
                        });
                    }
                    if (args.actionName == "turndown" || args.actionName == "turnupdown") {
                        this.statusBar.addActionButton(_("Subtract 1"), function () {
                            var selectedDice = _this.getSelectedDice();
                            _this.bgaPerformAction("actPlayRelicOnDice", {
                                diceIds: selectedDice.map(function (d) { return d.id; }).join(","),
                                actionName: "turndown",
                            });
                        }, {
                            id: "btnPlayRelicTurnDown",
                            color: "primary",
                            classes: "disabled btn-play-relic-on-dice",
                            destination: document.getElementById("dice-box-commands"),
                        });
                    }
                    if (!args.actionName.startsWith("turn")) {
                        var actionName = _("Submit");
                        switch (args.actionName) {
                            case "flip":
                                actionName = _("Flip");
                                break;
                            case "reroll":
                                actionName = _("Reroll");
                                break;
                        }
                        // Relic action button
                        this.statusBar.addActionButton(actionName, function () {
                            var selectedDice = _this.getSelectedDice();
                            _this.bgaPerformAction("actPlayRelicOnDice", {
                                diceIds: selectedDice.map(function (d) { return d.id; }).join(","),
                                actionName: args.actionName,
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
                    var cardId_3 = Number((_g = args === null || args === void 0 ? void 0 : args.cardId) !== null && _g !== void 0 ? _g : (_h = args === null || args === void 0 ? void 0 : args.args) === null || _h === void 0 ? void 0 : _h.cardId);
                    var selectedCard_3 = this.relicStock.getCards().find(function (card) { return card.id === cardId_3; });
                    if (selectedCard_3 == null) {
                        this.discardRelicChoiceCardId = null;
                        this.restoreServerGameState();
                        break;
                    }
                    var relicCommands = document.getElementById("relic-card-commands");
                    this.cardManager.getCardElement(selectedCard_3).appendChild(relicCommands);
                    this.statusBar.addActionButton(_("Discard"), function () { return _this.chooseForcedRelicDiscard(selectedCard_3.id); }, { id: "btnDiscardRelic", color: "primary", destination: relicCommands });
                    this.statusBar.addActionButton(_("Cancel"), function () {
                        _this.discardRelicChoiceCardId = null;
                        _this.restoreServerGameState();
                        _this.relicStock.unselectAll(true);
                        _this.relicStock.setSelectionMode("single");
                    }, { id: "btnCancelDiscardRelicChoice", color: "secondary", destination: relicCommands });
                    break;
                }
                case "playerDiscardRelic": {
                    document.getElementById("relics").classList.add("expanded");
                    // Relics
                    this.relicStock.setSelectionMode("single");
                    this.relicStock.onSelectionChange = function (selection) {
                        if (selection.length > 0) {
                            deselectDice();
                            deselectPyramidCards();
                            _this.discardRelicChoiceCardId = selection[0].id;
                            _this.setClientState("client_discardRelicChoice", {
                                descriptionmyturn: _("Confirm this relic discard"),
                                args: { cardId: selection[0].id },
                            });
                        }
                        else {
                            if (_this.discardRelicChoiceCardId != null) {
                                _this.discardRelicChoiceCardId = null;
                                _this.restoreServerGameState();
                                _this.relicStock.setSelectionMode("single");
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
    };
    ///////////////////////////////////////////////////
    //// Utility methods
    /*
      
          Here, you can defines some utility methods that you can use everywhere in your javascript
          script.
      
      */
    dicepyramid.prototype.isReadOnly = function () {
        return this.isSpectator || typeof g_replayFrom != "undefined" || g_archive_mode;
    };
    dicepyramid.prototype.enableDefeatButton = function (enabled) {
        var _a;
        if (enabled === void 0) { enabled = true; }
        (_a = document.getElementById("btnGiveUp")) === null || _a === void 0 ? void 0 : _a.classList.toggle("disabled", !enabled);
    };
    dicepyramid.prototype.chooseRelicAction = function (action, cardId) {
        var _a;
        this.relicChoiceCardId = null;
        this.restoreServerGameState();
        (_a = this
            .bgaPerformAction(action, { cardId: cardId })) === null || _a === void 0 ? void 0 : _a.then(function () { return document.getElementById("relics").classList.remove("expanded"); });
    };
    dicepyramid.prototype.choosePyramidCard = function (cardId) {
        this.pyramidChoiceCardId = null;
        this.restoreServerGameState();
        this.bgaPerformAction("actTakeRoom", { cardId: cardId });
    };
    dicepyramid.prototype.chooseForcedRelicDiscard = function (cardId) {
        var _a;
        this.discardRelicChoiceCardId = null;
        this.restoreServerGameState();
        (_a = this
            .bgaPerformAction("actDiscardRelic", { cardId: cardId })) === null || _a === void 0 ? void 0 : _a.then(function () { return document.getElementById("relics").classList.remove("expanded"); });
    };
    dicepyramid.prototype.setDiceValues = function (dice, animatedDiceIds, effect) {
        var _this = this;
        if (effect === void 0) { effect = "rollOutPauseAndBack"; }
        var updatedDiceById = new Map(this.toDiceArray(dice).map(function (die) { return [die.id, die]; }));
        var managedDice = this.getDice();
        managedDice.forEach(function (die) { return Object.assign(die, updatedDiceById.get(die.id)); });
        var diceToRoll = animatedDiceIds == null ? managedDice : managedDice.filter(function (die) { return animatedDiceIds.includes(die.id); });
        var duration = [800, 1200];
        var animationDuration = effect === "rollOutPauseAndBack" ? (duration[1] * 5) / 3 : duration[1];
        var rollVersion = ++this.diceRollVersion;
        var rollingDieElements = diceToRoll.map(function (die) { return _this.diceManager.getDieElement(die); });
        rollingDieElements.forEach(function (element) {
            element.classList.add("bga-dice_rolling-die");
            element.dataset.rollVersion = "".concat(rollVersion);
        });
        this.diceStock.rollDice(diceToRoll, { duration: duration, effect: effect });
        setTimeout(function () {
            rollingDieElements.forEach(function (element) {
                if (element.dataset.rollVersion === "".concat(rollVersion)) {
                    element.classList.remove("bga-dice_rolling-die");
                }
            });
        }, animationDuration);
    };
    dicepyramid.prototype.getSelectedDice = function () {
        return this.diceStock.getSelection();
    };
    dicepyramid.prototype.getDice = function () {
        return this.diceStock.getDice();
    };
    dicepyramid.prototype.clearSelectedDice = function (silent) {
        if (silent === void 0) { silent = false; }
        this.diceStock.unselectAll(silent);
    };
    dicepyramid.prototype.disableDiceSelection = function () {
        if (this.isSpectator)
            return;
        this.diceStock.setSelectionMode("none");
    };
    dicepyramid.prototype.setDiceSelectable = function (options, onSelectionChanged) {
        var _this = this;
        var selectableDice = this.getDice().filter(function (die) { return options.ids == null || options.ids.includes(die.id); });
        this.diceStock.setSelectionMode(options.count === 1 ? "single" : "multiple", selectableDice);
        this.diceStock.onSelectionChange = function (selection, lastChange) {
            if (options.count != null && selection.length > options.count) {
                _this.diceStock.unselectDie(lastChange, true);
                onSelectionChanged === null || onSelectionChanged === void 0 ? void 0 : onSelectionChanged(_this.getSelectedDice());
                return;
            }
            onSelectionChanged === null || onSelectionChanged === void 0 ? void 0 : onSelectionChanged(selection);
        };
        if (options.count === 5) {
            selectableDice.forEach(function (die) { return _this.diceStock.selectDie(die, true); });
            onSelectionChanged === null || onSelectionChanged === void 0 ? void 0 : onSelectionChanged(this.getSelectedDice());
        }
    };
    dicepyramid.prototype.toDiceArray = function (dice) {
        return Object.values(dice).map(function (die) { return (__assign(__assign({}, die), { face: die.value })); });
    };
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
    dicepyramid.prototype.setupNotifications = function () {
        console.log("notifications subscriptions setup");
        dojo.subscribe("pyramidSetup", this, "notif_pyramidSetup");
        dojo.subscribe("reRoll", this, "notif_reRoll");
        dojo.subscribe("initialRoll", this, "notif_initialRoll");
        dojo.subscribe("takeRoom", this, "notif_takeRoom");
        dojo.subscribe("playRelic", this, "notif_playRelic");
        dojo.subscribe("playPowerRelic", this, "notif_playPowerRelic");
        dojo.subscribe("playingRelic", this, "notif_playingRelic");
        dojo.subscribe("cancelPlayingRelic", this, "notif_cancelPlayingRelic");
        dojo.subscribe("discardRelic", this, "notif_discardRelic");
    };
    dicepyramid.prototype.notif_pyramidSetup = function (e) {
        console.log("notif_pyramidSetup", e);
        this.pyramidStock.addCards(e.args.cards);
    };
    dicepyramid.prototype.notif_initialRoll = function (e) {
        console.log("notif_initialRoll", e);
        this.notif_reRoll(e);
    };
    dicepyramid.prototype.notif_reRoll = function (e) {
        var _a, _b;
        console.log("notif_reRoll", e);
        this.clearSelectedDice();
        this.setDiceValues(e.args.dice, e.args.rolledDiceIds);
        this.takeablePyramidCards = (_a = e.args.takeableCards) !== null && _a !== void 0 ? _a : [];
        this.pyramidStock.setSelectableCards(e.args.takeableCards);
        var btn = document.getElementById("btnRerollSelectedDice");
        if (btn) {
            btn.innerText = dojo.string.substitute(_("Re-roll (${rerolls_remaining} roll(s) left)"), {
                rerolls_remaining: e.args.rerolls,
            });
        }
        if (!e.args.rerolls) {
            this.disableDiceSelection();
        }
        this.enableDefeatButton(!e.args.rerolls && this.relicStock.getCards().length == 0 && !((_b = e.args.takeableCards) === null || _b === void 0 ? void 0 : _b.length));
    };
    dicepyramid.prototype.notif_takeRoom = function (e) {
        console.log("notif_takeRoom", e);
        this.relicStock.addCard(e.args.card);
        for (var _i = 0, _a = e.args.flippedCards; _i < _a.length; _i++) {
            var card = _a[_i];
            this.pyramidStock.setCardVisible(card, true);
        }
    };
    dicepyramid.prototype.notif_playRelic = function (e) {
        console.log("notif_playRelic", e);
        if (e.args.dice) {
            this.clearSelectedDice();
            this.setDiceValues(e.args.dice, e.args.affectedDiceIds, e.args.diceAction === "reroll" ? "rollOutPauseAndBack" : "turn");
        }
        if (e.args.takeableCards) {
            this.takeablePyramidCards = e.args.takeableCards;
            this.pyramidStock.setSelectableCards(e.args.takeableCards);
        }
        if (e.args.relicCard) {
            try {
                if (e.args.powerRelic) {
                    this.relicStock.addCard(e.args.relicCard);
                }
                else {
                    // document
                    //   .getElementById("table")
                    //   .appendChild(document.getElementById("relic-card-commands"));
                    this.discardStock.addCard(e.args.relicCard);
                }
            }
            catch (_a) {
                /* ignore errors here */
            }
        }
    };
    dicepyramid.prototype.notif_playPowerRelic = function (e) {
        console.log("notif_playPowerRelic", e);
        e.args.powerRelic = true;
        this.notif_playRelic(e);
    };
    dicepyramid.prototype.notif_discardRelic = function (e) {
        console.log("notif_discardRelic", e);
        try {
            this.discardStock.addCard(e.args.relicCard);
        }
        catch (_a) {
            /* ignore errors here */
        }
    };
    dicepyramid.prototype.notif_playingRelic = function (e) {
        console.log("notif_playingRelic", e);
        this.playingRelicStock.addCard(e.args.relicCard);
    };
    dicepyramid.prototype.notif_cancelPlayingRelic = function (e) {
        console.log("notif_cancelPlayingRelic", e);
        this.relicStock.addCard(e.args.relicCard);
    };
    return dicepyramid;
}());
