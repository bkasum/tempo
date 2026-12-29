// The rule engine. The command line and the playground on the page both use this file.
// Plain text matching, no parser, so it reads CSS, Tailwind, GSAP and Motion in any framework.

/** @typedef {{ rule: string, line: number, column: number, start: number, end: number, raw: string, message: string }} Finding */

const LIMIT = 300;
const LAYOUT = /(?<![\w-])(?:(?:min-|max-)?(?:width|height)|top|right|bottom|left|inset|(?:margin|padding)(?:-[a-z]+)*)(?![\w-])/g;
const TIME = /(?<![\w.-])(\d*\.?\d+)(ms|s)\b/;

const say = {
	'ease-in': 'starts slow, so it feels late. Use var(--tempo-out).',
	'too-slow': `is over ${LIMIT}ms. Use var(--tempo-base), or var(--tempo-drawer) for a drawer or dialog.`,
	'from-zero': 'appears from nothing. Start from var(--tempo-from) and fade in.',
	layout: 'makes the browser redo the layout on every frame. Use transform.',
	'transition-all': 'animates things you did not choose. Name the properties, like transform and opacity.'
};

/** Progress of a cubic bezier at a point in time, 0 to 1. */
export function bezier([x1, y1, x2, y2], time) {
	const at = (a, b, t) => 3 * a * t * (1 - t) ** 2 + 3 * b * t ** 2 * (1 - t) + t ** 3;
	let low = 0;
	let high = 1;
	for (let i = 0; i < 24; i++) {
		const mid = (low + high) / 2;
		if (at(x1, x2, mid) < time) low = mid;
		else high = mid;
	}
	return at(y1, y2, low);
}

/** Replace text with spaces, so positions stay the same. */
const blank = (text) => text.replace(/[^\n]/g, ' ');

/** The `{ … }` around a position, to see the neighbouring options of a tween. */
const objectAround = (text, index) => text.slice(text.lastIndexOf('{', index), (text.indexOf('}', index) + 1 || text.length + 1) - 1);

/** @param {string} source @returns {Finding[]} */
export function lint(source) {
	if (source.includes('tempo-ignore-file')) return [];
	const text = source.replace(/\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->|^[ \t]*\/\/.*$/gm, blank);
	const lines = source.split('\n');
	const found = new Map();

	const add = (rule, start, raw) => {
		const before = source.slice(0, start).split('\n');
		const line = before.length;
		if (/tempo-ignore/.test(lines[line - 1] + (lines[line - 2] ?? ''))) return;
		found.set(`${rule}:${start}`, { rule, line, column: before.at(-1).length + 1, start, end: start + raw.length, raw, message: `${raw} ${say[rule]}` });
	};
	const each = (pattern, body, offset, visit) => {
		for (const match of body.matchAll(pattern)) visit(match, offset + match.index);
	};

	// CSS declarations, including the ones written as strings in JS.
	each(/(?<![\w-])(transition|animation)(-duration|-property|-timing-function)?\s*:\s*([^;{}]+)/gi, text, 0, ([whole, , , value], at) => {
		const base = at + whole.length - value.length;
		each(/(?<![\w-])ease-in(?![\w-])/g, value, base, ([raw], i) => add('ease-in', i, raw));
		if (/^transition/i.test(whole)) {
			each(/(?<![\w-])all(?![\w-])/g, value, base, ([raw], i) => add('transition-all', i, raw));
			each(LAYOUT, value, base, ([raw], i) => add('layout', i, raw));
		}
		// The first time in each part is the duration. A second one is a delay.
		let from = base;
		for (const part of value.split(/,(?![^()]*\))/)) {
			const time = TIME.exec(part);
			if (time && !/\binfinite\b/.test(part) && Number(time[1]) * (time[2] === 's' ? 1000 : 1) > LIMIT) add('too-slow', from + time.index, time[0]);
			from += part.length + 1;
		}
	});

	// Custom curves that start slow and never catch up.
	each(/cubic-bezier\(([^)]+)\)/g, text, 0, ([raw, points], at) => {
		const numbers = points.split(/[,_]/).map(Number);
		if (numbers.length === 4 && !numbers.some(Number.isNaN) && bezier(numbers, 0.5) < 0.4) add('ease-in', at, raw);
	});

	// Growing from nothing. scaleX and scaleY are left alone: progress bars need them.
	each(/(?<![\w-])scale(?:3d)?\(\s*0(?:\.0+)?(?![.\d])[^)]*\)|(?<![\w-])scale:\s*0(?:\.0+)?(?![.\d])/g, text, 0, ([raw], at) => add('from-zero', at, raw));

	// GSAP, Motion and the Web Animations API.
	each(/(?<![\w-])duration:\s*(\d*\.?\d+)(?![\w.%])/g, text, 0, ([raw, amount], at) => {
		const ms = Number(amount) > 10 ? Number(amount) : Number(amount) * 1000;
		if (ms > LIMIT && !/repeat:\s*(-1|Infinity)|iterations:\s*Infinity/.test(objectAround(text, at))) add('too-slow', at, raw);
	});
	each(/(?<![\w-])(?:ease|easing):\s*(["'])(?:ease-in|easeIn|\w+\.in(?:\([^)]*\))?)\1/g, text, 0, ([raw], at) => add('ease-in', at, raw));

	// Tailwind classes.
	each(/class(?:Name)?\s*=\s*\{?\s*(["'`])([\s\S]*?)\1|\b(?:cn|clsx|cva|tv|twMerge)\(([^)]*)\)|@apply([^;]+)/g, text, 0, (match, at) => {
		const body = match[2] ?? match[3] ?? match[4];
		const base = at + match[0].indexOf(body);
		const utility = (name) => new RegExp(`(?<![\\w-])${name}(?![\\w-])`, 'g');
		each(utility('ease-in'), body, base, ([raw], i) => add('ease-in', i, raw));
		each(utility('transition-all'), body, base, ([raw], i) => add('transition-all', i, raw));
		each(/(?<![\w-])transition-\[([^\]]+)\]/g, body, base, ([raw, names], i) => names.split(',').some((name) => name.match(LAYOUT)) && add('layout', i, raw));
		each(utility('scale-(?:0|\\[0\\])'), body, base, ([raw], i) => add('from-zero', i, raw));
		each(/(?<![\w-])duration-(?:(\d+)|\[(\d*\.?\d+)(ms|s)\])(?![\w-])/g, body, base, ([raw, plain, amount, unit], i) => {
			if (Number(plain ?? amount) * (unit === 's' ? 1000 : 1) > LIMIT) add('too-slow', i, raw);
		});
	});

	return [...found.values()].sort((a, b) => a.start - b.start);
}
