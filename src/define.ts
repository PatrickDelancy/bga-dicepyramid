define([
    "dojo","dojo/_base/declare",
    "ebg/core/gamegui",
    "ebg/counter",
    "ebg/stock",
    getLibUrl("bga-animations", "1.x"),
    getLibUrl("bga-cards", "1.x")
],
function (dojo, declare, gamegui, counter, stock, BgaAnimations, BgaCards) {
    window.BgaAnimations = BgaAnimations;
    window.BgaCards = BgaCards;
    return declare("bgagame.dicepyramid", ebg.core.gamegui, new dicepyramid());
});