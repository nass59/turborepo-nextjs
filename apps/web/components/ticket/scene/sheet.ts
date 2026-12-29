import { CanvasTexture, SRGBColorSpace } from "three";
import type { Ticket } from "@/lib/tickets";
import { clamp, mix } from "../../archipelago/terrain";

// What is printed on the paper, drawn in 2D and then laid on the 3D sheet.

/** The sheet in the scene's own unit. What lies right of `CUT` is the stub; the middle of the sheet is 0. */
export const WIDTH = 5;
export const HEIGHT = 2.15;
export const CUT = 1.25;

/** The same, in the picture's pixels. */
const WIDE = 2400;
const TALL = Math.round((WIDE * HEIGHT) / WIDTH);
const CUT_AT = ((CUT + WIDTH / 2) / WIDTH) * WIDE;

const MARGIN = 66;
const PLANE =
	"M-52-5H22Q46-5 52 0 46 5 22 5H-52L-58 0zM-4-46H10L14 0 10 46H-4L-10 0zM-54-19H-45L-40 0-45 19H-54L-57 0zM16-30H20V-12H16zM16 12H20V30H16z";

export type Inks = {
	paper: string;
	stamp: string;
	ink: string;
	/** The names of the two fonts, as in CSS. */
	print: string;
	typed: string;
};

type Words = {
	x: number;
	y: number;
	font: string;
	color: string;
	align?: CanvasTextAlign;
	/** Between letters, in pixels. */
	spacing?: number;
};

/** One side of the paper. `texture` shows what `pen` draws, once it is told to. */
export function createSheet() {
	const canvas = document.createElement("canvas");
	canvas.width = WIDE;
	canvas.height = TALL;
	const pen = canvas.getContext("2d");

	if (!pen) {
		throw new Error("this browser can't draw in 2D");
	}

	const texture = new CanvasTexture(canvas);
	texture.colorSpace = SRGBColorSpace;
	texture.anisotropy = 8;

	return { pen, texture };
}

export type Sheet = ReturnType<typeof createSheet>;

/** The print as it is now, on a picture of its own: the sheet is printed again for the next ticket. */
export function copyPrint({ pen }: Sheet) {
	const copy = document.createElement("canvas");
	copy.width = WIDE / 2;
	copy.height = TALL / 2;
	copy.getContext("2d")?.drawImage(pen.canvas, 0, 0, copy.width, copy.height);
	const texture = new CanvasTexture(copy);
	texture.colorSpace = SRGBColorSpace;

	return texture;
}

function write(pen: CanvasRenderingContext2D, text: string, words: Words) {
	const { x, y, font, color, align = "left", spacing = 0 } = words;
	pen.font = font;
	pen.fillStyle = color;
	pen.textAlign = align;
	pen.letterSpacing = `${spacing}px`;
	pen.fillText(text, x, y);
}

/** The fine wavy lines that make a ticket hard to copy. */
function drawWaves(pen: CanvasRenderingContext2D, top: number, color: string) {
	const lines = 46;
	pen.save();
	pen.beginPath();
	pen.rect(0, top, WIDE, TALL - top);
	pen.clip();
	pen.globalAlpha = 0.3;
	pen.strokeStyle = color;
	pen.lineWidth = 1.6;

	for (let line = 0; line < lines; line++) {
		pen.beginPath();

		for (let x = 0; x <= WIDE; x += 8) {
			const along = x / 260;
			const wave =
				Math.sin(along * 2.1 + line * 0.16) * 60 + Math.sin(along * 5.3 - line * 0.09) * 24;
			pen.lineTo(x, mix(top, TALL, (line + 0.5) / lines) + wave);
		}

		pen.stroke();
	}

	pen.restore();
}

function punch(pen: CanvasRenderingContext2D, x: number, y: number, radius: number) {
	pen.beginPath();
	pen.arc(x, y, radius, 0, Math.PI * 2);
	pen.fill();
}

/** Cuts the paper: its two ends, and the holes along which the stub tears. */
function cutEdges(pen: CanvasRenderingContext2D) {
	pen.save();
	pen.globalCompositeOperation = "destination-out";

	for (let y = 34; y < TALL; y += 48) {
		punch(pen, 0, y, 12);
		punch(pen, WIDE, y, 12);
	}

	for (let y = 14; y < TALL; y += 27) {
		punch(pen, CUT_AT, y, 6.5);
	}

	punch(pen, CUT_AT, 0, 34);
	punch(pen, CUT_AT, TALL, 34);
	pen.restore();
}

function clear(pen: CanvasRenderingContext2D, paper: string) {
	pen.clearRect(0, 0, WIDE, TALL);
	pen.fillStyle = paper;
	pen.fillRect(0, 0, WIDE, TALL);
}

function printPlane(pen: CanvasRenderingContext2D, x: number, y: number, color: string) {
	pen.save();
	pen.translate(x, y);
	pen.scale(1.5, 1.5);
	pen.fillStyle = color;
	pen.fill(new Path2D(PLANE));
	pen.restore();
}

/** The framed row of what was filled in. `large` keeps the three that matter, bigger. */
function printCells(pen: CanvasRenderingContext2D, ticket: Ticket, inks: Inks, large: boolean) {
	const wide = CUT_AT - MARGIN * 2;
	const all = [
		{ label: "Passenger", value: ticket.passenger, share: 0.36 },
		{ label: "Flight", value: ticket.flight, share: 0.17 },
		{ label: "Date", value: ticket.date, share: 0.19 },
		{ label: "Minutes", value: String(ticket.minutes), share: 0.14 },
		{ label: "Seat", value: ticket.seat, share: 0.14 },
	];
	const few = [
		{ label: "Passenger", value: ticket.passenger, share: 0.5 },
		{ label: "Date", value: ticket.date, share: 0.32 },
		{ label: "Seat", value: ticket.seat, share: 0.18 },
	];
	const cells = large ? few : all;
	const look = large
		? { height: 330, label: 64, labelAt: 82, value: 110, small: 76, valueAt: 230 }
		: { height: 210, label: 32, labelAt: 46, value: 66, small: 48, valueAt: 152 };
	const top = 660;
	let x = MARGIN;
	pen.strokeStyle = inks.stamp;
	pen.lineWidth = large ? 8 : 5;
	pen.strokeRect(MARGIN, top, wide, look.height);

	for (const { label, value, share } of cells) {
		if (x > MARGIN) {
			pen.beginPath();
			pen.moveTo(x, top);
			pen.lineTo(x, top + look.height);
			pen.stroke();
		}

		const size = value.length > 12 ? look.small : look.value;
		write(pen, label, {
			x: x + 24,
			y: top + look.labelAt,
			font: `400 ${look.label}px ${inks.print}`,
			color: inks.ink,
		});
		write(pen, value.toUpperCase(), {
			x: x + 24,
			y: top + look.valueAt,
			font: `700 ${size}px ${inks.typed}`,
			color: inks.ink,
		});
		x += wide * share;
	}
}

/** Bars that follow from the Flight's number. No machine reads them. */
function printBarcode(pen: CanvasRenderingContext2D, flight: string, { ink }: Inks, top: number) {
	const seed = flight.charCodeAt(3);
	let x = CUT_AT + 60;
	pen.fillStyle = ink;

	for (let bar = 0; x < WIDE - 80; bar++) {
		const width = 5 + ((bar * 7 + seed * bar) % 5) * 5;

		if (bar % 2 === 0) {
			pen.fillRect(x, top, width, 960 - top);
		}

		x += width;
	}
}

function printStub(pen: CanvasRenderingContext2D, ticket: Ticket, inks: Inks, large: boolean) {
	const [size, line] = large ? [88, 104] : [56, 82];
	const typed = { x: CUT_AT + 60, font: `700 ${size}px ${inks.typed}`, color: inks.ink };
	write(pen, "Stub", {
		x: CUT_AT + 60,
		y: 106,
		font: `400 44px ${inks.print}`,
		color: inks.paper,
	});
	write(pen, ticket.to.code, {
		x: CUT_AT + 52,
		y: 420,
		font: `700 230px ${inks.print}`,
		color: inks.stamp,
		spacing: -14,
	});
	write(pen, `FROM ${ticket.from.code}`, { ...typed, y: 530 });
	write(pen, ticket.flight, { ...typed, y: 530 + line });
	write(pen, `SEAT ${ticket.seat}`, { ...typed, y: 530 + line * 2 });
	printBarcode(pen, ticket.flight, inks, large ? 800 : 770);
}

/** `large` is for a phone, where the paper is small: bigger words, and fewer. The page itself says the rest. */
export function printFront({ pen, texture }: Sheet, ticket: Ticket, inks: Inks, large: boolean) {
	const { paper, stamp, ink, print, typed } = inks;
	const code = { y: 560, font: `700 370px ${print}`, color: stamp, spacing: -22 };
	clear(pen, paper);
	drawWaves(pen, 190, stamp);
	pen.fillStyle = stamp;
	pen.fillRect(0, 0, WIDE, 168);
	write(pen, "NEXT AIRLINES", {
		x: 70,
		y: 116,
		font: `700 88px ${print}`,
		color: paper,
		spacing: -3,
	});
	write(pen, "Passenger ticket", {
		x: CUT_AT - 60,
		y: 106,
		font: `400 44px ${print}`,
		color: paper,
		align: "right",
	});
	write(pen, ticket.from.code, { ...code, x: 60 });
	write(pen, ticket.to.code, { ...code, x: CUT_AT - 70, align: "right" });
	printPlane(pen, CUT_AT / 2 + 4, 432, stamp);
	printCells(pen, ticket, inks, large);

	if (!large) {
		write(pen, `${ticket.from.name} to ${ticket.to.name}`.toUpperCase(), {
			x: 70,
			y: 962,
			font: `700 46px ${typed}`,
			color: ink,
		});
		write(pen, "A preview, not a booking", {
			x: CUT_AT - 66,
			y: 960,
			font: `400 34px ${print}`,
			color: ink,
			align: "right",
		});
	}

	printStub(pen, ticket, inks, large);
	cutEdges(pen);
	texture.needsUpdate = true;
}

/** Cuts a text into lines no wider than `wide`, with the pen's current font. O(n) in words, a few dozen. */
function breakLines(pen: CanvasRenderingContext2D, text: string, wide: number) {
	const lines: string[] = [];
	let line = "";

	for (const word of text.split(" ")) {
		const longer = line ? `${line} ${word}` : word;

		if (line && pen.measureText(longer).width > wide) {
			lines.push(line);
			line = word;
		} else {
			line = longer;
		}
	}

	return [...lines, line];
}

/** What waits at the arrival. `large` is for a phone, as on the front. */
export function printBack({ pen, texture }: Sheet, { to }: Ticket, inks: Inks, large: boolean) {
	const wide = CUT_AT - 140;
	const size = large ? 82 : 60;
	clear(pen, inks.paper);
	drawWaves(pen, 0, inks.stamp);

	pen.letterSpacing = "-12px";
	pen.font = `700 300px ${inks.print}`;
	const nameSize = Math.floor(300 * clamp(wide / pen.measureText(to.name).width));
	write(pen, to.name, {
		x: 64,
		y: 330,
		font: `700 ${nameSize}px ${inks.print}`,
		color: inks.stamp,
		spacing: -12,
	});

	const body = { x: 70, font: `400 ${size}px ${inks.print}`, color: inks.ink, spacing: -1 };
	pen.font = body.font;
	pen.letterSpacing = "-1px";

	for (const [i, line] of breakLines(pen, to.description, wide).entries()) {
		write(pen, line, { ...body, y: 470 + i * size * 1.32 });
	}

	if (!large) {
		for (const [i, highlight] of to.highlights.entries()) {
			write(pen, highlight, {
				x: 70,
				y: 800 + i * 76,
				font: `700 48px ${inks.typed}`,
				color: inks.stamp,
			});
		}
	}

	cutEdges(pen);
	texture.needsUpdate = true;
}
