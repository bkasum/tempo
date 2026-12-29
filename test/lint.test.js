// tempo-ignore-file: broken on purpose.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { lint } from '../lint.js';

const rules = (source) => lint(source).map((found) => found.rule);

test('catches the mistakes in CSS', () => {
	assert.deepEqual(rules('.a { transition: all 500ms ease-in; }'), ['transition-all', 'too-slow', 'ease-in']);
	assert.deepEqual(rules('.a { transform: scale(0); }'), ['from-zero']);
	assert.deepEqual(rules('.a { transition: opacity 200ms cubic-bezier(0.7, 0, 0.84, 0); }'), ['ease-in']);
	assert.deepEqual(rules('.a { animation-duration: 0.6s }'), ['too-slow']);
});

test('catches them in Tailwind', () => {
	assert.deepEqual(rules('<b class="transition-all duration-500 hover:ease-in scale-0">'), ['transition-all', 'too-slow', 'ease-in', 'from-zero']);
	assert.deepEqual(rules('<b className={cn("duration-[0.5s]", on && "scale-0")} />'), ['too-slow', 'from-zero']);
});

test('catches them in GSAP, Motion and WAAPI', () => {
	assert.deepEqual(rules('gsap.from(a, { scale: 0, duration: 0.6, ease: "power2.in" })'), ['from-zero', 'too-slow', 'ease-in']);
	assert.deepEqual(rules('<motion.div transition={{ duration: 0.8, ease: "easeIn" }} />'), ['too-slow', 'ease-in']);
	assert.deepEqual(rules('a.animate(frames, { duration: 600 })'), ['too-slow']);
});

test('catches animated layout', () => {
	assert.deepEqual(rules('.a { transition: width 200ms ease-out, margin-left 200ms; }'), ['layout', 'layout']);
	assert.deepEqual(rules('<b class="transition-[height] transition-[opacity,transform]">'), ['layout']);
	assert.deepEqual(rules('.a { width: 20px; transition: transform 200ms; }'), []);
});

test('leaves good motion alone', () => {
	const good = [
		'.a { transition: transform 200ms ease-out, opacity 160ms ease-in-out 500ms; }',
		'.a { transition: transform var(--tempo-drawer) var(--tempo-glide); }',
		'.a { animation: spin 1s linear infinite; }',
		'.a { transform: scale(0.95); } .b { transform: scaleX(0); } .c { scale: 0.9 }',
		'.a { transition: opacity 200ms cubic-bezier(0.77, 0, 0.175, 1); }',
		'gsap.to(a, { duration: 0.2, ease: "power2.inOut" }); gsap.to(b, { duration: 2, repeat: -1 })',
		'<b class="duration-200 ease-in-out scale-95">ease-in is a word here</b>',
		'/* transition: all 900ms ease-in */'
	];
	for (const source of good) assert.deepEqual(rules(source), [], source);
});

test('can be told to skip a line', () => {
	assert.deepEqual(rules('/* tempo-ignore: onboarding, seen once */\n.a { transition: opacity 900ms; }'), []);
});

test('reports the right place', () => {
	const [found] = lint('.a {\n  transition: opacity 500ms;\n}');
	assert.deepEqual([found.line, found.column, found.raw], [2, 23, '500ms']);
});

test('the tokens follow the rules', () => assert.deepEqual(lint(readFileSync(new URL('../tempo.css', import.meta.url), 'utf8')), []));
