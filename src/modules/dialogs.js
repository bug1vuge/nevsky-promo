// Открытие и закрытие <dialog> с анимацией и остановкой плавной прокрутки страницы

let lenis = null;
export const setLenis = (instance) => { lenis = instance; };

export function openDialog(dialog) {
	if (dialog.open) return;
	dialog.classList.remove('is-closing');
	dialog.showModal();
	lenis?.stop();
	document.documentElement.style.overflow = 'hidden';
}

export function closeDialog(dialog) {
	if (!dialog.open || dialog.classList.contains('is-closing')) return;
	dialog.classList.add('is-closing');
	const done = () => {
		dialog.classList.remove('is-closing');
		dialog.close();
		if (!document.querySelector('dialog[open]')) {
			document.documentElement.style.overflow = '';
			lenis?.start();
		}
	};
	if (matchMedia('(prefers-reduced-motion: reduce)').matches) return done();
	dialog.addEventListener('animationend', done, { once: true });
}

// Общее окно заявки: кнопки [data-lead-open="Тема заявки"]
export function initLeadDialog(bindForm) {
	const dialog = document.querySelector('[data-lead-dialog]');
	const title = dialog.querySelector('[data-lead-title]');
	const form = dialog.querySelector('form');
	const formHTML = form.outerHTML;

	document.addEventListener('click', (e) => {
		const btn = e.target.closest('[data-lead-open]');
		if (!btn) return;
		title.textContent = btn.dataset.leadOpen;
		// каждый раз свежая форма (после успешной отправки вместо неё стоит «спасибо»)
		const current = dialog.querySelector('form, .form-done');
		current.outerHTML = formHTML;
		const fresh = dialog.querySelector('form');
		fresh.dataset.form = btn.dataset.leadOpen;
		bindForm(fresh);
		openDialog(dialog);
		setTimeout(() => fresh.querySelector('input')?.focus({ preventScroll: true }), 350);
	});

	dialog.querySelector('[data-close]').addEventListener('click', () => closeDialog(dialog));
	dialog.addEventListener('cancel', (e) => { e.preventDefault(); closeDialog(dialog); });
	dialog.addEventListener('click', (e) => { if (e.target === dialog) closeDialog(dialog); });
}
