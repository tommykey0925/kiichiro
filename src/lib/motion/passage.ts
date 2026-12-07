// 2D のページと 3D の /world を行き来するときの切り替え。
// 前の画面の真ん中に、切り替え先の画面を覗かせる巣の部屋 (六角形) が弾んで開き、画面いっぱいに広がる。
// 形と動きは app.css の ::view-transition-* に、部屋の大きさは brand.css の --hex-* にある。
//
// SvelteKit の onNavigate で View Transition API を呼ぶ (SvelteKit の公式の書き方)。
// View Transition が使えないブラウザと、動きを減らす設定では、そのまま一度に切り替える。

import type { OnNavigate } from '@sveltejs/kit';

let current: Promise<void> = Promise.resolve();

/** いまの切り替えが終わるのを待つ。切り替えていなければすぐ返る (/world は、部屋が広がりきってから 3D を開く) */
export function passed() {
	return current;
}

/** 2D のページと /world をまたぐ移動か。言語の違い (/en/world) は route.id に出ない (hooks.ts の reroute) */
function crosses({ from, to }: OnNavigate) {
	const start = from?.route.id;
	const end = to?.route.id;
	return !!start && !!end && start !== end && (start === '/world' || end === '/world');
}

/**
 * +layout の onNavigate から呼ぶ。2D と 3D をまたぐ移動だけ、巣の部屋が広がる動きで切り替える。
 * beforeSwap は前の画面を写し終えてから、新しい画面に入れ替える前に呼ぶ (開いているメニューを閉じるなど)
 */
export function pass(navigation: OnNavigate, beforeSwap: () => void) {
	if (!crosses(navigation) || !document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
	const root = document.documentElement;
	return new Promise<void>((resolve) => {
		// app.css の部屋の形と動きは、この印があるときだけ使う
		root.dataset.passage = '';
		const transition = document.startViewTransition(async () => {
			resolve();
			beforeSwap();
			await navigation.complete;
		});
		// 移動が取り消されると finished は失敗するが、そのときも印を外して次へ進む
		const done: Promise<void> = transition.finished
			.catch(() => {})
			.then(() => {
				if (current === done) delete root.dataset.passage;
			});
		current = done;
	});
}
