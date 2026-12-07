// 全画面メニューの開閉。ヘッダーのボタン (SiteHeader)、メニュー本体 (SiteMenu)、飛ぶ蜂 (Bee)、ページの本文 (+layout) が共有する。
//
//   open    開いている (または開きかけ)。本文は操作できなくなり (inert)、蜂はメニューの上へ飛んでくる
//   moving  開け閉めの動きの途中。途中で押されても受け付けない

export const menu = $state({ open: false, moving: false });

let closeNow: (() => void) | null = null;

/**
 * メニューを、畳む動きなしですぐ閉じる。2D と 3D の切り替え (motion/passage.ts) は画面ごと入れ替えるので、
 * 畳む動きを新しい画面に持ち越さない。焦点はメニューのボタンへ戻さず、ページの移動に任せる
 */
export function closeMenuNow() {
	closeNow?.();
}

/** SiteMenu が、すぐ閉じる方法を渡す。戻り値で外す */
export function provideCloseNow(close: () => void) {
	closeNow = close;
	return () => {
		if (closeNow === close) closeNow = null;
	};
}
