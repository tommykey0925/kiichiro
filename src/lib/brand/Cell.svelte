<!--
	作品の部屋。墨の縁の六角形の器に、蜂が留まると蜜が一筋垂れ、底から粘りのある蜜がたまる。
	蜜の液面はゆるく波打ち、壁ぎわで少し持ち上がる。満ちると真ん中に作品の色 (work.spot.color、/world の花と同じ) がにじむ。
	画面の上 65% に入ったら「読む位置に来た」(咲いた) とし、蜂がここへ飛んでくる。
	動きを減らす設定では、読む位置に来た時点で蜜をためた状態にする。
	絵を描き直すときはこの部品の中身だけを替える。
-->
<script module lang="ts">
	// 液面の波形。横 100 が器の幅 1 つ分 (= 1 周期) で、3 周期ぶん描いて横へ流しても継ぎ目が出ないようにする。
	// 縦 12 の帯の真ん中 (6) が液面の高さ。帯の下端まで塗り、その下は .body が受け持つ。
	// 周期の違う 2 つの波を足し、同じ形のうねりが並んで見えないようにする (山は液面より 2.1 上、谷は 2.1 下まで)。
	function surface() {
		const points: string[] = [];
		for (let x = 0; x <= 300; x += 2) {
			const t = (x / 100) * 2 * Math.PI;
			const y = 6 - 1.5 * Math.sin(t) - 0.6 * Math.sin(2 * t + 0.8);
			points.push(`${x},${y.toFixed(2)}`);
		}
		return `M0,12 L${points.join(' L')} L300,12 Z`;
	}

	const WAVE = surface();
	// 壁ぎわで蜜が器にまとわりつき、液面より 3.2 だけ持ち上がる (メニスカス)。波の谷 (8.1) より下で液面に溶け込む
	const MENISCUS = 'M0,12 L0,2.8 Q4.5,8.5 9,8.5 L9,12 Z M100,12 L100,2.8 Q95.5,8.5 91,8.5 L91,12 Z';
</script>

<script lang="ts">
	import { onMount } from 'svelte';
	import { forage } from '$lib/forage/state.svelte';

	let { id, color, size = '6rem' }: { id: string; color: string; size?: string } = $props();

	let element: HTMLElement;
	const open = $derived(forage.bloomed.has(id));
	const visited = $derived(forage.visited.has(id));

	onMount(() => {
		const unregister = forage.register(id, element);
		const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
		const observer = new IntersectionObserver(
			(entries) => {
				for (const entry of entries) {
					if (!entry.isIntersecting) continue;
					forage.bloom(id);
					if (reduce) forage.visit(id);
				}
			},
			{ rootMargin: '0px 0px -35% 0px' }
		);
		observer.observe(element);
		return () => {
			observer.disconnect();
			unregister();
		};
	});
</script>

<span class="cell" class:open class:visited style:--size={size} style:--spot={color} bind:this={element} aria-hidden="true">
	<span class="vessel">
		<span class="drip"></span>
		<span class="honey">
			<span class="body"></span>
			<span class="wave"><svg viewBox="0 0 300 12" preserveAspectRatio="none"><path d={WAVE} /></svg></span>
			<svg class="meniscus" viewBox="0 0 100 12" preserveAspectRatio="none"><path d={MENISCUS} /></svg>
		</span>
		<span class="spot"></span>
	</span>
</span>

<style>
	/* 置く側は --cell-size で上書きできる (画面幅ごとに大きさを変えるため) */
	.cell {
		--hex: polygon(50% 0, 100% 25%, 100% 75%, 50% 100%, 0 75%, 0 25%);
		position: relative;
		display: block;
		width: var(--cell-size, var(--size));
		aspect-ratio: 1 / 1.1547;
		background: var(--brand-ink);
		clip-path: var(--hex);
	}

	/*
	 * 器 (部屋の内側)。中の蜜はすべてこの六角形で切り抜く。蜜そのものは四角い層で、形は器が決める。
	 * 中の寸法は器の大きさに対する割合 (cqw / cqh) で決め、7rem の部屋でも 2rem の部屋でも同じ形にする。
	 */
	.vessel {
		position: absolute;
		inset: 0.1875rem;
		container-type: size;
		background: var(--brand-paper-2);
		clip-path: var(--hex);
	}

	/*
	 * 蜜の層。上端は波の帯の上端で、満ちたときの液面 (器の上から 30cqh) より帯の上半分 (6cqw) だけ上。
	 * 蜜がないときは層の高さぶん下げ、波の山も壁ぎわの盛り上がりも器の下の頂点より下に置く。
	 */
	.honey {
		position: absolute;
		inset: calc(30cqh - 6cqw) 0 0;
		transform: translateY(100%);
	}

	.wave {
		position: absolute;
		top: 0;
		left: 0;
		width: 300cqw;
		height: 12cqw;
	}

	.wave svg,
	.meniscus {
		display: block;
		width: 100%;
		height: 100%;
	}

	path {
		fill: var(--brand-honey);
	}

	/* 液面の下。波の谷 (帯の上から 8.1cqw) より下、帯の下端 (12cqw) より上から塗り、帯の塗りと重ねて継ぎ目を出さない */
	.body {
		position: absolute;
		inset: 9cqw 0 0;
		background: var(--brand-honey);
	}

	.meniscus {
		position: absolute;
		top: 0;
		left: 0;
		height: 12cqw;
	}

	/* 蜂の留まった上から垂れる細い蜜の筋。蜜がたまり始めると細くなって切れる */
	.drip {
		position: absolute;
		top: 0;
		left: calc(50% - 1.5cqw);
		width: 3cqw;
		height: 100%;
		border-radius: 0 0 1.5cqw 1.5cqw;
		background: var(--brand-honey);
		transform-origin: top;
		transform: scaleY(0);
	}

	.spot {
		position: absolute;
		top: 52%;
		left: 50%;
		width: 34%;
		aspect-ratio: 1;
		border-radius: 50%;
		background: var(--spot);
		translate: -50% -50%;
		scale: 0;
	}

	.visited .honey {
		transform: none;
	}

	.visited .spot {
		scale: 1;
	}

	/* 動きを減らす設定では、ここの動きをすべて出さず、満ちた状態を一度に出す */
	@media (prefers-reduced-motion: no-preference) {
		.honey {
			transition: transform var(--duration-fill) var(--ease-viscous);
		}

		/* 色は液面が真ん中の丸より十分上がってからにじませる (液面の進みが 95% を越えるころ) */
		.spot {
			transition: scale var(--duration-mid) var(--ease-spring) calc(var(--duration-fill) * 0.75);
		}

		.visited .drip {
			animation: drip var(--duration-fill) both;
		}

		/* 満ちていく間は液面が横へ流れ、止まるときに一緒にゆるむ。止まったあとはごくゆっくり流れ続ける */
		.visited .wave {
			animation: pour var(--duration-fill) var(--ease-viscous) both;
		}

		.visited .wave svg {
			animation: drift 24s linear infinite;
		}
	}

	@keyframes drip {
		0% {
			transform: scaleY(0);
			animation-timing-function: cubic-bezier(0.5, 0, 1, 1);
		}
		25% {
			transform: none;
			animation-timing-function: ease-in-out;
		}
		65% {
			transform: scaleX(0.4);
		}
		85%,
		100% {
			transform: scaleX(0);
		}
	}

	/* 波の帯は 3 周期 (300cqw)。満ちる間に半周期、そのあと 1 周期ずつ流しても、帯の端は器の幅 (100cqw) に入ってこない */
	@keyframes pour {
		to {
			transform: translateX(-50cqw);
		}
	}

	@keyframes drift {
		to {
			transform: translateX(-100cqw);
		}
	}
</style>
