// Скачивает SVG-планировки акционных квартир с сайта ЖК в public/plans/.
// Запускается при сборке в GitHub Actions: в репозитории планировки не храним,
// а в готовую страницу они попадают локальными файлами (без ссылок на чужой домен).
// Если файл не скачался, страница покажет аккуратную заглушку вместо планировки.

import { mkdir, writeFile, access } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { flats } from '../src/data/flats.js';

const HOST = process.env.PLAN_HOST || 'https://xn--3-7sbppddt2ag.xn--p1ai'; // скайнекс3.рф
const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'plans');

const exists = (path) => access(path).then(() => true, () => false);

async function download(plan) {
	const target = join(root, plan);
	if (await exists(target)) return 'cached';
	for (let attempt = 1; attempt <= 3; attempt++) {
		try {
			const res = await fetch(`${HOST}/${plan}`, { signal: AbortSignal.timeout(20000) });
			if (!res.ok) throw new Error(`HTTP ${res.status}`);
			const svg = await res.text();
			if (!svg.includes('<svg')) throw new Error('не SVG');
			await mkdir(dirname(target), { recursive: true });
			await writeFile(target, svg);
			return 'ok';
		} catch (err) {
			if (attempt === 3) return `ошибка: ${err.message}`;
			await new Promise((r) => setTimeout(r, 1000 * attempt));
		}
	}
}

const plans = [...new Set(flats.map((f) => f.plan))];
const results = await Promise.all(plans.map(async (p) => [p, await download(p)]));
const failed = results.filter(([, r]) => r.startsWith('ошибка'));
results.forEach(([p, r]) => console.log(`${r.padEnd(8)} ${p}`));
console.log(`Планировок: ${plans.length}, не скачано: ${failed.length}`);
if (failed.length) console.warn('::warning::Часть планировок не скачалась — на странице будет заглушка');
