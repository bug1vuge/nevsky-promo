// Промо-страница акционных квартир ЖК «Невский парк»

import './styles/main.css';
import { initCountdown } from './modules/countdown.js';
import { initCatalog } from './modules/catalog.js';
import { initFlatDialog } from './modules/flat-dialog.js';
import { initLeadDialog } from './modules/dialogs.js';
import { initForms, bindForm } from './modules/forms.js';
import { initMotion, revealCards, showCards, refresh } from './modules/motion.js';

document.documentElement.classList.add('js');

initCountdown();
initForms();
initLeadDialog(bindForm);
initCatalog({
	onUpdate: ({ first, shown }) => {
		// первая отрисовка — карточки проявляются при прокрутке; дальше их анимирует Flip
		if (first) revealCards(shown);
		else showCards(shown);
	},
	// список поменял высоту — пересчитываем точки срабатывания анимаций ниже по странице
	onSettle: refresh,
});
initMotion();
initFlatDialog();
