<!--
	作品の部屋。墨の縁の六角形の器に、蜂が留まると蜜が一筋垂れ、底から粘りのある蜜がたまる。
	満ちていく間、液面はゆるく波打って横へ流れ、壁ぎわで少し持ち上がる。部屋いっぱいまで満ちると、真ん中に作品の色 (work.spot.color、/world の花と同じ) がにじむ。
	画面の上 65% に入ったら「読む位置に来た」(咲いた) とし、蜂がここへ飛んでくる。
	動きを減らす設定では、読む位置に来た時点で蜜をためた状態にする。
	絵を描き直すときはこの部品の中身だけを替える。
-->
<script module lang="ts">
	// 液面の波形。横 100 が器の幅 1 つ分 (= 1 周期) で、2 周期ぶん描き、満ちる間に半周期流しても帯の端が器に入ってこないようにする。
	// 縦 12 の帯の真ん中 (6) が液面の高さ。帯の下端まで塗り、その下は .body が受け持つ。
	// 周期の違う 2 つの波を足し、同じ形のうねりが並んで見えないようにする (山は液面より 2.1 上、谷は 2.1 下まで)。
	function surface() {
		const points: string[] = [];
		for (let x = 0; x <= 200; x += 2) {
			const t = (x / 100) * 2 * Math.PI;
			const y = 6 - 1.5 * Math.sin(t) - 0.6 * Math.sin(2 * t + 0.8);
			points.push(`${x},${y.toFixed(2)}`);
		}
		return `M0,12 L${points.join(' L')} L200,12 Z`;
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
			<span class="wave"><svg viewBox="0 0 200 12" preserveAspectRatio="none"><path d={WAVE} /></svg></span>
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
	 * 蜜の層。上端は波の帯の上端。満ちたときは液面の下 (.body) の上端が器の上端にそろい、
	 * 波の帯は器の上の外に出る (谷でも器の上端より 0.9cqw 上) ので、部屋いっぱいが蜜になる。
	 * 蜜がないときは層の高さぶん下げ、波の山も壁ぎわの盛り上がりも器の下の頂点より下に置く。
	 */
	.honey {
		position: absolute;
		inset: -9cqw 0 0;
		transform: translateY(100%);
	}

	.wave {
		position: absolute;
		top: 0;
		left: 0;
		width: 200cqw;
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

		/* 色は部屋がほぼ満ちてから (液面が上の三角に入ったころ) にじませる */
		.spot {
			transition: scale var(--duration-mid) var(--ease-spring) calc(var(--duration-fill) * 0.75);
		}

		.visited .drip {
			animation: drip var(--duration-fill) both;
		}

		/* 満ちていく間は液面が横へ流れ、止まるときに一緒にゆるむ */
		.visited .wave {
			animation: pour var(--duration-fill) var(--ease-viscous) both;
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

	/* 波の帯は 2 周期 (200cqw) なので、半周期流しても帯の端は器の幅 (100cqw) に入ってこない */
	@keyframes pour {
		to {
			transform: translateX(-50cqw);
		}
	}
</style>
