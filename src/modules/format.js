// Форматирование чисел, цен и слов для русского языка

const nf = new Intl.NumberFormat('ru-RU');

export const rub = (n) => `${nf.format(Math.round(n))} ₽`;
export const mln = (n) => `${(n / 1e6).toLocaleString('ru-RU', { maximumFractionDigits: 2 })} млн ₽`;
export const area = (n) => `${n.toLocaleString('ru-RU', { maximumFractionDigits: 2 })} м²`;

// plural(5, ['квартира', 'квартиры', 'квартир']) → 'квартир'
export function plural(n, [one, few, many]) {
	const m10 = n % 10, m100 = n % 100;
	if (m10 === 1 && m100 !== 11) return one;
	if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
	return many;
}

export const roomsTitle = (rooms) => `${rooms}-комнатная`;

// Ежемесячный платёж по аннуитету
export function monthly(price, { downShare = 0.2, rate = 6, years = 30 } = {}) {
	const credit = price * (1 - downShare);
	const r = rate / 100 / 12;
	const n = years * 12;
	return credit * (r / (1 - (1 + r) ** -n));
}

export const escape = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
