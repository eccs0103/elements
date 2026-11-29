"use strict";

import "adaptive-extender/web";
import { type CSSProperties, type PointerEvent, type ReactElement, type RefObject, useEffect, useReducer, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { type Element } from "../models/elements.js";
import { type Simulation } from "../services/simulation.js";
import { type Cell, type Crosshair } from "./crosshair.js";
import { Press } from "./press.js";

const { body } = document;

//#region Tray
interface CardStyle extends CSSProperties {
	"--color": string;
}

interface HandStyle extends CSSProperties {
	"--charge": string;
}

export interface TrayProps {
	simulation: Simulation;
	crosshair: Crosshair;
	ready: boolean;
	onPeek(element: Element | null): void;
}

export function Tray({ simulation, crosshair, ready, onPeek }: TrayProps): ReactElement {
	const [, refresh] = useReducer((version: number) => version + 1, 0);
	const [color, setColor] = useState<string | null>(null);
	const [name, setName] = useState<string>(String.empty);
	const refGhost: RefObject<HTMLSpanElement | null> = useRef(null);
	const refSlot: RefObject<number | null> = useRef(null);
	const refPress: RefObject<Press | null> = useRef(null);
	const refTarget: RefObject<Cell | null> = useRef(null);
	const { cards, charge } = simulation.status;

	useEffect(() => {
		const update = (event: Event): void => refresh();
		simulation.addEventListener("update", update);
		refresh();
		return () => simulation.removeEventListener("update", update);
	}, [simulation]);

	const settle = (): void => {
		const press = refPress.current;
		if (press === null) return;
		press.disarm();
		refPress.current = null;
		onPeek(null);
	};

	const target = (cell: Cell | null): void => {
		if (cell === refTarget.current) return;
		refTarget.current = cell;
		const { size } = crosshair;
		simulation.aim(cell === null || size === null ? null : cell.index(size));
	};

	const follow = (event: PointerEvent<HTMLSpanElement>): void => {
		if (refPress.current?.strays(event.nativeEvent) === true) settle();
		const spanGhost = refGhost.current;
		if (refSlot.current === null || spanGhost === null) return;
		const { style } = spanGhost;
		style.setProperty("--x", `${event.clientX}px`);
		style.setProperty("--y", `${event.clientY}px`);
		target(crosshair.aim(event.nativeEvent));
	};

	const grab = (event: PointerEvent<HTMLSpanElement>, slot: number): void => {
		settle();
		const card = cards[slot];
		const press = refPress.current = new Press(event.currentTarget, event.nativeEvent, slot, card);
		press.arm(onPeek.bind(null, card));
		if (simulation.status.charge < 1) return;
		event.currentTarget.setPointerCapture(event.pointerId);
		refSlot.current = slot;
		setColor(card.color.toString());
		setName(card.name);
		simulation.preview(ready);
		follow(event);
	};

	const cancel = (): void => {
		settle();
		if (refSlot.current === null) return;
		refSlot.current = null;
		setColor(null);
		crosshair.hide();
		target(null);
		simulation.preview(false);
	};

	const release = (event: PointerEvent<HTMLSpanElement>): void => {
		settle();
		const slot = refSlot.current;
		if (slot === null) return;
		const cell = crosshair.cell(event.nativeEvent);
		cancel();
		if (cell === null || !ready) return;
		simulation.drop(slot, cell.x, cell.y);
		simulation.launch();
	};

	const hand: HandStyle = { "--charge": `${charge}` };
	const ghost: CardStyle | undefined = color === null ? undefined : { "--color": color };
	const refused = !ready || simulation.reach === false;
	return (
		<>
			<div id="hand" className="flex" style={hand}>
				{cards.map((card, slot) => {
					const style: CardStyle = { "--color": card.color.toString() };
					return <span key={slot} className="card rounded" title={card.name} style={style} onPointerDown={event => grab(event, slot)} onPointerMove={follow} onPointerUp={release} onPointerCancel={event => cancel()} onLostPointerCapture={event => cancel()} onContextMenu={event => event.preventDefault()}></span>;
				})}
			</div>
			{createPortal(<span ref={refGhost} className={`ghost rounded${refused ? " disabled" : String.empty}`} hidden={color === null} style={ghost}>
				<span className="name layer rounded with-padding small-padding font-smaller-2">{name}</span>
			</span>, body)}
		</>
	);
}
//#endregion
