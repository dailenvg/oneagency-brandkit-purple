var OneMotion = (function(exports) {
	Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
	// src/lib/motion.ts
	/**
	* ONE Agency motion tokens. The brand moves are taken from the film "ONE Agency: The Free Business Audit"
	* (modules/shared.js and the scene files): quick and confident, left-to-right and upward, plays once and holds on the
	* result. The hub's UI tokens (micro duration, the out and emphasized curves, springs, press, page and reveal
	* transitions, photo zoom) follow concept 01 "Nova" (one-agency-rebrand-v2, src/lib/motion.ts).
	*
	* Framework-free on purpose (type-only import above): src/kit/motion/vanilla.ts imports these for the HTML5 ad runtime.
	*/
	var clamp01 = (x) => Math.min(1, Math.max(0, x));
	/** Film `eo`: ease-out cubic. Word rise, line draw, bar grow. */
	var easeOutCubic = (p) => 1 - (1 - p) ** 3;
	/** Film `eio`: ease-in-out cubic. The gradient wipe sweep. */
	var easeInOutCubic = (p) => p < .5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2;
	/** Film `out`: quadratic ease-in for exits. */
	var easeInQuad = (p) => p * p;
	/**
	* Film `eob(p, s)`: back-out with overshoot `s` (1.6 letter hop and logo, 1.7 pop, 1.8 to 1.9 dots and checks).
	* Returns a plain easing function so it can be passed to motion/react as `ease`.
	*/
	var backOut = (overshoot = 1.7) => (p) => {
		const x = p - 1;
		return 1 + (overshoot + 1) * x ** 3 + overshoot * x ** 2;
	};
	/** Seconds. Micro 150 to 250 ms, component 250 to 400 ms, page 300 to 600 ms (Nova); film moves noted. */
	var duration = {
		micro: .18,
		component: .32,
		page: .5,
		/** Word rise, letter hop and pop: each element's own move. */
		move: .5,
		/** Exit: rise up and fade. */
		out: .35,
		/** Word exit inside a line that leaves word by word. */
		wordOut: .3,
		/** Gradient bar grow under the logo. */
		bar: .6,
		/** Gradient wipe sweep into the next line. */
		wipe: .65,
		/** Line draw across the chart, before the dot lands. */
		draw: 1.1,
		/** Logo scale-in with blur. */
		logo: 1.1,
		/** End-dot pop and ring pulse. */
		dot: .35,
		ring: .65,
		/** Final still: the last beat of an ad holds dead still this long. */
		hold: 4,
		/** A staggered set: the last child has landed by this point, however many children there are. */
		cascade: .8
	};
	/** Cubic-bezier fallbacks for CSS and for tweens where a function ease is not accepted. */
	var ease = {
		outCubic: [
			.33,
			1,
			.68,
			1
		],
		inOutCubic: [
			.65,
			0,
			.35,
			1
		],
		inQuad: [
			.11,
			0,
			.5,
			0
		],
		backOut: [
			.34,
			1.56,
			.64,
			1
		],
		/** Nova's UI curve: page transitions, reveals and panel swaps. */
		out: [
			.22,
			1,
			.36,
			1
		],
		/** Nova's emphasized curve, for large moves that should start and land firmly. */
		emphasized: [
			.83,
			0,
			.17,
			1
		]
	};
	/** Back-out overshoot amounts used across the film. */
	var overshoot = {
		hop: 1.6,
		logo: 1.6,
		pop: 1.7,
		dot: 1.8,
		check: 1.9
	};
	/** Seconds between siblings. */
	var stagger = {
		word: .07,
		/** Looser word step for short accent lines. */
		wordLoose: .1,
		letter: .035,
		wordOut: .03,
		/** Cards and list items. */
		children: .1
	};
	/** Pixels, degrees and scales the moves travel. */
	var distance = {
		riseY: 34,
		riseBlur: 8,
		wordOutY: 40,
		outY: -30,
		hopY: [50, 80],
		hopRotate: [-5, 7],
		popFrom: .6,
		logoFrom: .8,
		logoBlur: 10,
		ringScale: 3.2
	};
	/** Spring presets for UI elements (buttons, toggles, layout). */
	var spring = {
		snappy: {
			type: "spring",
			stiffness: 300,
			damping: 28
		},
		soft: {
			type: "spring",
			stiffness: 200,
			damping: 26
		},
		layout: {
			type: "spring",
			stiffness: 260,
			damping: 30
		}
	};
	duration.component, ease.outCubic;
	distance.riseY, `${distance.riseBlur}`, duration.move;
	duration.move, overshoot.hop, duration.move / 4;
	distance.popFrom, duration.move, overshoot.pop, duration.move / 3;
	distance.outY, duration.out;
	duration.micro, ease.outCubic;
	duration.page, ease.out, duration.out, ease.inQuad;
	duration.component, ease.out;
	duration.component, ease.out, duration.micro;
	spring.snappy, duration.micro;
	duration.component, ease.outCubic, duration.micro;
	spring.soft, duration.micro;
	spring.snappy, duration.micro;
	spring.layout, duration.component, ease.inOutCubic;
	spring.snappy, duration.micro;
	spring.soft, duration.component, ease.outCubic, duration.micro;
	spring.soft, spring.soft;
	duration.wipe, ease.inOutCubic;
	// src/kit/motion/vanilla.ts
	/**
	* ONE Agency motion, framework-free. The same moves as the React components in this folder, written as pure functions
	* of time so HTML5 ads render frame-exact: call a move with the current time `t` and its start time `t0` (seconds) and
	* it writes that frame's styles. Seeking to any `t` always gives the same frame, which is what video and GIF export
	* need. Ported from the film's `UI.rise / UI.hop / UI.pop / UI.out / UI.draw`.
	*
	* Built to public/kit/motion/one-motion.js (global `OneMotion`) and one-motion.mjs by scripts/build-motion.mjs.
	*/
	/** Progress of `t` through the window [a, b], clamped to 0..1 (film `seg`). */
	var seg = (t, a, b) => clamp01((t - a) / (b - a));
	var lerp = (a, b, k) => a + (b - a) * k;
	var fixed = (n, digits = 3) => n.toFixed(digits);
	var translateY = (y) => Math.abs(y) < .01 ? "none" : `translateY(${fixed(y, 2)}px)`;
	var wordCache = /* @__PURE__ */ new WeakMap();
	var letterCache = /* @__PURE__ */ new WeakMap();
	/** Splits an element's text into inline-block word spans once. Words at `accent` indices get `accentClass`. */
	function splitWords(el, accent = [], accentClass = "acc") {
		const cached = wordCache.get(el);
		if (cached) return cached;
		const words = (el.textContent ?? "").trim().split(/\s+/);
		el.setAttribute("aria-label", words.join(" "));
		el.textContent = "";
		const spans = words.map((word, i) => {
			const span = document.createElement("span");
			span.textContent = word;
			span.style.display = "inline-block";
			span.setAttribute("aria-hidden", "true");
			if (accent.includes(i)) span.className = accentClass;
			el.append(span);
			if (i < words.length - 1) el.append(" ");
			return span;
		});
		wordCache.set(el, spans);
		return spans;
	}
	/** Splits an element's text into inline-block letter spans once, keeping each word unbreakable. */
	function splitLetters(el) {
		const cached = letterCache.get(el);
		if (cached) return cached;
		const words = (el.textContent ?? "").trim().split(/\s+/);
		el.setAttribute("aria-label", words.join(" "));
		el.textContent = "";
		const letters = [];
		words.forEach((word, wi) => {
			const wrap = document.createElement("span");
			wrap.style.display = "inline-block";
			wrap.style.whiteSpace = "nowrap";
			wrap.setAttribute("aria-hidden", "true");
			for (const ch of word) {
				const span = document.createElement("span");
				span.textContent = ch;
				span.style.display = "inline-block";
				wrap.append(span);
				letters.push(span);
			}
			el.append(wrap);
			if (wi < words.length - 1) el.append(" ");
		});
		letterCache.set(el, letters);
		return letters;
	}
	/** Word rise: each word blurs and rises 34px in over 0.5s, ease-out cubic, 70ms apart. */
	function rise(el, t, t0, options = {}) {
		const step = options.stagger ?? stagger.word;
		splitWords(el, options.accent).forEach((span, i) => {
			const e = easeOutCubic(seg(t, t0 + i * step, t0 + i * step + duration.move));
			let opacity = e;
			let y = distance.riseY * (1 - e);
			if (options.out != null) {
				const q = seg(t, options.out + i * stagger.wordOut, options.out + i * stagger.wordOut + duration.wordOut);
				opacity *= 1 - q;
				y -= distance.wordOutY * q * q;
			}
			span.style.opacity = fixed(opacity);
			span.style.transform = translateY(y);
			span.style.filter = e > .995 ? "none" : `blur(${fixed(distance.riseBlur * (1 - e), 1)}px)`;
		});
	}
	/** Letter hop: letters land with a back-out overshoot from alternating 50/80px lifts and -5/7 degree tilts. */
	function hop(el, t, t0, step = stagger.letter) {
		const ease = backOut(overshoot.hop);
		splitLetters(el).forEach((span, i) => {
			const p = seg(t, t0 + i * step, t0 + i * step + duration.move);
			const e = ease(p);
			const y = (1 - e) * distance.hopY[i % 2];
			const r = (1 - e) * distance.hopRotate[i % 2];
			span.style.opacity = fixed(clamp01(p * 4));
			span.style.transform = Math.abs(y) < .01 ? "none" : `translateY(${fixed(y, 2)}px) rotate(${fixed(r, 2)}deg)`;
		});
	}
	/** Pop: scale in with a back-out overshoot; opacity lands in the first third. */
	function pop(el, t, t0, options = {}) {
		const d = options.duration ?? duration.move;
		const from = options.from ?? distance.popFrom;
		const p = seg(t, t0, t0 + d);
		const e = backOut(options.overshoot ?? overshoot.pop)(p);
		el.style.opacity = fixed(clamp01(p * 3));
		el.style.transform = p >= 1 ? "none" : `scale(${fixed(lerp(from, 1, e), 4)})`;
		if (options.blur) el.style.filter = p >= 1 ? "none" : `blur(${fixed(options.blur * (1 - easeOutCubic(p)), 1)}px)`;
	}
	/** Logo scale-in: from 80% and 10px blur, settling with a gentle overshoot over 1.1s. */
	function logoIn(el, t, t0) {
		pop(el, t, t0, {
			duration: duration.logo,
			from: distance.logoFrom,
			blur: distance.logoBlur,
			overshoot: overshoot.logo
		});
	}
	/** Exit: rises 30px and fades over 0.35s, accelerating. Call after the element's entrance move for the same frame. */
	function out(el, t, t0) {
		const p = seg(t, t0, t0 + duration.out);
		if (p <= 0) return;
		const e = easeInQuad(p);
		const current = el.style.transform === "none" ? "" : el.style.transform;
		el.style.opacity = fixed((1 - e) * parseFloat(el.style.opacity || "1"));
		el.style.transform = `${current} translateY(${fixed(distance.outY * e, 2)}px)`.trim();
	}
	/** Line draw: strokes a path from start to end between a and b. The path needs pathLength="1". */
	function draw(path, t, a, b) {
		const p = seg(t, a, b);
		path.style.strokeDasharray = "1";
		path.style.strokeDashoffset = fixed(1 - easeOutCubic(p), 4);
		path.style.opacity = p > 0 ? "1" : "0";
	}
	/** The full line move: draw over 1.1s, the end dot pops as the line arrives, then the ring pulses out once. */
	function lineDraw(parts, t, t0) {
		draw(parts.path, t, t0, t0 + duration.draw);
		const dotStart = t0 + duration.draw - .15;
		const d = seg(t, dotStart, dotStart + duration.dot);
		parts.dot.style.opacity = d > 0 ? "1" : "0";
		parts.dot.style.transform = `scale(${fixed(backOut(overshoot.dot)(d), 4)})`;
		const r = seg(t, dotStart + .2, dotStart + .2 + duration.ring);
		parts.ring.style.opacity = fixed(r > 0 ? 1 - r : 0);
		parts.ring.style.transform = `scale(${fixed(1 + (distance.ringScale - 1) * easeOutCubic(r))})`;
	}
	/** Gradient bar: the --gradient rule grows from the left. Set transform-origin: left center. */
	function bar(el, t, t0) {
		el.style.transform = `scaleX(${fixed(easeOutCubic(seg(t, t0, t0 + duration.bar)), 4)})`;
	}
	/** Gradient wipe: a bar sweeps left to right (ease-in-out, 0.65s), revealing `to` and clipping `from` behind it. */
	function wipe(parts, t, t0) {
		const x = easeInOutCubic(seg(t, t0, t0 + duration.wipe));
		const X = lerp(-20, parts.width + 20, x);
		parts.sweep.style.transform = `translateX(${fixed(X, 1)}px)`;
		parts.sweep.style.opacity = x > 0 && x < 1 ? "1" : "0";
		if (parts.from) parts.from.style.clipPath = x <= 0 ? "none" : `inset(0 0 0 ${fixed(X, 1)}px)`;
		parts.to.style.clipPath = x >= 1 ? "none" : `inset(0 ${fixed(Math.max(0, parts.width - X), 1)}px 0 0)`;
	}
	/** Enter: an illustration or block arrives from an offset, scale and blur and settles still. Opacity lands in the first 40%. */
	function enter(el, t, t0, o = {}) {
		const p = seg(t, t0, t0 + (o.duration ?? duration.move));
		const e = o.overshoot ? backOut(o.overshoot)(p) : easeOutCubic(p);
		const k = 1 - e;
		el.style.opacity = fixed(clamp01(p / .4));
		el.style.transform = p >= 1 ? "none" : `translate(${fixed((o.x ?? 0) * k, 2)}px, ${fixed((o.y ?? 0) * k, 2)}px) rotate(${fixed((o.rotate ?? 0) * k, 2)}deg) scale(${fixed(lerp(o.scale ?? 1, 1, e), 4)})`;
		if (o.blur) el.style.filter = p >= 1 ? "none" : `blur(${fixed(o.blur * (1 - easeOutCubic(p)), 1)}px)`;
	}
	/**
	* Dock: an element that opened somewhere else (the logo, centred and large, during the reveal) travels to its place
	* in the layout. `from` is the offset and scale it starts at; set transform-origin: 0 0.
	*/
	function dock(el, t, t0, from, d = .7) {
		const k = 1 - easeInOutCubic(seg(t, t0, t0 + d));
		el.style.transform = k <= 0 ? "none" : `translate(${fixed(from.x * k, 2)}px, ${fixed(from.y * k, 2)}px) scale(${fixed(lerp(1, from.scale, k), 4)})`;
	}
	/** Splits a stat like "$100M+" or "13,618" into prefix, number and suffix; null when there is no number. */
	function parseStat(value) {
		const m = value.match(/^(\D*)([\d,]*\.?\d+)(.*)$/);
		if (!m) return null;
		const digits = m[2].replace(/,/g, "");
		return {
			prefix: m[1],
			value: Number(digits),
			decimals: digits.includes(".") ? digits.split(".")[1].length : 0,
			commas: m[2].includes(","),
			suffix: m[3]
		};
	}
	/** Count up: a stat's number runs from 0 to its value (ease-out cubic), then holds. The text is the final value. */
	function countUp(el, t, t0, d = 1.2) {
		const final = el.dataset.value ?? (el.dataset.value = el.textContent ?? "");
		const stat = parseStat(final);
		if (!stat) return;
		const p = seg(t, t0, t0 + d);
		if (p >= 1) {
			el.textContent = final;
			return;
		}
		const n = stat.value * easeOutCubic(p);
		const text = stat.commas ? Math.round(n).toLocaleString("en-US") : n.toFixed(stat.decimals);
		el.textContent = `${stat.prefix}${text}${stat.suffix}`;
	}
	var SVG_NS = "http://www.w3.org/2000/svg";
	var logoIds = 0;
	/** Seconds the logo reveal takes at speed 1, before any hold. */
	var LOGO_REVEAL = 2.5;
	var svgEl = (tag, attrs = {}) => {
		const el = document.createElementNS(SVG_NS, tag);
		for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
		return el;
	};
	/**
	* Prepares an inline kit logo SVG (horizontal, stacked or mark: first path ONE, second path AGENCY) for logoReveal:
	* adds outline copies of ONE, the comet, the fill sweep mask and the glint, and splits AGENCY into letters. The
	* artwork itself is untouched: the filled paths are the master's, revealed by mask and moved as whole letters.
	*/
	function prepareLogo(svg, colours) {
		const id = `oa-reveal-${++logoIds}`;
		const [glyph, word] = Array.from(svg.querySelectorAll("path"));
		const transform = glyph.getAttribute("transform") ?? "";
		const box = glyph.getBBox();
		const W = box.width;
		const defs = svg.querySelector("defs") ?? svg.insertBefore(svgEl("defs"), svg.firstChild);
		const stroke = svgEl("linearGradient", {
			id: `${id}-stroke`,
			x1: 0,
			y1: 0,
			x2: 1,
			y2: .4
		});
		stroke.append(svgEl("stop", { "stop-color": colours.from }), svgEl("stop", {
			offset: 1,
			"stop-color": colours.to
		}));
		const sweepGrad = svgEl("linearGradient", {
			id: `${id}-sweep`,
			x1: 0,
			y1: 0,
			x2: 1,
			y2: 0
		});
		sweepGrad.append(svgEl("stop", {
			offset: 0,
			"stop-color": "#fff"
		}), svgEl("stop", {
			offset: .485,
			"stop-color": "#fff"
		}), svgEl("stop", {
			offset: .515,
			"stop-color": "#000"
		}));
		const mask = svgEl("mask", {
			id: `${id}-mask`,
			maskUnits: "userSpaceOnUse",
			x: box.x - W,
			y: box.y - W,
			width: W * 3,
			height: box.height + W * 2
		});
		const sweep = svgEl("rect", {
			x: box.x,
			y: box.y - W,
			width: W * 4,
			height: box.height + W * 2,
			fill: `url(#${id}-sweep)`
		});
		mask.append(sweep);
		const glintGrad = svgEl("linearGradient", {
			id: `${id}-glint`,
			x1: 0,
			y1: 0,
			x2: 1,
			y2: 0
		});
		glintGrad.append(svgEl("stop", {
			offset: 0,
			"stop-color": colours.glint,
			"stop-opacity": 0
		}), svgEl("stop", {
			offset: .5,
			"stop-color": colours.glint,
			"stop-opacity": .85
		}), svgEl("stop", {
			offset: 1,
			"stop-color": colours.glint,
			"stop-opacity": 0
		}));
		const clip = svgEl("clipPath", { id: `${id}-clip` });
		clip.append(svgEl("path", {
			d: glyph.getAttribute("d") ?? "",
			transform
		}));
		const cometGrad = svgEl("radialGradient", { id: `${id}-comet` });
		cometGrad.append(svgEl("stop", {
			offset: 0,
			"stop-color": "#fff"
		}), svgEl("stop", {
			offset: .25,
			"stop-color": colours.comet
		}), svgEl("stop", {
			offset: 1,
			"stop-color": colours.comet,
			"stop-opacity": 0
		}));
		defs.append(stroke, sweepGrad, mask, glintGrad, clip, cometGrad);
		const fillGroup = svgEl("g", { mask: `url(#${id}-mask)` });
		glyph.replaceWith(fillGroup);
		fillGroup.append(glyph);
		const lines = svgEl("g", {
			transform,
			fill: "none",
			stroke: `url(#${id}-stroke)`,
			"stroke-width": fixed(W * .012, 2),
			"stroke-linejoin": "round",
			"stroke-linecap": "round"
		});
		const outlines = (glyph.getAttribute("d") ?? "").split(/(?=M)/).map((d) => {
			const path = svgEl("path", { d });
			lines.append(path);
			return path;
		});
		fillGroup.after(lines);
		const first = outlines[0];
		const total = first.getTotalLength();
		const track = Array.from({ length: 241 }, (_, i) => {
			const pt = first.getPointAtLength(total * i / 240);
			return {
				x: pt.x,
				y: pt.y
			};
		});
		for (const path of outlines) path.setAttribute("pathLength", "1");
		const comet = svgEl("g", { opacity: 0 });
		comet.append(svgEl("circle", {
			r: fixed(W * .05, 2),
			fill: `url(#${id}-comet)`
		}));
		const cometWrap = svgEl("g", { transform });
		cometWrap.append(comet);
		lines.after(cometWrap);
		const glintGroup = svgEl("g", { "clip-path": `url(#${id}-clip)` });
		const glint = svgEl("rect", {
			x: box.x,
			y: box.y - box.height,
			width: W * .14,
			height: box.height * 3,
			fill: `url(#${id}-glint)`,
			opacity: 0
		});
		glint.style.transformBox = "fill-box";
		glint.style.transformOrigin = "center";
		glintGroup.append(glint);
		cometWrap.after(glintGroup);
		const letters = [];
		let letterLift = box.height * .3;
		if (word) {
			const wordTransform = word.getAttribute("transform") ?? "";
			const fill = word.getAttribute("fill") ?? "currentColor";
			const parts = (word.getAttribute("d") ?? "").split(/(?=M)/).map((d) => {
				const probe = svgEl("path", { d });
				svg.append(probe);
				const b = probe.getBBox();
				probe.remove();
				return {
					d,
					x0: b.x,
					x1: b.x + b.width,
					h: b.height
				};
			});
			const groups = [];
			for (const part of [...parts].sort((a, b) => b.x1 - b.x0 - (a.x1 - a.x0))) {
				const host = groups.find((g) => part.x0 >= g.x0 - 1 && part.x1 <= g.x1 + 1);
				if (host) host.d.push(part.d);
				else groups.push({
					d: [part.d],
					x0: part.x0,
					x1: part.x1
				});
			}
			groups.sort((a, b) => a.x0 - b.x0);
			letterLift = Math.max(...parts.map((p) => p.h)) * .7;
			const holder = svgEl("g", {
				transform: wordTransform,
				fill
			});
			for (const g of groups) {
				const letter = svgEl("g");
				letter.append(svgEl("path", { d: g.d.join("") }));
				holder.append(letter);
				letters.push(letter);
			}
			word.replaceWith(holder);
		}
		return {
			svg,
			outlines,
			track,
			comet,
			sweep,
			glint,
			letters,
			glyphWidth: W,
			letterLift
		};
	}
	/**
	* Logo reveal, 2.5 s at speed 1: a comet pops at the start of the O and traces ONE in a gradient stroke (0.15 to
	* 1.25 s), the fill sweeps in behind it left to right (0.95 to 1.6 s) as the outline fades, AGENCY rises letter by
	* letter (from 1.25 s, 70 ms apart) and a glint crosses the mark (1.8 to 2.5 s). Then it holds. `speed` above 1
	* shortens it for ad entrances.
	*/
	function logoReveal(parts, t, t0, speed = 1) {
		const at = (s) => t0 + s / speed;
		const W = parts.glyphWidth;
		const draw = easeInOutCubic(seg(t, at(.15), at(1.25)));
		const fade = seg(t, at(1.35), at(1.75));
		parts.outlines.forEach((path, i) => {
			const e = i === 0 ? draw : easeInOutCubic(seg(t, at(.45), at(1.2)));
			path.style.strokeDasharray = "1";
			path.style.strokeDashoffset = fixed(1 - e, 4);
			path.style.opacity = e > 0 ? fixed(1 - easeInQuad(fade)) : "0";
		});
		const pt = parts.track[Math.round(draw * (parts.track.length - 1))];
		const popIn = backOut(overshoot.dot)(seg(t, at(0), at(.3)));
		const out = seg(t, at(1.1), at(1.45));
		parts.comet.setAttribute("transform", `translate(${fixed(pt.x, 1)} ${fixed(pt.y, 1)}) scale(${fixed(Math.max(0, popIn) * (1 - .6 * out), 3)})`);
		parts.comet.setAttribute("opacity", fixed(t < at(0) ? 0 : 1 - out));
		const fill = easeInOutCubic(seg(t, at(.95), at(1.6)));
		parts.sweep.style.transform = `translateX(${fixed(lerp(-W * 2.15, -W * .85, fill), 1)}px)`;
		parts.letters.forEach((letter, i) => {
			const e = easeOutCubic(seg(t, at(1.25 + i * .07), at(1.25 + i * .07 + duration.move)));
			letter.style.opacity = fixed(e);
			letter.style.transform = e >= 1 ? "none" : `translateY(${fixed(parts.letterLift * (1 - e), 1)}px)`;
		});
		const g = easeInOutCubic(seg(t, at(1.8), at(2.5)));
		parts.glint.style.transform = `translateX(${fixed(lerp(-W * .25, W * 1.15, g), 1)}px) skewX(-18deg)`;
		parts.glint.setAttribute("opacity", g > 0 && g < 1 ? "1" : "0");
		const settle = easeOutCubic(seg(t, at(0), at(LOGO_REVEAL)));
		parts.svg.style.transform = settle >= 1 ? "none" : `scale(${fixed(lerp(.94, 1, settle), 4)})`;
	}
	/**
	* Drives a `render(t)` function in real time. Plays once and holds the last frame, per the brand's motion rule.
	* Under prefers-reduced-motion it renders the final frame straight away: the end state, no movement.
	*/
	function player(render, options) {
		let time = 0;
		let start = 0;
		let frame = 0;
		const reduced = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
		const seek = (t) => {
			time = Math.min(Math.max(0, t), options.duration);
			render(time);
		};
		const tick = (now) => {
			seek((now - start) / 1e3);
			frame = time < options.duration ? requestAnimationFrame(tick) : 0;
		};
		const play = () => {
			if (reduced) return seek(options.duration);
			cancelAnimationFrame(frame);
			start = performance.now() - time * 1e3;
			frame = requestAnimationFrame(tick);
		};
		const pause = () => {
			cancelAnimationFrame(frame);
			frame = 0;
		};
		seek(0);
		if (options.autoplay !== false) play();
		return {
			play,
			pause,
			seek: (t) => {
				pause();
				seek(t);
			},
			get time() {
				return time;
			}
		};
	}
	exports.LOGO_REVEAL = LOGO_REVEAL;
	exports.backOut = backOut;
	exports.bar = bar;
	exports.clamp01 = clamp01;
	exports.countUp = countUp;
	exports.distance = distance;
	exports.dock = dock;
	exports.draw = draw;
	exports.duration = duration;
	exports.easeInOutCubic = easeInOutCubic;
	exports.easeInQuad = easeInQuad;
	exports.easeOutCubic = easeOutCubic;
	exports.enter = enter;
	exports.hop = hop;
	exports.lerp = lerp;
	exports.lineDraw = lineDraw;
	exports.logoIn = logoIn;
	exports.logoReveal = logoReveal;
	exports.out = out;
	exports.overshoot = overshoot;
	exports.parseStat = parseStat;
	exports.player = player;
	exports.pop = pop;
	exports.prepareLogo = prepareLogo;
	exports.rise = rise;
	exports.seg = seg;
	exports.splitLetters = splitLetters;
	exports.splitWords = splitWords;
	exports.stagger = stagger;
	exports.wipe = wipe;
	return exports;
})({});
