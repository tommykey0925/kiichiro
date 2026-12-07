<script lang="ts">
	import favicon from '$lib/assets/favicon.svg';
	import '@digital-go-jp/design-tokens/dist/tokens.css';
	import '$lib/theme/dark.css';
	import '$lib/fonts/noto-sans-jp.css';
	import '@fontsource/jost/latin-500.css';
	import '@fontsource/jost/latin-700.css';
	import '$lib/theme/brand.css';
	import '../app.css';
	import SiteHeader from '$lib/SiteHeader.svelte';
	import { closeMenuNow, menu } from '$lib/menu.svelte';
	import { pass } from '$lib/motion/passage';
	import { onNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import { profile } from '$lib/profile';
	import { deLocalizeHref, locales, localizeHref } from '$lib/paraglide/runtime';

	let { children } = $props();

	// 2D のページと 3D の /world を行き来するときは、真ん中の巣の部屋が広がって切り替わる。開いていたメニューは畳まずに閉じる
	onNavigate((navigation) => pass(navigation, closeMenuNow));
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	{#each locales as locale (locale)}
		<link rel="alternate" hreflang={locale} href="{profile.site}{localizeHref(deLocalizeHref(page.url.pathname), { locale })}" />
	{/each}
	<link rel="alternate" hreflang="x-default" href="{profile.site}{deLocalizeHref(page.url.pathname)}" />
</svelte:head>

<SiteHeader />

<!-- メニューを開いている間、本文は操作も読み上げもできないようにする (メニューは showModal を使わないため) -->
<div class="page" inert={menu.open}>
	{@render children()}
</div>
