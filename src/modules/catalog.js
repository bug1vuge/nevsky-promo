// Каталог акционных квартир: фильтры, сортировка, «Показать ещё».
// Перестроение списка анимируется через GSAP Flip — карточки плавно
// переезжают на новые места, а не перерисовываются скачком.

import { gsap } from 'gsap';
import { Flip } from 'gsap/Flip';
import { flats } from '../data/flats.js';
import { rub, mln, area, plural, roomsTitle, monthly, escape } from './format.js';

gsap.registerPlugin(Flip);

const PAGE = 9;
// на телефонах и планшетах квартиры листаются вбок — показываем все сразу, без «Показать ещё»
const compact = matchMedia('(max-width: 1024px)');
const pageSize = () => (compact.matches ? Infinity : PAGE);
const STEP_PRICE = 100000;

export const planSrc = (flat) => `./plans/${flat.plan}`;

// Заглушка на случай, если планировка не загрузилась
export const PLAN_FALLBACK = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><g fill="none" stroke="#c9cbca" stroke-width="6"><rect x="70" y="40" width="260" height="220" rx="4"/><path d="M70 150h120V40M190 150v110M250 150h80"/></g><text x="200" y="290" text-anchor="middle" font-family="Arial" font-size="18" fill="#9a9c9b">Планировка по запросу</text></svg>')}`;

function cardHTML(f) {
	const save = f.priceOld - f.price;
	return `
		<a class="card" href="#flat-${f.id}" data-flat="${f.id}" aria-label="${escape(`${roomsTitle(f.rooms)}, ${area(f.area)}, ${rub(f.price)}`)}">
			<div class="card__plan">
				<img src="${planSrc(f)}" alt="Планировка: ${escape(roomsTitle(f.rooms))}, ${escape(area(f.area))}" loading="lazy" decoding="async" width="400" height="320" data-plan-img>
				<div class="card__badges">
					<span class="badge badge--sale">−${f.discount}%</span>
					<span class="badge badge--muted">кв. ${escape(f.number)}</span>
				</div>
			</div>
			<div class="card__body">
				<p class="card__meta">${f.floor} этаж · дом ${f.house} · ${f.queue} очередь</p>
				<h3 class="card__title">${roomsTitle(f.rooms)}, ${area(f.area)}</h3>
				<p class="card__price"><b>${rub(f.price)}</b><s>${rub(f.priceOld)}</s></p>
				<p class="card__benefit">Выгода ${rub(save)} · ${escape(f.perk)}</p>
				<div class="card__foot">
					<p class="card__monthly"><b>≈ ${rub(monthly(f.price))}/мес</b>семейная ипотека 6%</p>
					<span class="card__arrow" aria-hidden="true"><svg class="i"><use href="#i-arrow"/></svg></span>
				</div>
			</div>
		</a>`;
}

export function initCatalog({ onUpdate, onSettle } = {}) {
	const list = document.querySelector('[data-cards]');
	const form = document.querySelector('[data-filters]');
	if (!list || !form) return;

	const moreBtn = document.querySelector('[data-more]');
	const moreCount = document.querySelector('[data-more-count]');
	const empty = document.querySelector('[data-empty]');
	const found = document.querySelector('[data-found]');
	const foundWord = document.querySelector('[data-found-word]');
	const resetBtn = form.querySelector('[data-reset]');

	// Карточки создаём один раз и дальше только переставляем
	const items = new Map(flats.map((f) => {
		const li = document.createElement('li');
		li.innerHTML = cardHTML(f).trim();
		li.querySelector('[data-plan-img]').addEventListener('error', (e) => { e.target.src = PLAN_FALLBACK; }, { once: true });
		return [f.id, li];
	}));

	// Диапазоны ползунков считаем по данным
	const prices = flats.map((f) => f.price), areas = flats.map((f) => f.area);
	const ranges = {
		budget: { min: Math.floor(Math.min(...prices) / STEP_PRICE) * STEP_PRICE, max: Math.ceil(Math.max(...prices) / STEP_PRICE) * STEP_PRICE, step: STEP_PRICE, fmt: mln, def: 'max' },
		area: { min: Math.floor(Math.min(...areas)), max: Math.floor(Math.max(...areas)), step: 1, fmt: (v) => area(v), def: 'min' },
	};
	for (const [name, r] of Object.entries(ranges)) {
		const input = form.querySelector(`[data-range="${name}"]`);
		Object.assign(input, { min: r.min, max: r.max, step: r.step });
		input.defaultValue = r.def === 'max' ? r.max : r.min;
		input.value = input.defaultValue;
		r.input = input;
		r.out = form.querySelector(`[data-out="${name}"]`);
	}

	let limit = pageSize();
	let first = true;
	let flip = null; // текущая анимация перестановки

	const paintRange = (r) => {
		const p = ((r.input.value - r.min) / (r.max - r.min)) * 100;
		r.input.style.setProperty('--p', `${p}%`);
		r.out.textContent = r.fmt(Number(r.input.value));
	};

	function currentList() {
		const data = new FormData(form);
		const rooms = data.get('rooms');
		const budget = Number(data.get('budget'));
		const minArea = Number(data.get('area'));
		const sort = data.get('sort');
		const res = flats.filter((f) => (rooms === 'all' || f.rooms === Number(rooms)) && f.price <= budget && f.area >= minArea);
		const by = {
			price: (a, b) => a.price - b.price,
			'price-desc': (a, b) => b.price - a.price,
			discount: (a, b) => (b.priceOld - b.price) - (a.priceOld - a.price),
			area: (a, b) => b.area - a.area,
		}[sort];
		return res.sort(by);
	}

	function isDefault() {
		const data = new FormData(form);
		return data.get('rooms') === 'all' && data.get('sort') === 'price'
			&& Number(data.get('budget')) === ranges.budget.max && Number(data.get('area')) === ranges.area.min;
	}

	function render({ animate = true } = {}) {
		Object.values(ranges).forEach(paintRange);
		const res = currentList();
		const shown = res.slice(0, limit);
		// если предыдущая перестановка ещё идёт — мгновенно доводим её до конца,
		// иначе карточки останутся «вынутыми» из потока и каталог схлопнется
		flip?.progress(1);
		const state = animate && !first ? Flip.getState(list.children) : null;

		const keep = new Set(shown.map((f) => f.id));
		items.forEach((li, id) => { if (!keep.has(id)) li.hidden = true; });
		shown.forEach((f) => { const li = items.get(f.id); li.hidden = false; list.append(li); });

		if (state) {
			flip = Flip.from(state, {
				duration: .7,
				ease: 'power3.inOut',
				// оставшиеся карточки едут на новые места, не выпадая из потока — высота каталога
				// всегда соответствует новому списку и следующий блок не наезжает;
				// из потока выносятся только исчезающие карточки, пока растворяются
				absolute: false,
				absoluteOnLeave: true,
				nested: true,
				onEnter: (els) => gsap.fromTo(els, { opacity: 0, scale: .92, y: 30 }, { opacity: 1, scale: 1, y: 0, duration: .6, ease: 'power3.out', stagger: .04 }),
				onLeave: (els) => gsap.to(els, { opacity: 0, scale: .92, duration: .4, ease: 'power2.in' }),
				// высоту каталога пересчитываем, когда карточки встали на места
				onComplete: () => onSettle?.(),
			});
		} else if (!first) {
			onSettle?.();
		}

		found.textContent = res.length;
		foundWord.textContent = plural(res.length, ['квартира', 'квартиры', 'квартир']);
		empty.hidden = res.length > 0;
		const rest = res.length - shown.length;
		moreBtn.hidden = rest <= 0;
		moreCount.textContent = rest > 0 ? `(${Math.min(rest, PAGE)} из ${rest})` : '';
		resetBtn.disabled = isDefault(); // кнопка всегда на месте, активна только когда есть что сбрасывать
		onUpdate?.({ first, shown: shown.map((f) => items.get(f.id)) });
		first = false;
	}

	// Ползунок при перетаскивании шлёт десятки событий: подпись обновляем сразу,
	// а список перестраиваем, когда движение на мгновение остановилось
	let timer = 0;
	form.addEventListener('input', (e) => {
		limit = pageSize();
		clearTimeout(timer);
		if (e.target.type === 'range') {
			Object.values(ranges).forEach(paintRange);
			timer = setTimeout(render, 180);
		} else {
			render();
		}
	});
	form.addEventListener('submit', (e) => e.preventDefault());
	form.addEventListener('reset', () => requestAnimationFrame(() => { limit = pageSize(); render(); }));
	compact.addEventListener('change', () => { limit = pageSize(); render({ animate: false }); });
	document.querySelector('[data-reset-all]')?.addEventListener('click', () => form.reset());
	moreBtn.addEventListener('click', () => { limit += PAGE; render(); });

	// после смены фильтра ряд квартир на телефоне возвращаем к началу
	form.addEventListener('change', () => { if (compact.matches) list.scrollTo({ left: 0, behavior: 'smooth' }); });

	render({ animate: false });
}
