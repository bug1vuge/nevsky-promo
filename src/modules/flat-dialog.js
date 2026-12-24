// Окно квартиры. У каждой квартиры свой адрес (#flat-981): ссылку можно
// переслать, а кнопка «Назад» на телефоне закрывает окно, а не уводит со страницы.

import { flats, PROMO_DEADLINE } from '../data/flats.js';
import { rub, area, roomsTitle, monthly, escape } from './format.js';
import { planSrc, PLAN_FALLBACK } from './catalog.js';
import { bindForm } from './forms.js';
import { openDialog, closeDialog } from './dialogs.js';

const RATE = 6;
const deadline = new Date(PROMO_DEADLINE).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', timeZone: 'Europe/Kaliningrad' });

function sheetHTML(f) {
	const save = f.priceOld - f.price;
	const specs = [
		['Площадь', area(f.area)],
		['Этаж', f.floor],
		['Квартира', `№ ${f.number}`],
		['Дом', f.house],
		['Очередь', f.queue],
		f.kitchen ? ['Кухня', area(f.kitchen)] : ['Подъезд', f.section],
	];
	return `
		<div class="sheet__plan">
			<button class="sheet__plan-btn" type="button" aria-pressed="false" aria-label="Увеличить планировку" data-zoom>
				<img src="${planSrc(f)}" alt="Планировка: ${escape(roomsTitle(f.rooms))}, ${escape(area(f.area))}" width="800" height="640" decoding="async">
			</button>
			<div class="sheet__plan-tools">
				<span class="badge badge--sale">−${f.discount}% до ${deadline}</span>
				<button class="sheet__close" type="button" data-close aria-label="Закрыть"><svg class="i"><use href="#i-close"/></svg></button>
			</div>
		</div>
		<div class="sheet__info">
			<div class="sheet__top">
				<h2 class="sheet__title" id="flat-title">${roomsTitle(f.rooms)}, ${area(f.area)}</h2>
			</div>
			<div class="sheet__price">
				<div class="sheet__price-row"><b>${rub(f.price)}</b><s>${rub(f.priceOld)}</s></div>
				<p>Выгода ${rub(save)} — цена зафиксирована до ${deadline}</p>
			</div>
			<p class="perk"><svg class="i" aria-hidden="true"><use href="#i-check"/></svg>${escape(f.perk)}</p>
			<dl class="specs">${specs.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>

			<div class="calc" data-calc>
				<div class="calc__head"><h3>Платёж в ипотеку</h3><span>семейная, ${RATE}%</span></div>
				<label class="calc__row"><span>Первый взнос <output data-o="down"></output></span><input type="range" min="20" max="90" step="5" value="20" data-i="down"></label>
				<label class="calc__row"><span>Срок <output data-o="years"></output></span><input type="range" min="5" max="30" step="1" value="30" data-i="years"></label>
				<div class="calc__result"><span>Ежемесячно</span><b data-o="monthly"></b></div>
			</div>

			<form class="form" data-form="Квартира № ${escape(f.number)}, ${escape(roomsTitle(f.rooms))}, ${escape(area(f.area))}" novalidate>
				<p class="sheet__form-title">Забронировать по акционной цене</p>
				<label class="field"><span>Имя</span><input name="name" autocomplete="name" placeholder="Как к вам обращаться" required></label>
				<label class="field"><span>Телефон</span><input name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="+7 (___) ___-__-__" required data-phone></label>
				<button class="btn btn--dark btn--wide" type="submit">Отправить заявку</button>
				<p class="form__note">Нажимая кнопку, вы соглашаетесь с обработкой персональных данных.</p>
			</form>
			<button class="sheet__share" type="button" data-share><svg class="i" aria-hidden="true"><use href="#i-share"/></svg><span>Скопировать ссылку на квартиру</span></button>
		</div>`;
}

function bindCalc(root, f) {
	const down = root.querySelector('[data-i="down"]');
	const years = root.querySelector('[data-i="years"]');
	const paint = (input) => input.style.setProperty('--p', `${((input.value - input.min) / (input.max - input.min)) * 100}%`);
	const update = () => {
		const share = down.value / 100;
		root.querySelector('[data-o="down"]').textContent = `${down.value}% · ${rub(f.price * share)}`;
		root.querySelector('[data-o="years"]').textContent = `${years.value} лет`;
		root.querySelector('[data-o="monthly"]').textContent = rub(monthly(f.price, { downShare: share, rate: RATE, years: Number(years.value) }));
		paint(down); paint(years);
	};
	root.addEventListener('input', update);
	update();
}

export function initFlatDialog() {
	const dialog = document.querySelector('[data-flat-dialog]');
	const body = dialog.querySelector('[data-flat-body]');
	let current = null;
	// окно открывается и закрывается через историю — не даём браузеру прокручивать страницу при этом
	if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

	const idFromHash = () => Number((location.hash.match(/^#flat-(\d+)$/) || [])[1]);

	function render(f) {
		body.innerHTML = sheetHTML(f);
		const img = body.querySelector('.sheet__plan img');
		img.addEventListener('error', () => { img.src = PLAN_FALLBACK; }, { once: true });
		const zoom = body.querySelector('[data-zoom]');
		zoom.addEventListener('click', (e) => {
			const on = zoom.getAttribute('aria-pressed') !== 'true';
			zoom.setAttribute('aria-pressed', String(on));
			zoom.setAttribute('aria-label', on ? 'Уменьшить планировку' : 'Увеличить планировку');
			// увеличиваем в точке клика — удобно рассматривать нужную комнату
			const r = img.getBoundingClientRect();
			img.style.transformOrigin = on ? `${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%` : '';
		});
		body.querySelector('[data-close]').addEventListener('click', () => close());
		body.querySelector('[data-share]').addEventListener('click', async (e) => {
			const label = e.currentTarget.querySelector('span');
			try { await navigator.clipboard.writeText(location.href); label.textContent = 'Ссылка скопирована'; }
			catch { label.textContent = location.href; }
		});
		bindCalc(body.querySelector('[data-calc]'), f);
		bindForm(body.querySelector('form'));
	}

	function show(id) {
		const f = flats.find((x) => x.id === id);
		if (!f) return;
		if (current !== id) render(f);
		current = id;
		body.scrollTop = 0;
		body.querySelector('.sheet__info').scrollTop = 0;
		openDialog(dialog);
	}

	function close() {
		if (idFromHash()) history.back(); // уберёт #flat-… и закроет окно через popstate
		else closeDialog(dialog);
	}

	// Клик по карточке: открываем окно и добавляем шаг в историю
	document.addEventListener('click', (e) => {
		const card = e.target.closest('[data-flat]');
		if (!card || e.metaKey || e.ctrlKey) return;
		e.preventDefault();
		const id = Number(card.dataset.flat);
		history.pushState({ flat: id }, '', `#flat-${id}`);
		show(id);
	});

	window.addEventListener('popstate', () => {
		const id = idFromHash();
		if (id) show(id);
		else if (dialog.open) closeDialog(dialog);
	});

	// Esc и клик по фону
	dialog.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
	dialog.addEventListener('click', (e) => { if (e.target === dialog) close(); });

	// Открыли страницу по прямой ссылке на квартиру
	const initial = idFromHash();
	if (initial) {
		history.replaceState(null, '', location.pathname + location.search);
		history.pushState({ flat: initial }, '', `#flat-${initial}`);
		show(initial);
	}
}
