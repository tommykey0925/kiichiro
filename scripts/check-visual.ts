// ビルド済みのサイト (build/) を vite preview で配り、headless Chromium で見た目の崩れを検査する。
// 使い方: pnpm build && pnpm test:visual
// CHROMIUM_PATH を省くと Playwright が入れた Chromium を使う (`pnpm exec playwright-core install chromium`)。
//
// 検査すること
//   - PC とスマホ、ライトとダークの全組み合わせで、横スクロールが出ない・ページのエラーが出ない
//   - ヘッダーは透明のまま、下へ読むと上へ隠れ、上へ戻ると出てくる (見出しの上に文字が重なったままにならない)
//   - メニューが開き、本文が操作できなくなり、Esc で閉じ、フォーカスが開いたボタンに戻る
//   - 蜂がまだ訪れていない作品の部屋には蜜が見えない
//   - 作品一覧まで読み進めると作品の部屋が開き、3D の蜂が訪れてヘッダーの蜂の巣に蜜がたまる
//   - トップでたまった蜜が /world に引き継がれ、ヘッダーの蜂の巣に出る
//   - 2D と 3D の切り替え: トップ ⇄ /world は巣の部屋が広がる切り替え (View Transition) を通り、
//     /world の読み込み画面は切り替えが終わってから 3D へ開く。メニューから移るとメニューは畳まずに閉じる
//   - 動きを減らす設定では、出てくる動きがなく、読む位置に来た部屋はすぐ蜜がたまった扱いになる。
//     2D と 3D は切り替えの動きなしで移り、読み込み画面は開く動きなしで 3D になる

import { spawn } from 'node:child_process';
import { resolve } from 'node:path';
import { chromium, devices, type BrowserContextOptions, type Page } from 'playwright-core';

const root = resolve(import.meta.dirname, '..');
const port = 4317;
const base = `http://localhost:${port}`;
const paths = ['/', '/en', '/works/hapax', '/en/works/ahab', '/world'];

const { defaultBrowserType: _, ...phone } = devices['iPhone 13'];
const viewports: Record<string, BrowserContextOptions> = {
	pc: { viewport: { width: 1440, height: 900 } },
	phone
};

const failures: string[] = [];
const fail = (message: string) => failures.push(message);

const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--port', String(port), '--strictPort'], {
	cwd: root,
	stdio: ['ignore', 'pipe', 'inherit']
});
await new Promise<void>((ready, reject) => {
	server.stdout!.on('data', (chunk: Buffer) => chunk.toString().includes(String(port)) && ready());
	server.on('exit', (code) => reject(new Error(`vite preview が終了した (code ${code})`)));
});

const browser = await chromium.launch({
	executablePath: process.env.CHROMIUM_PATH,
	args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']
});

function watchErrors(page: Page, label: string) {
	page.on('pageerror', (error) => fail(`${label}: ページのエラー ${error.message}`));
	page.on('console', (message) => message.type() === 'error' && fail(`${label}: console.error ${message.text()}`));
}

/**
 * 2D と 3D の切り替えと、/world の読み込み画面の移り変わりを、起きた順に記録する (ページの中の window.__passage)。
 * クライアント側の移動ではページが読み直されないので、記録は移動の後も残る
 */
async function recordPassage(page: Page) {
	await page.evaluate(() => {
		const events: string[] = [];
		(window as unknown as { __passage: string[] }).__passage = events;
		let last = '';
		new MutationObserver(() => {
			const state = [
				document.documentElement.hasAttribute('data-passage') ? 'passage' : '',
				document.querySelector('.loading') ? 'loading' : '',
				document.querySelector('.loading.opening') ? 'opening' : '',
				document.querySelector<HTMLDialogElement>('dialog.menu')?.open ? 'menu' : ''
			]
				.filter(Boolean)
				.join('+');
			if (state !== last) events.push((last = state || 'idle'));
		}).observe(document.documentElement, { attributes: true, childList: true, subtree: true });
	});
}

const passageEvents = (page: Page) => page.evaluate(() => (window as unknown as { __passage: string[] }).__passage);

/** 読み込み画面が消えて 3D だけになるまで待つ (swiftshader の 3D は遅いので長めに待つ) */
async function waitForWorld(page: Page, label: string) {
	try {
		await page.waitForFunction(() => location.pathname.endsWith('/world') && !document.querySelector('.loading') && !!document.querySelector('.hint, .unsupported'), null, { timeout: 20000 });
	} catch {
		fail(`${label}: 20 秒以内に読み込み画面が 3D へ開かない`);
	}
}

try {
	for (const [name, options] of Object.entries(viewports)) {
		for (const colorScheme of ['light', 'dark'] as const) {
			const context = await browser.newContext({ ...options, colorScheme });
			const page = await context.newPage();
			for (const path of paths) {
				const label = `${name}/${colorScheme} ${path}`;
				watchErrors(page, label);
				const response = await page.goto(base + path, { waitUntil: 'networkidle' });
				if (response?.status() !== 200) fail(`${label}: 応答 ${response?.status()}`);

				const layout = await page.evaluate(() => ({
					overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
					header: !!document.querySelector('.site-header')
				}));
				if (layout.overflow > 0) fail(`${label}: 横スクロールが ${layout.overflow}px 出る`);
				if (!layout.header) fail(`${label}: ヘッダーがない`);
				page.removeAllListeners('pageerror');
				page.removeAllListeners('console');
			}
			await context.close();
		}
	}

	// ヘッダー: 下へ読むと上へ隠れ、上へ戻ると出てくる
	for (const [name, options] of Object.entries(viewports)) {
		const context = await browser.newContext(options);
		const page = await context.newPage();
		watchErrors(page, `${name} ヘッダー`);
		await page.goto(base + '/', { waitUntil: 'networkidle' });
		const bottom = () => page.evaluate(() => document.querySelector('.site-header')!.getBoundingClientRect().bottom);
		for (let i = 0; i < 6; i++) {
			await page.evaluate(() => scrollBy(0, 150));
			await page.waitForTimeout(50);
		}
		await page.waitForTimeout(800);
		if ((await bottom()) > 0) fail(`${name}: 下へ読んでもヘッダーが隠れない (下端 ${await bottom()}px)`);
		for (let i = 0; i < 4; i++) {
			await page.evaluate(() => scrollBy(0, -40));
			await page.waitForTimeout(50);
		}
		await page.waitForTimeout(800);
		const header = await page.evaluate(() => document.querySelector('.site-header')!.getBoundingClientRect().top);
		if (header < 0) fail(`${name}: 上へ戻ってもヘッダーが出てこない (上端 ${header}px)`);
		await context.close();
	}

	// メニュー: 開く → 本文が操作できない → Esc で閉じる → フォーカスが戻る
	for (const [name, options] of Object.entries(viewports)) {
		const context = await browser.newContext(options);
		const page = await context.newPage();
		watchErrors(page, `${name} メニュー`);
		await page.goto(base + '/', { waitUntil: 'networkidle' });
		const opener = page.locator('#menu-button');
		await opener.click();
		if (!(await page.locator('dialog.menu').evaluate((d: HTMLDialogElement) => d.open))) fail(`${name}: メニューが開かない`);
		if ((await opener.getAttribute('aria-expanded')) !== 'true') fail(`${name}: aria-expanded が true にならない`);
		if (!(await page.locator('.page').evaluate((el) => (el as HTMLElement).inert))) fail(`${name}: メニューを開いても本文が操作できる`);
		await page.waitForTimeout(1500);
		// 焦点を移しても項目の行の中身がずれない (ずれると文字が見切れる)
		const shifted = await page.evaluate(() => [...document.querySelectorAll('#site-menu li, #site-menu .contacts, #site-menu .locale')].some((e) => e.scrollTop !== 0));
		if (shifted) fail(`${name}: メニューの項目の行がスクロールされ、文字が見切れる`);
		await page.keyboard.press('Escape');
		try {
			await page.waitForFunction(() => !document.querySelector<HTMLDialogElement>('dialog.menu')!.open, null, { timeout: 3000 });
		} catch {
			fail(`${name}: Esc でメニューが閉じない`);
		}
		const focused = await page.evaluate(() => document.activeElement?.id);
		if (focused !== 'menu-button') fail(`${name}: 閉じた後のフォーカスが開いたボタンに戻らない (${focused})`);
		await context.close();
	}

	// 蜂の演出: 作品一覧まで読み進めると、蜂が最初の作品の部屋を訪れて蜜が 1 部屋たまる
	for (const [name, options] of Object.entries(viewports)) {
		const context = await browser.newContext(options);
		const page = await context.newPage();
		watchErrors(page, `${name} 蜂`);
		await page.goto(base + '/', { waitUntil: 'networkidle' });
		const comb = page.locator('.comb');
		if ((await comb.getAttribute('aria-label')) !== '0 / 7 作品に蜂が立ち寄った') fail(`${name}: 蜂の巣の初期表示が想定外 (${await comb.getAttribute('aria-label')})`);
		// 蜂がまだ訪れていない部屋では、蜜 (波の山まで含めた層) が器の下の頂点より下にあり、どこにも見えない
		const leaks = await page.evaluate(() =>
			[...document.querySelectorAll('#works .cell:not(.visited)')].filter((cell) => {
				const vessel = cell.querySelector('.vessel')!.getBoundingClientRect();
				return cell.querySelector('.honey')!.getBoundingClientRect().top < vessel.bottom - 0.5;
			}).length
		);
		if (leaks > 0) fail(`${name}: 蜜のない部屋 ${leaks} か所で蜜が器の中に見える`);
		await page.evaluate(() => document.getElementById('works')!.scrollIntoView());
		try {
			await page.waitForFunction(() => document.querySelector('#works .cell')?.classList.contains('visited'), null, { timeout: 10000 });
		} catch {
			fail(`${name}: 10 秒以内に蜂が最初の作品の部屋を訪れない`);
		}
		const label = await comb.getAttribute('aria-label');
		if (!label?.startsWith('1 / 7') && !label?.startsWith('2 / 7')) fail(`${name}: 蜂の巣に蜜がたまらない (${label})`);
		// 同じタブで /world へ移っても、たまった蜜はそのまま
		await page.goto(base + '/world', { waitUntil: 'networkidle' });
		const carried = await page.locator('.comb').getAttribute('aria-label').catch(() => null);
		if (carried !== label) fail(`${name}: /world に蜜が引き継がれない (トップ ${label} / world ${carried})`);
		await context.close();
	}

	// 2D と 3D の切り替え: トップ → /world → トップ、メニューから /world
	for (const [name, options] of Object.entries(viewports)) {
		const context = await browser.newContext(options);
		const page = await context.newPage();
		watchErrors(page, `${name} 切り替え`);
		await page.goto(base + '/', { waitUntil: 'networkidle' });
		await recordPassage(page);
		await page.locator('.hero a[href="/world"]').click();
		await waitForWorld(page, `${name} トップ → /world`);
		const toWorld = await passageEvents(page);
		// 部屋が広がる切り替えを通り、読み込み画面はその後に開く (切り替えの途中で 3D を開かない)
		const passing = toWorld.findIndex((e) => e.startsWith('passage'));
		const opening = toWorld.findIndex((e) => e.includes('opening'));
		if (passing < 0) fail(`${name}: トップから /world へ巣の部屋の切り替えを通らない (${toWorld.join(' → ')})`);
		if (opening < 0) fail(`${name}: /world の読み込み画面が部屋の広がる動きで開かない (${toWorld.join(' → ')})`);
		if (toWorld.some((e) => e.includes('opening') && e.includes('passage')))
			fail(`${name}: 切り替えの途中で読み込み画面が開き始める (${toWorld.join(' → ')})`);

		await recordPassage(page);
		await page.locator('a.exit').click();
		try {
			await page.waitForFunction(() => location.pathname === '/' && !document.documentElement.hasAttribute('data-passage'), null, { timeout: 5000 });
		} catch {
			fail(`${name}: /world からトップへの切り替えが 5 秒以内に終わらない`);
		}
		const toTop = await passageEvents(page);
		if (!toTop.some((e) => e.startsWith('passage'))) fail(`${name}: /world からトップへ巣の部屋の切り替えを通らない (${toTop.join(' → ')})`);

		// メニューから /world へ: 前の画面 (開いたメニュー) を写した後、新しい画面ではメニューが閉じている
		await page.locator('#menu-button').click();
		await page.waitForTimeout(1500);
		await recordPassage(page);
		await page.locator('#site-menu a[href="/world"]').click();
		await waitForWorld(page, `${name} メニュー → /world`);
		const fromMenu = await passageEvents(page);
		if (fromMenu.some((e) => e.includes('loading') && e.includes('menu')))
			fail(`${name}: メニューから /world へ移った後もメニューが開いたまま (${fromMenu.join(' → ')})`);
		if ((await page.locator('#menu-button').getAttribute('aria-expanded')) !== 'false') fail(`${name}: メニューから /world へ移った後、aria-expanded が false に戻らない`);
		if (await page.locator('.page').evaluate((el) => (el as HTMLElement).inert)) fail(`${name}: メニューから /world へ移った後も本文が操作できない`);
		await context.close();
	}

	// 動きを減らす設定
	{
		const context = await browser.newContext({ ...viewports.pc, reducedMotion: 'reduce' });
		const page = await context.newPage();
		watchErrors(page, '動きを減らす設定');
		await page.goto(base + '/', { waitUntil: 'networkidle' });
		await page.waitForTimeout(300);
		const hidden = await page.evaluate(() => document.querySelectorAll('.reveal').length);
		if (hidden > 0) fail(`動きを減らす設定: 下から出てくる動きが ${hidden} か所に残っている`);
		await page.evaluate(() => document.getElementById('works')!.scrollIntoView());
		await page.waitForTimeout(300);
		const first = await page.locator('#works .cell').first().getAttribute('class');
		if (!first?.includes('open') || !first.includes('visited')) fail(`動きを減らす設定: 最初の作品の部屋に蜜がたまった扱いにならない (${first})`);
		// 2D と 3D は切り替えの動きなしで移り、読み込み画面は開く動きなしで 3D になる
		await page.evaluate(() => scrollTo(0, 0));
		await recordPassage(page);
		await page.locator('.hero a[href="/world"]').click();
		await waitForWorld(page, '動きを減らす設定 トップ → /world');
		const events = await passageEvents(page);
		if (events.some((e) => e.startsWith('passage'))) fail(`動きを減らす設定: 2D と 3D の切り替えに動きが付く (${events.join(' → ')})`);
		if (events.some((e) => e.includes('opening'))) fail(`動きを減らす設定: 読み込み画面が広がる動きで開く (${events.join(' → ')})`);
		await context.close();
	}
} finally {
	await browser.close();
	server.kill();
}

if (failures.length > 0) {
	console.error(failures.map((f) => `NG ${f}`).join('\n'));
	process.exit(1);
}
console.log(`visual ok: ${Object.keys(viewports).length * 2 * paths.length} pages, header, menu, bee, 2D/3D passage, reduced motion`);
