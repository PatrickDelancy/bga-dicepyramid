type CardSelectionMode = "none" | "single" | "multiple";

interface CardManagerSettings<T> {
  animationManager: BgaAnimations.Manager;
  type?: string;
  getId?: (card: T) => string | number;
  setupDiv?: (card: T, element: HTMLDivElement) => void;
  setupFrontDiv?: (card: T, element: HTMLDivElement) => void;
  setupBackDiv?: (card: T, element: HTMLDivElement) => void;
  isCardVisible?: (card: T) => boolean;
  cardWidth: number;
  cardHeight: number;
}

declare class CardManager<T> {
  constructor(settings: CardManagerSettings<T>);
  getCardElement(card: T): HTMLElement;
}

declare class CardStock<T> {
  onSelectionChange?: (selection: T[], lastChange: T | null) => void;
  addCard(card: T, settings?: object): Promise<boolean>;
  addCards(cards: T[], settings?: object, shift?: number | boolean): Promise<boolean>;
  getCards(): T[];
  getSelection(): T[];
  setCardVisible(card: T, visible: boolean, settings?: object): void;
  setSelectionMode(selectionMode: CardSelectionMode, selectableCards?: T[]): void;
  setSelectableCards(selectableCards?: T[]): void;
  selectCard(card: T, silent?: boolean): void;
  unselectAll(silent?: boolean): void;
}

declare class VoidStock<T> extends CardStock<T> {
  constructor(manager: CardManager<T>, element: HTMLElement, settings?: object);
}

declare class LineStock<T> extends CardStock<T> {
  constructor(manager: CardManager<T>, element: HTMLElement, settings?: { direction?: "row" | "column" });
}

declare class SlotStock<T> extends CardStock<T> {
  constructor(
    manager: CardManager<T>,
    element: HTMLElement,
    settings: { slotsIds: (number | string)[]; mapCardToSlot: (card: T) => number | string; slotClasses?: string[]; direction?: "row" | "column" }
  );
}

declare namespace BgaAnimations {
  class Manager {
    constructor(settings: { animationsActive: () => boolean });
  }
}

declare const BgaCards: {
  Manager: typeof CardManager;
  VoidStock: typeof VoidStock;
  LineStock: typeof LineStock;
  SlotStock: typeof SlotStock;
};