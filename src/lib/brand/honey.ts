// 部屋にたまる蜜の液面の形。作品の部屋 (Cell.svelte) と /world の読み込み画面の部屋 (Loading.svelte) が同じ形を使う。
//
// 液面の波形は、横 100 が器の幅 1 つ分 (= 1 周期) で、2 周期ぶん描く。満ちる間に流しても帯の端が器に入ってこない。
// 縦 12 の帯の真ん中 (6) が液面の高さ。帯の下端まで塗り、その下は器の側で塗る。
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

/** 液面の波 (viewBox 0 0 200 12)。横に 100 ずらすと元の形に重なる */
export const WAVE = surface();

/** 壁ぎわで蜜が器にまとわりつき、液面より 3.2 だけ持ち上がる (メニスカス、viewBox 0 0 100 12)。波の谷 (8.1) より下で液面に溶け込む */
export const MENISCUS = 'M0,12 L0,2.8 Q4.5,8.5 9,8.5 L9,12 Z M100,12 L100,2.8 Q95.5,8.5 91,8.5 L91,12 Z';
