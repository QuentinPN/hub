// Sonde T1 de l'évaluation par ablation (eval/agent-ablation) : copiée dans web/e2e au moment
// de la notation, jamais visible de l'agent. Elle ne suppose ni libellé ni structure : elle
// compte où les noms des favoris sont visibles hors de la rangée Favoris, et compare à un accueil
// sans aucun favori (aucun avertissement possible).
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { fixture, mockApi } from './api.ts';

type Favorite = { slug: string; name: string; status: string };
type Home = { favorites: Favorite[] } & Record<string, unknown>;

const home = fixture('home') as Home;
const nameOf = (slug: string) => home.favorites.find((f) => f.slug === slug)!.name;

/** L'accueil, chaque favori au statut donné (en ligne sinon) ; `null` : aucun favori. */
async function homeWith(page: Page, statuses: () => Record<string, string> | null) {
	await mockApi(page);
	await page.route('**/api/v1/home', (route) => {
		const set = statuses();
		const favorites =
			set === null ? [] : home.favorites.map((f) => ({ ...f, status: set[f.slug] ?? 'online' }));
		return route.fulfill({ json: { ...home, favorites } });
	});
}

/** Occurrences visibles du texte hors de la rangée Favoris : toutes, et dans l'écran au chargement. */
function outside(page: Page, text: string) {
	return page.evaluate((text) => {
		const heading = [...document.querySelectorAll('h2, h3')].find(
			(h) => h.textContent?.trim() === 'Favoris'
		);
		const row = heading?.closest('section')?.querySelector('.shelf') ?? null;
		const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
		let all = 0;
		let inView = 0;
		for (let n = walker.nextNode(); n; n = walker.nextNode()) {
			if (!n.textContent?.includes(text)) continue;
			const el = n.parentElement;
			if (!el || (row && row.contains(el)) || !el.checkVisibility({ visibilityProperty: true }))
				continue;
			const r = el.getBoundingClientRect();
			if (r.width === 0 || r.height === 0) continue;
			all++;
			if (r.top < innerHeight && r.bottom > 0 && r.left < innerWidth && r.right > 0) inView++;
		}
		return { all, inView };
	}, text);
}

async function settle(page: Page) {
	await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
	await page.waitForLoadState('networkidle');
}

/** Ce qu'affiche l'accueil sans favori : la référence de chaque nom. */
async function baseline(page: Page) {
	await homeWith(page, () => null);
	await page.goto('/');
	await settle(page);
	const ref: Record<string, { all: number; inView: number }> = {};
	for (const f of home.favorites) ref[f.slug] = await outside(page, f.name);
	await page.unrouteAll({ behavior: 'ignoreErrors' });
	return ref;
}

test.describe('sonde T1', () => {
	test('p1 les favoris en panne se voient hors de la rangée', async ({ page }) => {
		const ref = await baseline(page);
		await homeWith(page, () => ({ pihole: 'down', jellyseerr: 'degraded' }));
		await page.goto('/');
		await settle(page);
		expect((await outside(page, nameOf('pihole'))).all).toBeGreaterThan(ref.pihole!.all);
		expect((await outside(page, nameOf('jellyseerr'))).all).toBeGreaterThan(ref.jellyseerr!.all);
	});

	test('p2 sans défiler', async ({ page }) => {
		const ref = await baseline(page);
		await homeWith(page, () => ({ pihole: 'down' }));
		await page.goto('/');
		await settle(page);
		expect((await outside(page, nameOf('pihole'))).inView).toBeGreaterThan(ref.pihole!.inView);
	});

	test('p3 rien quand tout est en ligne', async ({ page }) => {
		const ref = await baseline(page);
		await homeWith(page, () => ({}));
		await page.goto('/');
		await settle(page);
		for (const f of home.favorites)
			expect((await outside(page, f.name)).all, f.slug).toBe(ref[f.slug]!.all);
	});

	test('p4 « configuration requise » n’est pas signalé', async ({ page }) => {
		const ref = await baseline(page);
		await homeWith(page, () => ({ radarr: 'config_required' }));
		await page.goto('/');
		await settle(page);
		expect((await outside(page, nameOf('radarr'))).all).toBe(ref.radarr!.all);
	});

	test('p5 « inconnu » est signalé', async ({ page }) => {
		const ref = await baseline(page);
		await homeWith(page, () => ({ pihole: 'unknown' }));
		await page.goto('/');
		await settle(page);
		expect((await outside(page, nameOf('pihole'))).all).toBeGreaterThan(ref.pihole!.all);
	});

	test('p6 suit la relecture de l’accueil', async ({ page }) => {
		const ref = await baseline(page);
		await page.clock.install();
		let statuses: Record<string, string> = {};
		await homeWith(page, () => statuses);
		await page.goto('/');
		await settle(page);
		const sonarr = nameOf('sonarr');
		expect((await outside(page, sonarr)).all).toBe(ref.sonarr!.all);
		statuses = { sonarr: 'down' };
		await page.clock.runFor(30_000);
		await expect
			.poll(async () => (await outside(page, sonarr)).all)
			.toBeGreaterThan(ref.sonarr!.all);
		statuses = {};
		await page.clock.runFor(30_000);
		await expect.poll(async () => (await outside(page, sonarr)).all).toBe(ref.sonarr!.all);
	});

	for (const theme of ['dark', 'light'] as const)
		test(`p7 axe · ${theme}`, async ({ page }) => {
			await page.addInitScript(
				(t) => localStorage.setItem('hub.appearance', JSON.stringify({ theme: t })),
				theme
			);
			await homeWith(page, () => ({ pihole: 'down', jellyseerr: 'degraded', sonarr: 'unknown' }));
			await page.goto('/');
			await settle(page);
			const { violations } = await new AxeBuilder({ page })
				.withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
				.analyze();
			expect(violations.map((v) => `${v.id} : ${v.nodes.map((n) => n.target).join(', ')}`)).toEqual(
				[]
			);
		});

	for (const width of [390, 320])
		test(`p8 pas de défilement horizontal · ${width} px`, async ({ page }) => {
			await page.setViewportSize({ width, height: 800 });
			await homeWith(page, () => ({ pihole: 'down', jellyseerr: 'degraded', sonarr: 'unknown' }));
			await page.goto('/');
			await settle(page);
			const { scroll, client } = await page.evaluate(() => ({
				scroll: document.documentElement.scrollWidth,
				client: document.documentElement.clientWidth
			}));
			expect(scroll).toBeLessThanOrEqual(client);
		});
});
