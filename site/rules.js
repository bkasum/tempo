// The eight rules, their previews, and how each preview plays.

const items = (...names) => names.map((name) => `<li>${name}</li>`).join('');
const menu = `<div class="anchor"><span class="menu-button">Share</span><ul class="menu">${items('Copy link', 'Send to a friend', 'Export as PDF')}</ul></div>`;

const ARTICLE = 'https://emilkowal.ski/ui/great-animations';
const SKILL = 'https://github.com/emilkowalski/skills';

let speed = 1;
export const setSpeed = (value) => (speed = value);

/** Run at the chosen speed. Reading animations also flushes styles, so new ones are included. */
const pace = (stage) => {
	for (const animation of stage.getAnimations({ subtree: true })) animation.playbackRate = speed;
};
const wait = (ms) => new Promise((done) => setTimeout(done, ms / speed));

/** A short gap while closed, so the eye sees it start. */
const open = async (stage, current) => {
	stage.classList.remove('on');
	await wait(140);
	if (!current()) return;
	stage.classList.add('on');
	pace(stage);
};
const moveTo = (stage, index) => {
	stage.dataset.i = index;
	stage.style.setProperty('--i', index);
	pace(stage);
};

const toggleLauncher = (stage) => {
	if (stage.classList.toggle('on')) stage.querySelector('p span').textContent = '';
	const key = stage.querySelector('.key');
	key.classList.add('down');
	setTimeout(() => key.classList.remove('down'), 120 / speed);
	pace(stage);
};

export const rules = [
	{
		id: 'skip',
		source: ['Emil on purpose', ARTICLE],
		title: 'Skip what people do all day',
		why: 'People open a launcher from the keyboard hundreds of times a day. Press <kbd>K</kbd> a few times and feel which one you wait for.',
		bad: '500ms ease-in-out on every open',
		good: '0ms, no transition',
		html: `<div class="launcher"><p><span></span></p><ul>${items('Invoices', 'Invite team')}</ul></div><kbd class="key">K</kbd>`,
		startsOpen: true,
		key: 'k',
		toggle: toggleLauncher,
		async play(stage, current) {
			if (stage.classList.contains('on')) toggleLauncher(stage);
			await wait(600);
			for (let i = 0; i < 3 && current(); i++) {
				toggleLauncher(stage);
				for (const typed of ['i', 'in', 'inv']) {
					await wait(130);
					if (!current()) return;
					stage.querySelector('p span').textContent = typed;
				}
				await wait(260);
				if (!current() || i === 2) return;
				toggleLauncher(stage);
				await wait(550);
			}
		}
	},
	{
		id: 'start',
		source: ['Emil on easing', ARTICLE],
		title: 'Start fast',
		why: 'Both menus take 260ms. Halfway through, the right one is 90% open and the wrong one is 3%. That early movement is why it feels quicker.',
		bad: 'cubic-bezier(0.7, 0, 0.84, 0) over 260ms', // tempo-ignore: caption
		good: 'cubic-bezier(0.3, 0.8, 0.4, 1) over 260ms',
		html: menu,
		startsOpen: true,
		play: open
	},
	{
		id: 'short',
		source: ['Emil on speed', ARTICLE],
		title: 'Stay under 300ms',
		why: 'People are waiting to do the next thing. Only drawers and dialogs earn more time.',
		bad: 'translateX over 650ms',
		good: 'translateX over 260ms',
		html: '<div class="tabs"><i></i><span>Day</span><span>Week</span><span>Year</span></div>',
		play: (stage) => moveTo(stage, (Number(stage.dataset.i ?? 0) + 1) % 3)
	},
	{
		id: 'zero',
		source: ['Emil on scale', SKILL],
		title: 'Never appear from nothing',
		why: 'Real things have a size before you notice them. Start at scale(0.9) and fade in.',
		bad: 'scale(0) to scale(1)', // tempo-ignore: caption
		good: 'scale(0.9) to scale(1), opacity 0 to 1',
		html: '<div class="card"><strong>Invite sent</strong>Mara will get an email.</div>',
		startsOpen: true,
		play: open
	},
	{
		id: 'origin',
		source: ['Emil on origin', SKILL],
		title: 'Grow from the source',
		why: 'A menu belongs to the button that opened it, so it should come from there. Dialogs stay centered.',
		bad: 'transform-origin: center',
		good: 'transform-origin: 24px 0, under the button',
		html: menu,
		startsOpen: true,
		play: open
	},
	{
		id: 'interrupt',
		source: ['Emil on interruption', ARTICLE],
		title: 'Let people change their mind',
		why: 'Someone opens this drawer, then closes it halfway. A transition turns around. A keyframe jumps to the end first. Slowed down here so you can see it.',
		bad: '@keyframes restart from fully open',
		good: 'transition reverses from its current translateY',
		html: '<span class="menu-button">Open</span><div class="drawer"><strong>Filters</strong></div>',
		async play(stage, current) {
			const button = stage.querySelector('.menu-button');
			const click = (label) => {
				button.textContent = label;
				button.classList.add('down');
				setTimeout(() => button.classList.remove('down'), 160 / speed);
			};
			stage.classList.remove('on', 'opened', 'closed');
			await wait(300);
			if (!current()) return;
			stage.classList.add('on', 'opened');
			click('Close');
			pace(stage);
			await wait(800);
			if (!current()) return;
			stage.classList.remove('on', 'opened');
			stage.classList.add('closed');
			click('Open');
			pace(stage);
		}
	},
	{
		id: 'press',
		source: ['Emil on buttons', SKILL],
		title: 'Answer the press',
		why: 'Both buttons change color. The right one also scales to 0.97, so it feels pushed. Try them yourself.',
		bad: 'Color only, stays at scale(1)',
		good: 'Color plus scale(0.97) in 120ms',
		html: '<button type="button" class="menu-button">Save</button>',
		async play(stage) {
			stage.classList.add('on');
			pace(stage);
			await wait(200);
			stage.classList.remove('on');
			pace(stage);
		}
	},
	{
		id: 'calm',
		source: ['Emil on accessibility', ARTICLE],
		title: 'Respect reduced motion',
		why: 'Movement makes some people feel sick. When their device asks for less, keep the fade and drop the rest.',
		bad: 'Slides 130% over 700ms with a bounce',
		good: 'opacity 0 to 1 over 200ms, no movement',
		html: '<div class="card"><strong>Invite sent</strong>Mara will get an email.</div>',
		startsOpen: true,
		play: open
	}
];
