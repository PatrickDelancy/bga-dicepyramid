type DiceSelectionMode = "none" | "single" | "multiple";
type DiceRollEffect = "rollIn" | "rollOutPauseAndBack" | "turn" | "none";

interface DiceManagerSettings<T> {
  animationManager: BgaAnimations.Manager;
  type?: string;
  getId?: (die: T) => string | number;
  getDieFace?: (die: T) => number;
  size?: number;
  borderRadius?: number;
}

declare class DiceManager<T> {
  constructor(settings: DiceManagerSettings<T>);
  getDieElement(die: T): HTMLElement;
}

declare class DiceStock<T> {
  onSelectionChange?: (selection: T[], lastChange: T | null) => void;
  addDice(dice: T[], settings?: object, shift?: number | boolean): Promise<boolean>;
  getDice(): T[];
  getSelection(): T[];
  rollDice(dice: T[], settings?: { duration: number | number[]; effect?: DiceRollEffect }): void;
  setSelectionMode(selectionMode: DiceSelectionMode, selectableDice?: T[]): void;
  selectDie(die: T, silent?: boolean): void;
  unselectDie(die: T, silent?: boolean): void;
  unselectAll(silent?: boolean): void;
}

declare class SlotDiceStock<T> extends DiceStock<T> {
  constructor(
    manager: DiceManager<T>,
    element: HTMLElement,
    settings: { slotsIds: (number | string)[]; slotClasses?: string[]; mapDieToSlot?: (die: T) => number | string }
  );
}

declare const BgaDice: {
  Manager: typeof DiceManager;
  SlotStock: typeof SlotDiceStock;
};