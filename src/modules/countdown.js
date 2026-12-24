// Один общий таймер до конца акции (а не по тикающему таймеру в каждой карточке)

import { PROMO_DEADLINE } from '../data/flats.js';
import { plural } from './format.js';

const WORDS = { d: ['день', 'дня', 'дней'], h: ['час', 'часа', 'часов'], m: ['минута', 'минуты', 'минут'] };

export function initCountdown() {
	const root = document.querySelector('[data-countdown]');
	if (!root) return;
	const end = new Date(PROMO_DEADLINE).getTime();
	const cells = { d: root.querySelector('[data-cd="d"]'), h: root.querySelector('[data-cd="h"]'), m: root.querySelector('[data-cd="m"]') };
	const pad = (n) => String(n).padStart(2, '0');

	const tick = () => {
		const left = Math.max(0, end - Date.now());
		const d = Math.floor(left / 864e5), h = Math.floor(left / 36e5) % 24, m = Math.floor(left / 6e4) % 60;
		const values = { d, h, m };
		for (const k in values) {
			const text = pad(values[k]);
			if (cells[k].textContent !== text) cells[k].textContent = text;
			cells[k].nextElementSibling.textContent = plural(values[k], WORDS[k]);
		}
		if (!left) clearInterval(timer);
	};
	const timer = setInterval(tick, 15000);
	tick();
}
