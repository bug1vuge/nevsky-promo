// Формы заявок: маска телефона, проверка, отправка.
// База не подключена: если ENDPOINT пустой, заявка не уходит, а показывается
// «спасибо» — чтобы было видно, как это работает. Для боевого режима укажите
// адрес обработчика (например, обработчик форм основного сайта ЖК).

const ENDPOINT = '';

function formatPhone(value) {
	let d = value.replace(/\D/g, '');
	if (d.startsWith('8')) d = `7${d.slice(1)}`;
	if (!d.startsWith('7')) d = `7${d}`;
	d = d.slice(0, 11);
	const p = [d.slice(1, 4), d.slice(4, 7), d.slice(7, 9), d.slice(9, 11)];
	let out = '+7';
	if (p[0]) out += ` (${p[0]}`;
	if (p[0].length === 3) out += ')';
	if (p[1]) out += ` ${p[1]}`;
	if (p[2]) out += `-${p[2]}`;
	if (p[3]) out += `-${p[3]}`;
	return out;
}

const phoneOk = (v) => v.replace(/\D/g, '').length === 11;

function setInvalid(input, bad) {
	input.closest('.field').classList.toggle('is-invalid', bad);
	input.setAttribute('aria-invalid', String(bad));
}

export function bindForm(form) {
	if (!form || form.dataset.bound) return;
	form.dataset.bound = '1';
	const phone = form.querySelector('[data-phone]');
	const name = form.querySelector('[name="name"]');

	phone.addEventListener('focus', () => { if (!phone.value) phone.value = '+7 '; });
	phone.addEventListener('blur', () => { if (phone.value.trim() === '+7') phone.value = ''; });
	phone.addEventListener('input', () => { phone.value = formatPhone(phone.value); setInvalid(phone, false); });
	name.addEventListener('input', () => setInvalid(name, false));

	form.addEventListener('submit', async (e) => {
		e.preventDefault();
		const badName = !name.value.trim();
		const badPhone = !phoneOk(phone.value);
		setInvalid(name, badName);
		setInvalid(phone, badPhone);
		if (badName || badPhone) {
			(badName ? name : phone).focus();
			form.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(0)' }], { duration: 300 });
			return;
		}

		const btn = form.querySelector('[type="submit"]');
		btn.disabled = true;
		btn.textContent = 'Отправляем…';
		const payload = { subject: form.dataset.form, name: name.value.trim(), phone: phone.value, page: location.href };
		try {
			if (ENDPOINT) {
				const res = await fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
				if (!res.ok) throw new Error(res.status);
			} else {
				await new Promise((r) => setTimeout(r, 700));
			}
			form.outerHTML = `
				<div class="form-done" role="status">
					<span class="form-done__icon"><svg class="i" aria-hidden="true"><use href="#i-check"/></svg></span>
					<h3>Заявка принята</h3>
					<p>Спасибо, ${name.value.trim().replace(/[<>&"]/g, '')}! Менеджер перезвонит в рабочее время: пн–пт 10:00–17:00, сб 10:00–16:00.</p>
				</div>`;
		} catch {
			btn.disabled = false;
			btn.textContent = 'Не отправилось — попробовать ещё раз';
		}
	});
}

export const initForms = () => document.querySelectorAll('form[data-form]').forEach(bindForm);
