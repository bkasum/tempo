import { lint } from '../lint.js';
import { rules, setSpeed } from './rules.js';
import { SAMPLE } from './sample.js';

const $ = (id) => document.getElementById(id);
const escape = (text) => text.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
const still = matchMedia('(prefers-reduced-motion: reduce)');

// Theme
const isDark = () => document.documentElement.style.colorScheme === 'dark';
const setTheme = (dark) => {
	document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
	$('theme').textContent = dark ? 'Light' : 'Dark';
};
let saved = null;
try {
	saved = localStorage.getItem('tempo-theme');
} catch {}
setTheme(saved !== 'light');
$('theme').onclick = () => {
	setTheme(!isDark());
	try {
		localStorage.setItem('tempo-theme', isDark() ? 'dark' : 'light');
	} catch {}
};

// Copy, with a toast that says what to do next
let toastTimer;
function toast(title, next) {
	const [heading, body] = $('toast').children;
	heading.textContent = title;
	body.textContent = next;
	$('toast').classList.add('on');
	clearTimeout(toastTimer);
	toastTimer = setTimeout(() => $('toast').classList.remove('on'), 3500);
}
const copies = (id, text, title, next) =>
	($(id).onclick = async () => {
		try {
			await navigator.clipboard.writeText(text());
			toast(title, next);
		} catch {
			toast("Couldn't copy", 'Your browser blocked the clipboard. Select the text and copy it by hand.');
		}
	});

const PROMPT =
	'Read AGENTS.md in https://github.com/bkasum/tempo and follow it. Copy tempo.css into this project and import it, then run `npx github:bkasum/tempo src` and fix what it finds. Show me anything you want to leave as an exception.';
copies('copy-prompt', () => PROMPT, 'Prompt copied', 'Paste it into your coding agent, inside your project.');
copies('copy-command', () => 'npx github:bkasum/tempo src', 'Command copied', 'Run it in your project folder.');

// Rules
const ARROW = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 9l6-6M4 3h5v5" /></svg>';
$('rule-list').innerHTML = rules
	.map(({ id, title, why, source, bad, good, html }) => {
		const hidden = id === 'press' ? '' : ' aria-hidden="true"';
		const side = (kind, label, note) =>
			`<figure class="${kind}"><div class="stage ${id}"${hidden}>${html}</div><figcaption><b>${label}</b>${note}</figcaption></figure>`;
		return `<li class="rule" id="${id}"><div class="about"><h3>${title}</h3><p>${why}</p><p class="source"><a href="${source[1]}">${source[0]}${ARROW}</a></p><button type="button" class="play button quiet small" aria-label="Play both: ${title}">Play</button></div><div class="pair">${side('bad', 'Wrong', bad)}${side('good', 'Right', good)}</div></li>`;
	})
	.join('');
for (const rule of rules) {
	const row = $(rule.id);
	const stages = [...row.querySelectorAll('.stage')];
	let run = 0;
	if (rule.startsOpen) stages.forEach((stage) => stage.classList.add('on'));
	row.querySelector('.play').onclick = () => {
		const mine = ++run;
		for (const stage of stages) rule.play(stage, () => mine === run);
	};
	if (!rule.key) continue;
	addEventListener('keydown', (event) => {
		if (event.key.toLowerCase() !== rule.key || event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
		const { top, bottom } = row.getBoundingClientRect();
		if (event.target.closest?.('textarea') || bottom < 0 || top > innerHeight) return;
		run++;
		// Keep both sides in step if a play was cut short.
		const next = !stages[0].classList.contains('on');
		for (const stage of stages) if (stage.classList.contains('on') !== next) rule.toggle(stage);
	});
}
$('slow').onchange = (event) => setSpeed(event.target.checked ? 0.2 : 1);
const showStill = () => ($('still').hidden = !still.matches);
still.onchange = showStill;
showStill();

// Tokens
const curves = [
	['out', 'Arriving and leaving', [0.3, 0.8, 0.4, 1]],
	['in-out', 'Moving across the screen', [0.7, 0, 0.2, 1]],
	['glide', 'Drawers and sheets', [0.3, 0.75, 0, 1]]
];
$('curves').innerHTML = curves
	.map(([name, use, [a, b, c, d]]) => {
		const path = `M0 60C${a * 80} ${60 - b * 60} ${c * 80} ${60 - d * 60} 80 0`;
		return `<button type="button" class="curve" data-curve="${name}" aria-label="Play the ${name} curve"><svg viewBox="0 0 80 60" aria-hidden="true"><path class="axis" d="M0 0V60H80"/><path d="${path}"/></svg><span><strong>${name}</strong><small>${use}</small><i></i></span></button>`;
	})
	.join('');
for (const button of document.querySelectorAll('.curve')) {
	button.onclick = () => {
		button.classList.toggle('far');
		if (still.matches) return;
		const ends = [{ transform: 'none' }, { transform: 'translateX(100%)' }];
		// tempo-ignore: slowed down so you can see the shape
		const options = { duration: 900, easing: getComputedStyle(button).getPropertyValue(`--tempo-${button.dataset.curve}`), pseudoElement: '::before' };
		button.querySelector('i').animate(button.classList.contains('far') ? ends : ends.reverse(), options);
	};
}
const css = await fetch('tempo.css').then((response) => response.text());
$('css').innerHTML = escape(css.trim())
	.replace(/\/\*.*?\*\//g, '<span class="note">$&</span>')
	.replace(/(--[\w-]+: )([^;]+)/g, '$1<span class="value">$2</span>');
copies('copy-css', () => css, 'tempo.css copied', 'Save it in your project and import it once.');

// Linter
$('source').value = SAMPLE;
const check = () => {
	const found = lint($('source').value);
	$('count').textContent = found.length ? `${found.length} ${found.length === 1 ? 'problem' : 'problems'}` : 'No problems';
	$('findings').innerHTML = found
		.map(({ line, raw, message }) => `<li>Line ${line}. <mark>${escape(raw)}</mark>${escape(message.slice(raw.length))}</li>`)
		.join('');
};
$('source').oninput = check;
check();
