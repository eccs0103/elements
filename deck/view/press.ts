"use strict";

import "adaptive-extender/web";

//#region Slots
export class Slots {
	#buttons: (HTMLButtonElement | null)[] = [];

	set(slot: number, button: HTMLButtonElement | null): void {
		this.#buttons[slot] = button;
	}

	find(x: number, y: number): number | null {
		const buttonSlot = document.elementFromPoint(x, y)?.closest("button.slot");
		if (!(buttonSlot instanceof HTMLButtonElement)) return null;
		const slot = this.#buttons.indexOf(buttonSlot);
		return slot < 0 ? null : slot;
	}
}
//#endregion
