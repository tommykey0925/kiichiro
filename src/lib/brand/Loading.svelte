<!--
	/world の読み込み画面。紙の上の巣板の真ん中に部屋が 1 つあり、読み込みが進むぶんだけ蜜がたまる。
	上から蜜が一筋ずつ垂れ、垂れるたびに周りの部屋へ蜜色の灯りが波のように広がる。
	満ちたら (open) 部屋の蜜が引いて 3D の花畑が覗き、部屋が画面いっぱいに広がって 3D に切り替わる (onopened)。
	部屋の大きさと広がり方は 2D と 3D を行き来するときの切り替え (motion/passage.ts) と同じ (brand.css の --hex-*)。
	動きを減らす設定では、蜜は垂れも流れもせず、満ちたらすぐ 3D に切り替える。
	絵を描き直すときはこの部品の中身だけを替える。

	重なり (下から)
	  3D の花畑 (ページのキャンバス)
	  .sheet   紙と巣板の格子と文字。開くときに部屋の形の穴があく
	  .vessel  部屋の中 (蜜の入る器)。開くときに消えて、紙の穴から花畑が覗く
	穴は開くときまであけない。器と穴の輪郭が重なるところに、下の花畑が細い線になって透けないようにする
-->
<script module lang="ts">
	// 巣板の格子の寸法。真ん中の部屋の大きさ (中心から頂点まで) を 1 とした単位で描く
	const GAP = 0.1;
	/** 横に隣り合う部屋の中心どうしの距離 */
	const STEP = Math.sqrt(3) * (1 + GAP);
	/** 1 段下の部屋までの距離 */
	const RISE = 1.5 * (1 + GAP);
	/** 格子を描く範囲 (真ん中から上下左右にこの長さ)。広い画面でも端まで届くようにする */
	const EXTENT = 18;

	function hexagon(x: number, y: number, r: number) {
		return Array.from({ length: 6 }, (_, i) => {
			const a = (Math.PI / 3) * i - Math.PI / 2;
			return `${(x + r * Math.cos(a)).toFixed(3)},${(y + r * Math.sin(a)).toFixed(3)}`;
		}).join(' ');
	}

	/** 格子の 1 枚ぶん (横 STEP × 縦 2 段)。四隅と真ん中に部屋があり、敷き詰めると真ん中の部屋が原点に来る */
	const TILE = [
		[0, 0],
		[STEP, 0],
		[0, RISE * 2],
		[STEP, RISE * 2],
		[STEP / 2, RISE]
	].map(([x, y]) => hexagon(x, y, 0.94));

	/** 真ん中から 3 周めまでの部屋。蜜が垂れるたびに、内側の周から順に灯る */
	const ROOMS: { points: string; ring: number }[] = [];
	for (let q = -3; q <= 3; q++) {
		for (let r = -3; r <= 3; r++) {
			const ring = (Math.abs(q) + Math.abs(r) + Math.abs(q + r)) / 2;
			if (ring < 1 || ring > 3) continue;
			ROOMS.push({ points: hexagon(STEP * (q + r / 2), RISE * r, 0.8), ring });
		}
	}
</script>

<script lang="ts">
	import { MENISCUS, WAVE } from './honey';

	let {
		level,
		open = false,
		label,
		onopened
	}: {
		/** たまった蜜の高さ (0 から 1)。読み込みの進み具合 */
		level: number;
		/** 3D の準備ができた。蜜が満ちきるのを待って開く */
		open?: boolean;
		/** 読み込み中であることを伝える文 (読み上げにも使う) */
		label: string;
		/** 開ききって 3D だけになった */
		onopened?: () => void;
	} = $props();

	let honey: HTMLElement;
	let opening = $state(false);

	$effect(() => {
		if (!open) return;
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
			onopened?.();
			return;
		}
		let cancelled = false;
		// 蜜がまだ上がっている途中なら、満ちきってから開く
		Promise.all(honey.getAnimations().map((animation) => animation.finished.catch(() => {}))).then(() => {
			if (!cancelled) opening = true;
		});
		return () => {
			cancelled = true;
		};
	});
</script>

<div class="loading" class:opening onanimationend={(event) => event.target === event.currentTarget && onopened?.()}>
	<div class="sheet" class:hex-hole={opening}>
		<svg class="lattice" viewBox="{-EXTENT} {-EXTENT} {EXTENT * 2} {EXTENT * 2}" aria-hidden="true">
			<defs>
				<pattern id="loading-lattice" width={STEP} height={RISE * 2} patternUnits="userSpaceOnUse">
					{#each TILE as points (points)}
						<polygon {points} />
					{/each}
				</pattern>
			</defs>
			<rect x={-EXTENT} y={-EXTENT} width={EXTENT * 2} height={EXTENT * 2} fill="url(#loading-lattice)" />
			{#each ROOMS as room (room.points)}
				<polygon class="glow" points={room.points} style:--ring={room.ring} />
			{/each}
		</svg>
		<p class="label" role="status">{label}</p>
	</div>
	<div class="vessel" aria-hidden="true">
		<span class="drip"></span>
		<span class="honey" style:--level={level} bind:this={honey}>
			<span class="body"></span>
			<span class="wave"><svg viewBox="0 0 200 12" preserveAspectRatio="none"><path d={WAVE} /></svg></span>
			<svg class="meniscus" viewBox="0 0 100 12" preserveAspectRatio="none"><path d={MENISCUS} /></svg>
		</span>
	</div>
</div>

<style>
	.loading {
		--hex: var(--hex-cell);
		position: fixed;
		inset: 0;
		overflow: hidden;
	}

	.sheet {
		--r: var(--hex);
		position: absolute;
		inset: 0;
		background: var(--brand-paper);
	}

	/* 格子は 1 単位を真ん中の部屋の大きさにそろえ、真ん中の部屋が格子の 1 部屋に重なるようにする */
	.lattice {
		position: absolute;
		top: 50%;
		left: 50%;
		width: calc(36 * var(--hex-cell));
		height: calc(36 * var(--hex-cell));
		translate: -50% -50%;
	}

	.lattice polygon {
		fill: none;
		stroke: var(--brand-line);
		stroke-width: 0.025;
	}

	.lattice .glow {
		fill: var(--brand-honey);
		stroke: none;
		opacity: 0;
	}

	.label {
		position: absolute;
		top: calc(50% + var(--hex-cell) + 1.5rem);
		left: 50%;
		margin: 0;
		padding: 0.25rem 0.75rem;
		/*
		 * 格子と灯りの上でも読めるよう、文字の下だけ紙を敷く (muted/paper 6.02、ダーク 8.09)。
		 * 灯った部屋 (蜜 45%) の上にじかに置くと、ダークでは 2.7 しかない
		 */
		border-radius: var(--border-radius-8);
		background: var(--brand-paper);
		color: var(--muted);
		font-size: var(--font-size-16);
		line-height: var(--line-height-150);
		white-space: nowrap;
		translate: -50% 0;
	}

	/* 部屋の中。--hex-cell の六角形がちょうど収まる箱を真ん中に置き、作品の部屋 (Cell) と同じ形で切り抜く */
	.vessel {
		position: absolute;
		top: 50%;
		left: 50%;
		width: calc(var(--hex-cell) * 1.7320508);
		height: calc(var(--hex-cell) * 2);
		container-type: size;
		background: var(--brand-paper-2);
		clip-path: polygon(50% 0, 100% 25%, 100% 75%, 50% 100%, 0 75%, 0 25%);
		translate: -50% -50%;
	}

	/*
	 * 蜜の層。作品の部屋 (Cell) と同じ組み立てで、上端が波の帯の上端。
	 * level が 1 のとき液面の下 (.body) の上端が器の上端にそろい、0 のとき波の山まで器の下の頂点より下に隠れる
	 */
	.honey {
		position: absolute;
		inset: -9cqw 0 0;
		transform: translateY(calc((1 - var(--level)) * 100%));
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

	@media (prefers-reduced-motion: no-preference) {
		/*
		 * 読み込みが進むたびに、粘りのある蜜がもったり上がる (--ease-viscous)。
		 * 作品の部屋の --duration-fill (2.4 秒) では満ちきるまで 3D を待たせすぎるので、--duration-mid にする
		 */
		.honey {
			transition: transform var(--duration-mid) var(--ease-viscous);
		}

		/* 液面はずっとゆっくり横へ流れる。1 周期 (器の幅) ずらすと元の形に重なるので、継ぎ目なく繰り返せる */
		.wave {
			animation: flow calc(var(--duration-fill) * 2) linear infinite;
		}

		/* 上から蜜が一筋ずつ垂れ、垂れ落ちたころに周りの部屋が内側から灯る */
		.drip {
			animation: drip var(--duration-fill) infinite;
		}

		.lattice .glow {
			animation: glow var(--duration-fill) calc(var(--duration-fill) * 0.25 + var(--ring) * 0.22s) infinite;
		}

		/* 開く: 蜜が引いて花畑が覗き (最初の 4 分の 1)、そこから部屋が画面いっぱいに広がる */
		.opening {
			animation: open var(--duration-slow) linear both;
		}

		.opening .vessel {
			animation: drain var(--duration-slow) linear both;
		}
	}

	@keyframes flow {
		to {
			transform: translateX(-100cqw);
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

	@keyframes glow {
		0%,
		100% {
			opacity: 0;
		}
		12% {
			opacity: 0.45;
			animation-timing-function: var(--ease-out);
		}
		60% {
			opacity: 0;
		}
	}

	@keyframes open {
		0%,
		25% {
			--hex: var(--hex-cell);
			animation-timing-function: var(--ease-out);
		}
		100% {
			--hex: var(--hex-reach);
		}
	}

	@keyframes drain {
		0% {
			opacity: 1;
			animation-timing-function: ease-in-out;
		}
		25%,
		100% {
			opacity: 0;
		}
	}
</style>
