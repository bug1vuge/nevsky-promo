// Анимации страницы: плавная прокрутка (Lenis) + GSAP ScrollTrigger.
// Анимируем только transform и opacity — так движение остаётся плавным и на телефонах.

import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { setLenis } from './dialogs.js';

gsap.registerPlugin(ScrollTrigger);

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mm = gsap.matchMedia();

// ---------- Плавная прокрутка ----------
function initScroll() {
	if (reduced) return null;
	const lenis = new Lenis({
		duration: 1.15,
		easing: (t) => 1 - Math.pow(1 - t, 4),
		prevent: (node) => !!node.closest?.('dialog, [data-lenis-prevent]'),
	});
	lenis.on('scroll', ScrollTrigger.update);
	gsap.ticker.add((time) => lenis.raf(time * 1000));
	gsap.ticker.lagSmoothing(0);
	setLenis(lenis);

	// Пункты меню и другие якорные ссылки: плавный переход с мягким разгоном и торможением.
	// Время зависит от расстояния — на соседний блок быстро, через всю страницу без «пролёта».
	const easeInOut = (t) => -(Math.cos(Math.PI * t) - 1) / 2; // синусоида: без рывка на старте, финише и в середине пути
	document.addEventListener('click', (e) => {
		const a = e.target.closest('a[href^="#"]');
		const id = a?.getAttribute('href');
		if (!id || id === '#' || id.startsWith('#flat-')) return;
		const section = id === '#top' ? null : document.querySelector(id);
		if (id !== '#top' && !section) return;
		e.preventDefault();

		// останавливаемся на заголовке секции, чтобы над ним не было пустого отступа
		const heading = section?.querySelector('h2');
		const target = section ? (heading && !section.matches('footer') ? heading : section) : 0;
		const offset = section ? -Math.round(innerHeight * .04) : 0;
		const to = target === 0 ? 0 : target.getBoundingClientRect().top + window.scrollY;
		const duration = Math.min(2.4, Math.max(.9, .6 + Math.abs(to - window.scrollY) / 2400));

		document.documentElement.dataset.navScroll = ''; // шапка не прячется, пока едем по клику из меню
		lenis.scrollTo(target, {
			offset,
			duration,
			easing: easeInOut,
			onComplete: () => delete document.documentElement.dataset.navScroll,
		});
		history.replaceState(null, '', id === '#top' ? location.pathname + location.search : id);
	});
	return lenis;
}

// ---------- Шапка: прячется при прокрутке вниз, возвращается при прокрутке вверх ----------
function initHeader() {
	const header = document.querySelector('[data-header]');
	const dock = document.querySelector('[data-dock]');
	const hero = document.querySelector('.hero');
	let last = window.scrollY;
	// Обычное событие прокрутки, а не ScrollTrigger: при пересчёте анимаций (например, после
	// фильтрации) GSAP на мгновение сбрасывает прокрутку в 0 — шапка не должна на это реагировать
	const update = () => {
		const y = window.scrollY;
		header.classList.toggle('is-solid', y > 40);
		if (y !== last) {
			header.classList.toggle('is-hidden', y > 400 && y > last && !document.querySelector('dialog[open]') && !('navScroll' in document.documentElement.dataset));
		}
		dock?.classList.toggle('is-visible', y > hero.offsetHeight - 120);
		last = y;
	};
	window.addEventListener('scroll', update, { passive: true });
	ScrollTrigger.addEventListener('refresh', update);
	update();
}

// ---------- Нарезка заголовков на слова ----------
function splitWords(el) {
	const walk = (node) => {
		[...node.childNodes].forEach((child) => {
			if (child.nodeType === 3) {
				const frag = document.createDocumentFragment();
				child.textContent.split(/(\s+)/).forEach((part) => {
					if (!part) return;
					if (/^\s+$/.test(part)) { frag.append(part); return; }
					const outer = document.createElement('span');
					outer.className = 'split-word';
					const inner = document.createElement('span');
					inner.textContent = part;
					outer.append(inner);
					frag.append(outer);
				});
				child.replaceWith(frag);
			} else if (child.nodeType === 1 && !child.classList.contains('accent')) {
				walk(child);
			} else if (child.nodeType === 1) {
				const outer = document.createElement('span');
				outer.className = 'split-word';
				child.replaceWith(outer);
				outer.append(child);
				child.style.display = 'inline-block';
			}
		});
	};
	walk(el);
	return el.querySelectorAll('.split-word > *');
}

// ---------- Первый экран ----------
function initHero() {
	const tl = gsap.timeline({ defaults: { ease: 'expo.out' }, delay: .1 });
	tl.to('[data-hero-img]', { scale: 1, duration: 2.4, ease: 'power3.out' }, 0)
		.to('.hero__title [data-line]', { y: 0, duration: 1.4, stagger: .12 }, .25)
		.to('.hero [data-reveal]', { opacity: 1, y: 0, duration: 1.2, stagger: .1, startAt: { y: 30 } }, .7);

	// счётчики в панели
	document.querySelectorAll('[data-count]').forEach((el) => {
		const to = Number(el.dataset.count);
		const dec = Number(el.dataset.decimals || 0);
		const obj = { v: 0 };
		tl.to(obj, { v: to, duration: 1.8, ease: 'power2.out', onUpdate: () => { el.textContent = obj.v.toLocaleString('ru-RU', { minimumFractionDigits: dec, maximumFractionDigits: dec }); } }, 1);
	});

	// параллакс картинки и уход контента при прокрутке
	gsap.to('[data-hero-img]', { yPercent: 14, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
	gsap.to('.hero__content, .hero__panel', { y: -80, opacity: .2, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'center center', end: 'bottom top', scrub: true } });
}

// ---------- Бегущая строка: скорость откликается на прокрутку ----------
function initMarquee() {
	const track = document.querySelector('[data-marquee]');
	if (!track) return;
	track.innerHTML += track.innerHTML; // две копии для бесшовной петли
	const loop = gsap.to(track, { xPercent: -50, duration: 28, ease: 'none', repeat: -1 });
	let direction = 1;
	ScrollTrigger.create({
		onUpdate: (self) => {
			if (self.direction !== direction) direction = self.direction;
			const boost = Math.min(Math.abs(self.getVelocity()) / 300, 5);
			gsap.to(loop, { timeScale: direction * (1 + boost), duration: .3, overwrite: true });
			gsap.to(loop, { timeScale: direction, duration: 1.2, delay: .3 });
		},
	});
}

// ---------- Появление заголовков и блоков ----------
function initReveals() {
	document.querySelectorAll('[data-split]').forEach((title) => {
		const words = splitWords(title);
		gsap.from(words, { yPercent: 110, duration: 1.1, ease: 'expo.out', stagger: .06, scrollTrigger: { trigger: title, start: 'top 85%' } });
	});
	gsap.utils.toArray('[data-reveal]').filter((el) => !el.closest('.hero')).forEach((el) => {
		gsap.fromTo(el, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 1.1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 88%' } });
	});
	ScrollTrigger.batch('[data-card]', {
		start: 'top 88%',
		onEnter: (els) => gsap.fromTo(els, { opacity: 0, y: 60, rotate: 1.5 }, { opacity: 1, y: 0, rotate: 0, duration: 1.1, ease: 'expo.out', stagger: .1 }),
	});
	ScrollTrigger.batch('.about__facts li', {
		start: 'top 90%',
		onEnter: (els) => gsap.fromTo(els, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: .9, ease: 'power3.out', stagger: .08 }),
	});
}

// ---------- Наклон карточек условий за курсором ----------
function initTilt() {
	if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
	document.querySelectorAll('.offer').forEach((card) => {
		const rx = gsap.quickTo(card, 'rotationX', { duration: .6, ease: 'power3.out' });
		const ry = gsap.quickTo(card, 'rotationY', { duration: .6, ease: 'power3.out' });
		gsap.set(card, { transformPerspective: 900 });
		card.addEventListener('pointermove', (e) => {
			const r = card.getBoundingClientRect();
			ry(((e.clientX - r.left) / r.width - .5) * 10);
			rx(-((e.clientY - r.top) / r.height - .5) * 10);
		});
		card.addEventListener('pointerleave', () => { rx(0); ry(0); });
	});
}

// ---------- «О квартале»: горизонтальная лента, которую ведёт вертикальная прокрутка ----------
function initAbout() {
	mm.add('(min-width: 1025px)', () => {
		const rail = document.querySelector('[data-rail]');
		const pin = document.querySelector('.about__pin');
		const distance = () => Math.max(0, rail.scrollWidth - window.innerWidth);
		const tween = gsap.to(rail, {
			x: () => -distance(),
			ease: 'none',
			scrollTrigger: { trigger: pin, start: 'top top', end: () => `+=${distance()}`, pin: true, scrub: 1, invalidateOnRefresh: true, anticipatePin: 1 },
		});
		// лёгкий параллакс картинок внутри ленты
		rail.querySelectorAll('.place__media img').forEach((img) => {
			gsap.fromTo(img, { scale: 1.12 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: img.parentElement, containerAnimation: tween, start: 'left right', end: 'right left', scrub: true } });
		});
	});
}

// ---------- Шаги: линия прогресса заполняется по очереди ----------
function initSteps() {
	const steps = gsap.utils.toArray('.steps__list li');
	ScrollTrigger.batch(steps, {
		start: 'top 85%',
		onEnter: (els) => els.forEach((el, i) => {
			gsap.fromTo(el, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 1, ease: 'expo.out', delay: i * .15 });
			gsap.delayedCall(.2 + i * .15, () => el.style.setProperty('--fill', '100%'));
		}),
	});
}

// ---------- Фон блока заявки ----------
function initLead() {
	gsap.fromTo('.lead__bg', { yPercent: -8 }, { yPercent: 8, ease: 'none', scrollTrigger: { trigger: '.lead', start: 'top bottom', end: 'bottom top', scrub: true } });
}

// ---------- Карточки квартир: появление при прокрутке ----------
export function revealCards(cards) {
	const els = cards.map((li) => li.querySelector('.card'));
	if (reduced) { gsap.set(els, { opacity: 1 }); return; }
	ScrollTrigger.batch(els, {
		start: 'top 92%',
		once: true,
		onEnter: (batch) => gsap.fromTo(batch, { opacity: 0, y: 50 }, { opacity: 1, y: 0, duration: 1, ease: 'expo.out', stagger: .08 }),
	});
}
export const showCards = (cards) => gsap.set(cards.map((li) => li.querySelector('.card')), { opacity: 1 });
export const refresh = () => ScrollTrigger.refresh();

export function initMotion() {
	if (reduced) {
		gsap.set('[data-reveal], [data-card], .steps__list li, .about__facts li', { opacity: 1 });
		document.querySelectorAll('.steps__list li').forEach((el) => el.style.setProperty('--fill', '100%'));
		initHeader();
		return;
	}
	initScroll();
	initHeader();
	initHero();
	initMarquee();
	initReveals();
	initTilt();
	initAbout();
	initSteps();
	initLead();
	// пересчёт после загрузки шрифтов и картинок, чтобы точки срабатывания не съехали
	document.fonts?.ready.then(() => ScrollTrigger.refresh());
	window.addEventListener('load', () => ScrollTrigger.refresh());
}
