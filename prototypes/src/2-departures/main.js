import "./main.css";
import { $, directFrom, ISLANDS, loop, minutes, still } from "../shared/shared.js";

// Everything on this page is a cell: one character, its colour, and the colour of its flap.
const FLAP = "#1c1b19",
	INK = "#f5efdf",
	YELLOW = "#ffc21a",
	QUIET = "#a59e8d";
const PAINT = {
	s: "#1d7fae",
	w: "#39b3c9",
	f: "#eaf6ee",
	y: "#f0cf83",
	g: "#2f8f57",
	l: "#6cbc58",
	r: "#e2492f",
	o: "#ff8a3c",
	c: "#ffc21a",
	p: "#f28fb0",
	b: "#8a5a36",
	k: "#3b3a37",
	v: "#6b4fb3",
};
const LETTERS = " ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789:";

/** 5 by 7 letters, one number a row. */
const BIG = {
	A: "e11vhhh",
	B: "uhhuhhu",
	C: "ehggghe",
	D: "uhhhhhu",
	E: "vggugg v",
	I: "e44444e",
	L: "ggggggv",
	M: "hrllhhh",
	N: "hhplj hh",
	O: "ehhhhhe",
	P: "uhhuggg",
	R: "uhhukih",
	S: "fgge11u",
	T: "v444444",
	V: "hhhhha4",
	X: "hha4ahh",
	Y: "hhha444",
};
const rowsOf = (letter) => {
	const fixed = {
		A: [14, 17, 17, 31, 17, 17, 17],
		E: [31, 16, 16, 30, 16, 16, 31],
		N: [17, 25, 25, 21, 19, 19, 17],
		M: [17, 27, 21, 21, 17, 17, 17],
		S: [15, 16, 16, 14, 1, 1, 30],
	}[letter];

	return fixed ?? [...(BIG[letter] ?? "0000000")].map((c) => Number.parseInt(c, 32));
};

/** Islands drawn in flaps, 24 wide. A dot is an empty flap. */
const PICTURES = {
	maravelle: [
		"........................",
		"...........r............",
		"..........rrr....r......",
		"......r...ccc...rrr.....",
		".....rrr..ccc...ppp..r..",
		".....fff.rkck.r.pkp.rrr.",
		"..r..fkf.oooorrrppp.www.",
		".rrr.fff.okookcckpkfwkw.",
		".ppprkfkooookccckppfwww.",
		".pkpcccfokoocckcfkfpwkw.",
		"yyyyyyyyyyyyyyyyyyyyyyyy",
		"wwffwwwwffwwwwwwffwwwwww",
		"sswwssssswwwsssssswwssss",
		"ssssssssssssssssssssssss",
	],
	soleya: [
		".................cc.....",
		"................cccc....",
		"................cccc....",
		".................cc.....",
		"....gg..................",
		"..ggllgg........gg......",
		".g..b..g.g...ggllgg.....",
		"....b...gllg.g..b..g....",
		"....b..g.b.g....b.......",
		"....b....b......b..rr...",
		"yyyyyyyyyyyyyyyyyyyyyyyy",
		"wwwwffwwwwwwffwwwwwwffww",
		"wwwwwwwwwwwwwwwwwwwwwwww",
		"sswwwwsssswwwwwsssswwwss",
	],
	montalba: [
		"............f...........",
		"...........ff...........",
		".........roorr..........",
		".........grrg...........",
		"........gggglg..........",
		".......ggfgggl..........",
		"......lggfggggl.........",
		".....glggfwggglg........",
		"....gggggfwgggglg.......",
		"..lgggglgfwwggggglg.....",
		"yygggggggfwwgggggggggyyy",
		"wwyyyyyywwwwwyyyyyyyywww",
		"sswwwwffwwwwwwffwwwwwsss",
		"ssssssssssssssssssssssss",
	],
	"brisa-cay": [
		"............r...........",
		"...........rrr..........",
		".....cccccccccccccccc...",
		"...........fff..........",
		"...........rrr..........",
		"...........rrr......f...",
		"...........fff......ff..",
		"...........fff......fff.",
		"...rr......rrr......f...",
		"...ff.gg..grrrgg..rrrrr.",
		"..yyggggggggggggyy.rrr..",
		"wwwyyyyyyyyyyyyyywwwwwww",
		"ssswwffwwwwwwwffwwwwssss",
		"ssssssssssssssssssssssss",
	],
	cocorane: [
		"........................",
		"..............gg........",
		".............gggg.......",
		"....ggg.....gglggg......",
		"...ggggg...gggggglg.....",
		"..gglgggg.gglggggggg....",
		".gggggglggggggglggggg...",
		".gboggggggbogggggbogg...",
		"gggoggbogggogbogggoggg..",
		"ggggggogggggggogggggggg.",
		"yyyyrryyyyyrryyyyrryyyyy",
		"wwffwwwwwwwwffwwwwwwffww",
		"sswwwwssssswwwwssssswwss",
		"ssssssssssssssssssssssss",
	],
	"isla-perdida": [
		"..f..........f.......f..",
		"........f...............",
		"....f...........f..f....",
		".............f..........",
		"..........gg.......f....",
		".f......ggllgg..........",
		"........g.b..g.gg.......",
		"..........b..gllgg......",
		".........gbg.gb..g......",
		"........gggggggg........",
		"pvppsswyyyyyyyyyywssppvp",
		"ssppvpwwwwffwwwwwwpvppss",
		"ssssssppvpppvppvppssssss",
		"ssssssssssssssssssssssss",
	],
};

const canvas = $("canvas");
const g = canvas.getContext("2d");
let cols,
	rows,
	cw,
	ch,
	ox,
	oy,
	scale,
	cells = [];
let view = "home",
	from = 0,
	buttons = [],
	skyRow = -1,
	dirty = true;
let sound = null;

function measure() {
	const phone = innerWidth < 700;
	cols = phone ? 26 : Math.max(48, Math.min(66, Math.floor(innerWidth / 23)));
	cw = (innerWidth - 12) / cols;
	ch = cw * (phone ? 1.62 : 1.45);
	rows = Math.floor((innerHeight - 12) / ch);
	ch = (innerHeight - 12) / rows;
	ox = oy = 6;
	scale = Math.min(devicePixelRatio, 2);
	canvas.width = innerWidth * scale;
	canvas.height = innerHeight * scale;
	cells = Array.from({ length: cols * rows }, () => ({
		now: { t: " ", c: INK, b: FLAP },
		next: { t: " ", c: INK, b: FLAP },
		left: 0,
		phase: 1,
		wait: 0,
		rate: 1,
	}));
	dirty = true;
}

// ---- writing on the board
let page = [];
const blank = () =>
	(page = Array.from({ length: cols * rows }, () => ({ t: " ", c: INK, b: FLAP })));
function write(x, y, text, c = INK, b = FLAP) {
	[...String(text).toUpperCase()].forEach((t, i) => {
		if (x + i >= 0 && x + i < cols && y >= 0 && y < rows) {page[y * cols + x + i] = { t, c, b };}
	});
}

function big(x, y, text, colour) {
	[...text.toUpperCase()].forEach((letter, i) =>
		rowsOf(letter).forEach((bits, r) => {
			for (let k = 0; k < 5; k++)
				{if (bits & (16 >> k)) write(x + i * 6 + k, y + r, " ", INK, colour);}
		}),
	);
}

function picture(x, y, art, height = 14) {
	art.slice(14 - height).forEach((line, r) => {
		[...line].forEach((k, i) => PAINT[k] && write(x + i, y + r, " ", INK, PAINT[k]));
	});
}

function wrap(text, width) {
	const lines = [""];

	for (const word of text.split(" ")) {
		if (`${lines.at(-1)} ${word}`.trim().length > width) {lines.push("");}
		lines[lines.length - 1] = `${lines.at(-1)} ${word}`.trim();
	}

	return lines;
}

/** A real button over some cells, so the board works with a mouse, a finger and a keyboard. */
function press(x, y, w, label, action, h = 1) {
	buttons.push({ x, y, w, h, label, action });
}

function show(wave = true) {
	page.forEach((next, i) => {
		const cell = cells[i];

		if (cell.next.t === next.t && cell.next.c === next.c && cell.next.b === next.b) {return;}
		cell.next = next;

		if (still) {
			cell.now = next;
			cell.left = 0;
			dirty = true;

			return;
		}

		cell.wait = wave ? (i % cols) * 0.011 + Math.floor(i / cols) * 0.02 : 0;
		cell.left = wave ? 3 + Math.floor(Math.random() * 5) : 1;
		cell.phase = 0;
		cell.rate = 13 + Math.random() * 5;
	});
	const old = document.activeElement?.dataset?.label;
	$("#keys").replaceChildren(
		...buttons.map(({ x, y, w, h, label, action }) => {
			const b = document.createElement("button");
			b.type = "button";
			b.ariaLabel = b.dataset.label = label;
			b.style.cssText = `left:${ox + x * cw}px;top:${oy + y * ch}px;width:${w * cw}px;height:${h * ch}px`;
			b.addEventListener("click", action);
			b.addEventListener("pointerenter", () => light(x, y, w, YELLOW));
			b.addEventListener("pointerleave", () => light(x, y, w, null));

			return b;
		}),
	);
	// Keep the keyboard where it was, or on the last button, which leads back.
	const now = [...$("#keys").children];

	if (old)
		{(
			now.find((b) => b.dataset.label === old) ??
			(view === "home" ? now.find((b) => b.dataset.label.startsWith("From")) : now.at(-1))
		)?.focus();}
}

function light(x, y, w, colour) {
	for (let i = 0; i < w; i++) {
		const cell = cells[y * cols + x + i];

		if (cell) {cell.over = colour;}
	}

	dirty = true;
}

// ---- pages
const clock = () => new Date().toTimeString().slice(0, 5);
function flights(slug) {
	const now = new Date();

	return directFrom(slug)
		.flatMap((to, i) =>
			[0, 1, 2].map((k) => ({
				to,
				at: 9 + i * 13 + k * 74,
				number: `NX${100 + ISLANDS.indexOf(to) * 10 + k}`,
			})),
		)
		.sort((a, b) => a.at - b.at)
		.map((f) => ({
			...f,
			time: new Date(now.getTime() + f.at * 60000).toTimeString().slice(0, 5),
			status: f.at < 15 ? "BOARDING" : f.at < 30 ? "GO TO GATE" : "ON TIME",
		}));
}

function header() {
	write(1, 1, "NEXT AIRLINES", YELLOW);
	const text = sound ? "SOUND OFF" : "SOUND ON";

	if (cols > 40) {
		write(cols - 25, 1, text, QUIET);
		press(cols - 25, 1, 9, `Turn the ${text.toLowerCase()}`, toggleSound);
	}
}

function home() {
	view = "home";
	buttons = [];
	blank();
	header();
	const here = ISLANDS[from],
		wide = cols > 40;
	const list = flights(here.slug);
	const sea = wide ? 10 : 12;
	write(1, 3, `FROM ${here.name}`);
	write(1 + 5 + here.name.length + 1, 3, wide ? "CHANGE" : ">", "#0b0b0a", YELLOW);
	press(
		1,
		3,
		here.name.length + (wide ? 13 : 8),
		`From ${here.name}. Change the island you leave from`,
		() => {
			from = (from + 1) % ISLANDS.length;
			home();
		},
	);

	if (wide) {
		write(cols - 6, 3, clock(), YELLOW);
		write(1, 5, "TIME", QUIET);
		write(8, 5, "TO", QUIET);
		write(24, 5, "FLIGHT", QUIET);
		write(33, 5, "MINUTES", QUIET);

		if (cols > 54) {write(43, 5, "STATUS", QUIET);}
	}

	const top = wide ? 6 : 5;
	const room = rows - top - sea - 1;
	list.slice(0, room).forEach((f, i) => {
		const y = top + i;
		const hue = f.status === "ON TIME" ? INK : f.status === "BOARDING" ? "#63d18a" : YELLOW;
		write(1, y, f.time, YELLOW);
		write(wide ? 8 : 7, y, f.to.name);

		if (wide) {
			write(24, y, f.number);
			write(33, y, minutes(here.slug, f.to.slug));

			if (cols > 54) {write(43, y, f.status, hue);}
		} else {write(cols - 5, y, `${minutes(here.slug, f.to.slug)}MN`, QUIET);}
		press(
			1,
			y,
			cols - 2,
			`${f.time} to ${f.to.name}, flight ${f.number}, ${f.status.toLowerCase()}`,
			() => island(f.to),
		);
	});
	// The sea along the bottom, with the islands as they lie from west to east.
	const line = rows - 3;
	skyRow = line - 4;

	for (let x = 0; x < cols; x++) {
		write(x, line, " ", INK, (x * 7) % 11 < 3 ? PAINT.w : PAINT.s);
		write(x, line + 1, " ", INK, PAINT.s);
		write(x, line + 2, " ", INK, (x * 5) % 13 < 2 ? PAINT.w : "#16628a");
	}

	const lumps = [
		["g", 0.1, [1, 3, 5, 7]],
		["g", 0.27, [2, 5, 8]],
		["r", 0.48, [3, 6, 9]],
		["f", 0.7, [1, 1, 3]],
		["y", 0.88, [9]],
	];

	for (const [k, where, widths] of wide ? lumps : lumps.filter((_, i) => i !== 1))
		{widths.forEach((w, i) => {
			const y = line - (widths.length - 1 - i);
			for (let j = 0; j < w; j++)
				write(
					Math.round(cols * where) - (w >> 1) + j,
					y,
					" ",
					INK,
					i === widths.length - 1
						? PAINT.y
						: k === "r"
							? [PAINT.r, PAINT.o, PAINT.p][(i + j) % 3]
							: PAINT[k],
				);
		});}
	base = page.map((c) => c);
	show();
	$("#said").textContent = `Departures from ${here.name}`;
}

function island(to) {
	view = "island";
	buttons = [];
	blank();
	header();
	const wide = cols > 40,
		name = to.name.toUpperCase();
	const size = name.length * 6 - 1;
	let y = 3;

	if (size <= cols - 2) {
		big(1, y, name, YELLOW);
		y += 8;
	} else if (wide) {
		const [a, b] = name.split(" ");
		big(1, y, a, YELLOW);
		big(1 + a.length * 6 + 3 + 6 * 0, y, b.length * 6 + a.length * 6 + 3 < cols ? b : "", YELLOW);
		y += 8;
	} else {
		big(1, y, to.code, YELLOW);
		y += 8;
		write(1, y, name);
		y += 1;
	}

	const art = PICTURES[to.slug];
	const back = () => home();

	if (wide) {
		const tall = Math.min(14, rows - y - 2);
		const room = cols - 24 - 4;
		picture(cols - 25, y, art, tall);
		let line = y;

		for (const text of wrap(to.description, room)) {write(1, line++, text);}
		line++;

		for (const h of to.highlights) {if (line < rows - 4) write(1, line++, h.slice(0, room), YELLOW);}
		line = Math.max(line + 1, rows - 3);
		write(1, rows - 2, " ALL FLIGHTS ", "#0b0b0a", YELLOW);
		press(1, rows - 2, 13, "Back to all flights", back);
	} else {
		picture(1, y, art, 12);
		y += 13;

		for (const text of wrap(to.description, cols - 2)) {if (y < rows - 3) write(1, y++, text);}
		write(1, rows - 2, " ALL FLIGHTS ", "#0b0b0a", YELLOW);
		press(1, rows - 2, 13, "Back to all flights", back);
	}

	skyRow = -1;
	show();
	$("#said").textContent = `${to.name}. ${to.description} ${to.highlights.join(". ")}.`;
}

addEventListener("keydown", (e) => e.key === "Escape" && home());

// ---- the plane that crosses the board, one column of flaps at a time
let base = [],
	planeAt = -14,
	planeWait = 0;
const PLANE = ["r........", "rr..cc...", "fffffffff", "...cc...."];
function plane(dt) {
	if (view !== "home" || skyRow < 0 || still) {return;}
	planeWait += dt;

	if (planeWait < 0.16) {return;}
	planeWait = 0;
	planeAt = planeAt > cols + 30 ? -12 : planeAt + 1;
	const top = skyRow - 3;

	for (let r = 0; r < 4; r++)
		{for (let x = 0; x < cols; x++) {
			const i = (top + r) * cols + x,
				k = PLANE[r][x - planeAt];
			const next = k && PAINT[k] ? { t: " ", c: INK, b: PAINT[k] } : base[i];
			const cell = cells[i];
			if (!next || cell.left > 1 || cell.next.b === next.b) continue;
			cell.next = next;
			cell.left = 1;
			cell.phase = cell.wait = 0;
			cell.rate = 9;
		}}
}

// ---- sound: one short click for each flap, only when asked for
function toggleSound() {
	if (sound) {sound.close();}
	sound = sound ? null : new AudioContext();
	view === "home" ? home() : null;
}

let clicks = 0;
function click() {
	if (!sound || clicks++ % 7) {return;}
	const length = 0.018,
		buffer = sound.createBuffer(1, sound.sampleRate * length, sound.sampleRate);
	const data = buffer.getChannelData(0);

	for (let i = 0; i < data.length; i++)
		{data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 3;}
	const source = sound.createBufferSource(),
		gain = sound.createGain();
	source.buffer = buffer;
	gain.gain.value = 0.09;
	source.connect(gain).connect(sound.destination);
	source.start();
}

// ---- drawing
function half(x, y, w, h, face, over, top, squeeze) {
	g.save();
	g.beginPath();
	g.rect(x, top ? y : y + h / 2, w, h / 2);
	g.translate(0, y + h / 2);
	g.scale(1, squeeze);
	g.translate(0, -(y + h / 2));
	g.clip();
	const plain = face.b === FLAP;
	g.fillStyle = face.b;
	g.beginPath();
	g.roundRect(x, y, w, h, w * 0.1);
	g.fill();

	if (face.t !== " ") {
		g.fillStyle = over && plain ? over : face.c;
		g.fillText(face.t, x + w / 2, y + h * 0.54);
	}

	g.fillStyle = top ? "#ffffff0d" : "#0000001f";
	g.fillRect(x, top ? y : y + h / 2, w, h / 2);

	if (squeeze < 1) {
		g.fillStyle = `rgba(0,0,0,${(1 - squeeze) * 0.55})`;
		g.fillRect(x, y, w, h);
	}

	g.restore();
}

function draw(i) {
	const cell = cells[i],
		gap = Math.max(1, cw * 0.05);
	const x = ox + (i % cols) * cw + gap,
		y = oy + Math.floor(i / cols) * ch + gap,
		w = cw - gap * 2,
		h = ch - gap * 2;
	g.fillStyle = "#0b0b0a";
	g.fillRect(x - gap, y - gap, cw, ch);
	const to = cell.mid ?? cell.now,
		p = cell.left > 0 ? cell.phase : 1;
	half(x, y, w, h, p < 1 ? to : cell.now, cell.over, true, 1);
	half(x, y, w, h, cell.now, cell.over, false, 1);

	if (p < 1)
		{p < 0.5
			? half(x, y, w, h, cell.now, cell.over, true, 1 - p * 2)
			: half(x, y, w, h, to, cell.over, false, p * 2 - 1);}
	g.fillStyle = "#0b0b0a";
	g.fillRect(x, y + h / 2 - gap * 0.35, w, gap * 0.7);
}

let minute = clock();
function frame(dt) {
	plane(dt);
	g.setTransform(scale, 0, 0, scale, 0, 0);
	g.font = `600 ${Math.min(ch * 0.82, cw * 1.45)}px "Barlow Condensed"`;
	g.textAlign = "center";
	g.textBaseline = "middle";
	cells.forEach((cell, i) => {
		if (cell.left > 0) {
			if (cell.wait > 0) {
				cell.wait -= dt;

				if (!dirty) {return;}
			} else {
				cell.mid ??=
					cell.left === 1
						? cell.next
						: {
								t: LETTERS[Math.floor(Math.random() * LETTERS.length)],
								c: cell.next.c,
								b: Math.random() < 0.25 ? cell.next.b : FLAP,
							};
				cell.phase += dt * cell.rate;

				if (cell.phase >= 1) {
					cell.now = cell.mid;
					cell.mid = null;
					cell.left--;
					cell.phase = 0;
					click();
				}
			}

			draw(i);
		} else if (dirty) {draw(i);}
	});
	dirty = false;

	if (view === "home" && clock() !== minute) {
		minute = clock();
		home();
	}
}

function start() {
	measure();
	home();
}

let resizing;
addEventListener("resize", () => {
	clearTimeout(resizing);
	resizing = setTimeout(start, 120);
});
document.fonts.load('600 20px "Barlow Condensed"').then(() => {
	start();
	loop(frame);
});
