var jstpl_CardHelpDialog = function (card, cardInfo) { return "\n  <div class=\"card-help\">\n    <!-- <div class=\"card-help-header\">".concat(_(cardInfo.name), "</div> -->\n    <div class=\"card-help-content\">\n        <div class=\"room\">\n            <div class=\"image\" style=\"background-position: ").concat(((card.type - 1) * 100) / 15, "% ").concat(((card.type - 1) * 2 * 100) / 1, "%;\"></div>\n            <div class=\"text\">\n                <div class=\"card-name\">").concat(_(cardInfo.room.name), "</div>\n                <div class=\"card-effect\">").concat(_(cardInfo.room.text), "</div>\n            </div>\n        </div>\n        <div class=\"relic\">\n            <div class=\"image\" style=\"background-position: ").concat(((card.type - 1) * 100) / 15, "% ").concat((((card.type - 1) * 2 + 1) * 100) / 1, "%;\"></div>\n            <div class=\"text\">\n                <div class=\"card-name\">").concat(_(cardInfo.relic.name), "</div>\n                <div class=\"card-effect\">").concat(_(cardInfo.relic.text), "</div>\n            </div>\n        </div>\n    </div>\n  </div>"); };
define([
    "dojo", "dojo/_base/declare",
    "ebg/core/gamegui",
    "ebg/counter",
    "ebg/stock",
    getLibUrl("bga-animations", "1.x"),
    getLibUrl("bga-cards", "1.x")
], function (dojo, declare, gamegui, counter, stock, BgaAnimations, BgaCards) {
    window.BgaAnimations = BgaAnimations;
    window.BgaCards = BgaCards;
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
var dicepyramid = /** @class */ (function () {
    function dicepyramid() {
        var _this = this;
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
        document.getElementById("game_play_area").insertAdjacentHTML("afterbegin", "\n      <span id=\"discard\"></span>\n      <div id=\"table\">\n        <div id=\"pyramid\" class=\"pyramid\">\n          <div id=\"pyramid-stock\" class=\"pyramid-stock\"></div>\n        </div>\n        <div id=\"dice-box\" class=\"dice-box\">\n          <div id=\"dice-box-header\" class=\"dice-box-header\"></div>\n          <div id=\"dice\" class=\"dice\">\n            <div data-slot-id=\"0\" class=\"slot dice-slot\"></div>\n            <div data-slot-id=\"1\" class=\"slot dice-slot\"></div>\n            <div data-slot-id=\"2\" class=\"slot dice-slot\"></div>\n            <div data-slot-id=\"3\" class=\"slot dice-slot\"></div>\n            <div data-slot-id=\"4\" class=\"slot dice-slot\"></div>\n          </div>\n          <div id=\"dice-box-commands\" class=\"dice-box-commands\"></div>\n          <div id=\"playing-relic\" class=\"playing-relic\"></div>\n        </div>\n        <div id=\"relics\" class=\"relics\">\n          <div id=\"relic-header\" class=\"relic-header\">".concat(gamedatas.powerRelics ? _("Power Relics") : _("Relics"), "<i class=\"fa6-solid fa6-magnifying-glass magnifying-glass\"></i><i id=\"pin-relic-header\" class=\"fa6-solid fa6-thumbtack pin\"></i></div>\n          <div id=\"relic-stock\" class=\"relic-stock\"></div>\n        </div>\n        <a href=\"#dice-box\" id=\"scroll-to-dice\" onclick=\"document.getElementById('dice-box').scrollIntoView({behavior:'smooth',block:'center'}); event?.preventDefault(); event?.stopPropagation();\"><i class=\"fa6-solid fa6-dice\"></i><i class=\"fa6-solid fa6-arrow-down\"></i></a>\n        <div id=\"pyramid-card-commands\" class=\"card-commands\"></div>\n        <div id=\"relic-card-commands\" class=\"card-commands\"></div>\n      </div>"));
        this.discardStock = new BgaCards.VoidStock(this.cardManager, document.getElementById("discard"));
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
            this.setDiceValues(gamedatas.dice);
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
        console.log("Entering state: " + stateName, e);
        // if ((this as any).isCurrentPlayerActive() == false || this.isReadOnly()) {
        //   console.log("Current player not active.");
        //   return;
        // }
        switch (stateName) {
            case "playerDiscardRelic":
            case "playerBeforeInitialRoll":
                document.querySelectorAll(".bga-cards_card.used").forEach(function (el) { return el.classList.remove("used"); });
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
                this.pyramidStock.setSelectionMode("none");
                this.relicStock.setSelectionMode("none");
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
        var _a;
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
                        var dice = _this.getDice();
                        dice.forEach(function (d) { var _a; return (_a = _this.getDiceElement(d.id)) === null || _a === void 0 ? void 0 : _a.classList.add("rerolling"); });
                        setTimeout(function () {
                            _this.bgaPerformAction("actPlayInitialRoll", {});
                        }, 500);
                    }, {
                        id: "btnPlayInitialRoll",
                        color: "primary",
                        classes: "attention delayed-start",
                        destination: document.getElementById("dice-box-commands"),
                    });
                    break;
                }
                case "playerTurn": {
                    this.statusBar.addActionButton(_("End Game (defeat)"), function () {
                        _this.bgaPerformAction("actGiveUp", {});
                    }, {
                        id: "btnGiveUp",
                        color: "alert",
                        classes: "disabled",
                    });
                    this.enableDefeatButton(!args.rerolls && this.relicStock.getCards().length == 0 && !((_a = args.takeableCards) === null || _a === void 0 ? void 0 : _a.length));
                    // Dice
                    if (args.rerolls) {
                        document.getElementById("dice-box").dataset["action"] = "reroll";
                        this.setDiceSelectable({}, function (selectedDice) {
                            document.getElementById("btnRerollSelectedDice").classList.toggle("disabled", selectedDice.length === 0);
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
                        if (diceBoxCmd_1.classList.contains("submitting"))
                            return;
                        diceBoxCmd_1.classList.add("submitting");
                        var selectedDice = _this.getSelectedDice();
                        selectedDice.forEach(function (d) { var _a; return (_a = _this.getDiceElement(d.id)) === null || _a === void 0 ? void 0 : _a.classList.add("rerolling"); });
                        console.log("Rerolling ", selectedDice);
                        setTimeout(function () {
                            var _a;
                            var idsString = selectedDice.map(function (d) { return d.id; }).join(",");
                            console.log("Rerolling ", selectedDice, idsString);
                            (_a = _this
                                .bgaPerformAction("actRerollDice", {
                                diceIds: idsString,
                            })) === null || _a === void 0 ? void 0 : _a.then(function () { return diceBoxCmd_1.classList.remove("submitting"); });
                        }, 500);
                    }, {
                        id: "btnRerollSelectedDice",
                        color: "primary",
                        classes: "disabled",
                        destination: diceBoxCmd_1,
                    });
                    // Pyramid
                    this.pyramidStock.setSelectionMode("single", args.takeableCards);
                    this.pyramidStock.onSelectionChange = function (selection) {
                        document.getElementById("btnTakeRoom").classList.toggle("disabled", !selection.length);
                        if (selection.length > 0) {
                            _this.cardManager
                                .getCardElement(selection[0])
                                .appendChild(document.getElementById("pyramid-card-commands"));
                            deselectDice();
                            deselectRelicCards();
                        }
                        else {
                            document.getElementById("table").appendChild(document.getElementById("pyramid-card-commands"));
                        }
                    };
                    // Relics
                    this.relicStock.setSelectionMode("single");
                    this.relicStock.onSelectionChange = function (selection) {
                        if (selection.length > 0) {
                            _this.cardManager.getCardElement(selection[0]).appendChild(document.getElementById("relic-card-commands"));
                            deselectDice();
                            deselectPyramidCards();
                        }
                        else {
                            document.getElementById("table").appendChild(document.getElementById("relic-card-commands"));
                        }
                    };
                    // Pyramid Button
                    this.statusBar.addActionButton(_("Complete Room"), function () {
                        var selectedCard = _this.pyramidStock.getSelection()[0];
                        _this.bgaPerformAction("actTakeRoom", {
                            cardId: selectedCard.id,
                        });
                    }, {
                        id: "btnTakeRoom",
                        color: "primary",
                        classes: "",
                        destination: document.getElementById("pyramid-card-commands"),
                    });
                    // Relic Buttons
                    this.statusBar.addActionButton(_("Used"), function () { }, {
                        id: "btnUsed",
                        color: "gray",
                        classes: "disabled",
                        destination: document.getElementById("relic-card-commands"),
                    });
                    this.statusBar.addActionButton(_("Use Relic"), function () {
                        var _a;
                        var selectedCard = _this.relicStock.getSelection()[0];
                        (_a = _this
                            .bgaPerformAction("actPlayRelic", {
                            cardId: selectedCard.id,
                        })) === null || _a === void 0 ? void 0 : _a.then(function () { return document.getElementById("relics").classList.remove("expanded"); });
                    }, {
                        id: "btnUseRelic",
                        color: "primary",
                        classes: "",
                        destination: document.getElementById("relic-card-commands"),
                    });
                    this.statusBar.addActionButton(_("Discard for new turn"), function () {
                        var _a;
                        var selectedCard = _this.relicStock.getSelection()[0];
                        (_a = _this
                            .bgaPerformAction("actTurnDiscardRelic", {
                            cardId: selectedCard.id,
                        })) === null || _a === void 0 ? void 0 : _a.then(function () { return document.getElementById("relics").classList.remove("expanded"); });
                    }, {
                        id: "btnDiscardRelicForNewTurn",
                        color: "primary",
                        classes: "",
                        destination: document.getElementById("relic-card-commands"),
                    });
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
                            selectedDice.forEach(function (d) { var _a; return (_a = _this.getDiceElement(d.id)) === null || _a === void 0 ? void 0 : _a.classList.add("rerolling"); });
                            setTimeout(function () {
                                return _this.bgaPerformAction("actPlayRelicOnDice", {
                                    diceIds: selectedDice.map(function (d) { return d.id; }).join(","),
                                    actionName: "turnup",
                                });
                            }, 500);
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
                            selectedDice.forEach(function (d) { var _a; return (_a = _this.getDiceElement(d.id)) === null || _a === void 0 ? void 0 : _a.classList.add("rerolling"); });
                            setTimeout(function () {
                                return _this.bgaPerformAction("actPlayRelicOnDice", {
                                    diceIds: selectedDice.map(function (d) { return d.id; }).join(","),
                                    actionName: "turndown",
                                });
                            }, 500);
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
                            selectedDice.forEach(function (d) { var _a; return (_a = _this.getDiceElement(d.id)) === null || _a === void 0 ? void 0 : _a.classList.add("rerolling"); });
                            setTimeout(function () {
                                return _this.bgaPerformAction("actPlayRelicOnDice", {
                                    diceIds: selectedDice.map(function (d) { return d.id; }).join(","),
                                    actionName: args.actionName,
                                });
                            }, 500);
                        }, {
                            id: "btnPlayRelicOnDice",
                            color: "primary",
                            classes: "disabled btn-play-relic-on-dice",
                            destination: document.getElementById("dice-box-commands"),
                        });
                    }
                    break;
                }
                case "playerDiscardRelic": {
                    document.getElementById("relics").classList.add("expanded");
                    // Relic Button
                    this.statusBar.addActionButton(_("Discard"), function () {
                        var _a;
                        var selectedCard = _this.relicStock.getSelection()[0];
                        (_a = _this
                            .bgaPerformAction("actDiscardRelic", {
                            cardId: selectedCard.id,
                        })) === null || _a === void 0 ? void 0 : _a.then(function () { return document.getElementById("relics").classList.remove("expanded"); });
                    }, {
                        id: "btnDiscardRelic",
                        color: "primary",
                        classes: "",
                        destination: document.getElementById("relic-card-commands"),
                    });
                    // Relics
                    this.relicStock.setSelectionMode("single");
                    this.relicStock.onSelectionChange = function (selection) {
                        if (selection.length > 0) {
                            _this.cardManager.getCardElement(selection[0]).appendChild(document.getElementById("relic-card-commands"));
                            deselectDice();
                            deselectPyramidCards();
                        }
                        else {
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
    dicepyramid.prototype.setDiceValues = function (dice) {
        var _a, _b;
        var _loop_1 = function (i) {
            var slot = document.querySelector("#dice-box [data-slot-id=\"".concat(i, "\"]"));
            var val = Number(slot.getAttribute("data-die-value"));
            if (val != dice[i].value) {
                if (slot.classList.contains("rerolling")) {
                    slot.classList.remove("rerolling");
                    slot.setAttribute("data-die-value", ((_b = (_a = dice[i]) === null || _a === void 0 ? void 0 : _a.value) === null || _b === void 0 ? void 0 : _b.toString()) || "0");
                }
                else {
                    slot.classList.add("roll-result");
                    setTimeout(function () { var _a, _b; return slot.setAttribute("data-die-value", ((_b = (_a = dice[i]) === null || _a === void 0 ? void 0 : _a.value) === null || _b === void 0 ? void 0 : _b.toString()) || "0"); }, 500);
                    setTimeout(function () { return slot.classList.remove("roll-result"); }, 1000);
                }
            }
            if (slot.classList.contains("rerolling")) {
                slot.classList.remove("rerolling");
            }
        };
        for (var i = 0; i < 5; i++) {
            _loop_1(i);
        }
    };
    dicepyramid.prototype.getSelectedDice = function () {
        return Array.from(document.querySelectorAll("#dice-box .slot.selected")).map(function (el) { return ({
            id: Number(el.getAttribute("data-slot-id")),
            value: Number(el.getAttribute("data-die-value")),
        }); });
    };
    dicepyramid.prototype.getDice = function () {
        return Array.from(document.querySelectorAll("#dice-box .slot")).map(function (el) { return ({
            id: Number(el.dataset.slotId),
            value: Number(el.dataset.dieValue),
        }); });
    };
    dicepyramid.prototype.getDiceElement = function (dieId) {
        return document.querySelector("#dice-box .slot[data-slot-id=\"".concat(dieId, "\"]"));
    };
    dicepyramid.prototype.clearSelectedDice = function (silent) {
        if (silent === void 0) { silent = false; }
        Array.from(document.querySelectorAll("#dice-box .slot.selected")).forEach(function (el) {
            return silent ? el.classList.remove("selected") : el.click();
        });
    };
    dicepyramid.prototype.disableDiceSelection = function () {
        if (this.isSpectator)
            return;
        document.querySelectorAll("#dice-box .dice-slot").forEach(function (el) {
            el.classList.remove("selectable");
            el.classList.remove("selected");
            el.classList.add("disabled");
        });
    };
    dicepyramid.prototype.setDiceSelectable = function (options, onSelectionChanged) {
        var _this = this;
        if (options.ids == null)
            options.ids = [0, 1, 2, 3, 4];
        var setSelectable = function (el, selectable) {
            if (selectable === void 0) { selectable = true; }
            el.classList.toggle("selectable", selectable);
            el.classList.toggle("disabled", !selectable);
        };
        var setDefaultSelectable = function (deselectAll) {
            if (deselectAll === void 0) { deselectAll = false; }
            for (var i = 0; i < 5; i++) {
                var slot = document.querySelector("#dice-box [data-slot-id=\"".concat(i, "\"]"));
                setSelectable(slot, options.ids.includes(i));
                deselectAll && slot.classList.toggle("selected", options.count == 5);
            }
        };
        setDefaultSelectable(true);
        document.querySelector("#dice-box").onclick = function (e) {
            var slot = e.target.closest(".slot");
            if (slot === null || slot === void 0 ? void 0 : slot.classList.contains("selectable")) {
                if (options.count == 1) {
                    if (!slot.classList.contains("selected")) {
                        document.querySelectorAll("#dice-box .slot.selected").forEach(function (el) { return el.classList.remove("selected"); });
                    }
                }
                slot.classList.toggle("selected");
                var selectedDice = _this.getSelectedDice();
                if (options.count > 1 && selectedDice.length >= options.count) {
                    document.querySelectorAll("#dice-box .slot:not(.selected)").forEach(function (el) { return setSelectable(el, false); });
                }
                else {
                    setDefaultSelectable();
                }
                onSelectionChanged === null || onSelectionChanged === void 0 ? void 0 : onSelectionChanged(_this.getSelectedDice());
            }
        };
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
          
          Note: game notification names correspond to "notifyAllPlayers" and "notifyPlayer" calls in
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
        var _a;
        console.log("notif_reRoll", e);
        this.clearSelectedDice();
        this.setDiceValues(e.args.dice);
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
        this.enableDefeatButton(!e.args.rerolls && this.relicStock.getCards().length == 0 && !((_a = e.args.takeableCards) === null || _a === void 0 ? void 0 : _a.length));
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
            this.setDiceValues(e.args.dice);
        }
        if (e.args.takeableCards) {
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
