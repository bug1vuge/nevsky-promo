// Полоса прогресса под рядами с боковым скроллом (телефоны и планшеты).
// Показывает, какая часть ряда видна и где вы сейчас — подсказка, что карточки листаются.

const rows = new Set();

function paint(row, bar) {
	const max = row.scrollWidth - row.clientWidth;
	const visible = row.scrollWidth ? row.clientWidth / row.scrollWidth : 1;
	bar.classList.toggle('is-static', max <= 1);
	bar.style.setProperty('--w', Math.min(1, visible).toFixed(4));
	// thumb сдвигается на (1 − видимая доля) своей ширины… в долях от собственной ширины
	const progress = max > 0 ? row.scrollLeft / max : 0;
	bar.style.setProperty('--x', ((progress * (1 - visible)) / Math.max(visible, .0001)).toFixed(4));
}

export function initHscroll() {
	document.querySelectorAll('.hscroll').forEach((row) => {
		const bar = document.createElement('div');
		bar.className = `hscroll-bar${row.closest('.about') ? ' hscroll-bar--light' : ''}`;
		bar.setAttribute('aria-hidden', 'true');
		bar.append(document.createElement('i'));
		row.after(bar);

		let frame = 0;
		const update = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(() => paint(row, bar)); };
		row.addEventListener('scroll', update, { passive: true });
		new ResizeObserver(update).observe(row);
		row._hscrollUpdate = update;
		rows.add(row);
		update();
	});
}

// Пересчитать после изменения содержимого (фильтр квартир)
export const refreshHscroll = () => rows.forEach((row) => row._hscrollUpdate());
