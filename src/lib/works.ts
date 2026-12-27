import type { Localized } from '$lib/i18n/localize';

export type Work = {
  id: string;
  title: string;
  summary: Localized;
  tech: (string | Localized)[];
  repo: string;
  liveUrl?: string;
  credits?: string[];
  pitch?: Localized;
  main?: boolean;
  spot?: { index: number; color: string };
};

export const works = (
  [
    {
      "id": "lav",
      "title": "lav",
      "main": true,
      "summary": {
        "ja": "紫と明朝体が特徴のデザインシステムです。hapax や ahab でも使ってます。",
        "en": "My design system pairs purple with Mincho type. You can see it in hapax and ahab."
      },
      "tech": ["CSS", "JavaScript", "React", "Svelte", "Vue"],
      "repo": "https://github.com/lav-dd",
      "liveUrl": "https://lav-dd.github.io/lav-css/",
      "pitch": {
        "ja": "デジタル庁デザインシステムと同じクラス名と属性にしたので、HTML はそのままで見た目を替えられます。タブやカレンダーみたいに操作がいる部品にだけ JavaScript を使ってます。",
        "en": "I kept the class names and attributes from Japan’s Digital Agency Design System so I could change the look without rewriting the HTML. Only interactive components like tabs and calendars need JavaScript."
      },
      "spot": { "index": 0, "color": "#7444bf" }
    },
    {
      "id": "hapax",
      "title": "hapax",
      "main": true,
      "summary": {
        "ja": "hapaxは文中に1度だけ出る単語を表す言葉ですけどネーミングしくりました。ただのファイル共有サービス。よくあるやつ。",
        "en": "A hapax is a word that shows up exactly once in a text. Yeah, I fucked up the name. It's just a file-sharing service. Nothing special."
      },
      "tech": ["TypeScript", "React", "lav", "Hono", "Lambda", "DynamoDB", "S3", "EventBridge Scheduler", "Web Crypto API", "Terraform", "GitHub Actions", "Vitest", "Playwright"],
      "repo": "https://github.com/gakushu-lab/hapax",
      "liveUrl": "https://hapax.tom.gakushu.now/",
      "pitch": {
        "ja": "ただのファイル共有サービスですけどいや〜これ最近やった中で1番割と頑張りましたね〜。ドメイン見てもらったらモロですけど学習用なんすね。ただ、自分で社内研修専用でAWSのOrganizationUnitとSCP作って、その例としてリリースしてるアプリなんで、そういう意味で頑張りました。",
        "en": "It's just a file-sharing service, but honestly, it's the one I busted my ass on most lately. The domain gives it away: it's a learning thing. I built an AWS organizational unit and SCPs just for in-house training, and this app ships as the example for them. That's the part I'm proud of."
      },
      "spot": { "index": 1, "color": "#d95f79" }
    },
    {
      "id": "ahab",
      "title": "ahab",
      "main": true,
      "summary": {
        "ja": "Ahab船長ですね。銛で白鯨を狩ったっていう。dockerの状態をdockerで見せようという変な取り組み。ぶっちゃけdocker desktop下位互換",
        "en": "Captain Ahab, the guy who went after the white whale with a harpoon. A weird attempt to show Docker's state using Docker. Honestly, a shittier Docker Desktop."
      },
      "tech": [{ "ja": "Go 1.27 (標準ライブラリのみ)", "en": "Go 1.27 (standard library only)" }, "Docker Engine API", "Server-Sent Events", "Vanilla JS", "Mermaid", "lav", "Docker (scratch)", "GHCR", "GitHub Actions"],
      "repo": "https://github.com/tommykey-apps/ahab",
      "pitch": {
        "ja": "dockerの状態をdockerで見せようという変な取り組み。ぶっちゃけdocker desktop下位互換どす。Goにハマってた時のですね。goといえばdockerという安直なあれです。frontはめんどかったんでAIにvanilaJSで書かせてますですハイ",
        "en": "A weird attempt to show Docker's state using Docker. Honestly, a worse Docker Desktop. Made it back when I was hooked on Go. Go means Docker, right? Yeah, that lazy logic. The frontend was a chore, so I had AI write it in vanilla JS. So there."
      },
      "spot": { "index": 2, "color": "#8fd95f" }
    },
    {
      "id": "sanjal",
      "title": "sanjal",
      "main": true,
      "summary": {
        "ja": "ヒンディー語で網、ネットワークを意味します。ネットワークの勉強してる時にイメージしやすいように作りました。",
        "en": "Hindi for net, as in network. Built it so I could actually picture networks while studying them."
      },
      "tech": ["Go 1.27", "hynt", "Mermaid", "lav", "GoReleaser", "GitHub Actions"],
      "repo": "https://github.com/tommykey-apps/sanjal",
      "pitch": {
        "ja": "ネットワークの勉強してる時にイメージしやすいように作りました。ネットワークの可視化かなできるの。Go書くのに飽きてAIに作らせたからか、全然思い入れがない。",
        "en": "Built it so I could actually picture networks while studying them. It visualizes networks, I guess. I got sick of writing Go and had AI build it, so I have zero attachment to it, lol."
      },
      "spot": { "index": 3, "color": "#5f6ed9" }
    },
    {
      "id": "hynt",
      "title": "hynt",
      "summary": {
        "ja": "ウェールズ語で道だった様な。普通にヒントって読みます。sanjalの中で動いてますが単独でも使えます。ホストのネットワークを丸っと出力します",
        "en": "Welsh for road, I think? Just say \"hint\". It runs inside sanjal but works fine on its own. Dumps your host's whole network."
      },
      "tech": ["Go 1.27", "iproute2", "nftables", "GoReleaser", "GitHub Actions"],
      "repo": "https://github.com/tommykey-apps/hynt",
      "spot": { "index": 4, "color": "#5fbcd9" }
    },
    {
      "id": "cinis",
      "title": "cinis",
      "summary": {
        "ja": "サイニス、何かの言葉で燃やすですね。hapaxの文字だけ版ですわ。仕事でパスワード交換する時用すね",
        "en": "Cinis. Means burning in some language or whatever. Basically hapax, but text only. For swapping passwords at work."
      },
      "tech": ["PHP 8.4", "Laravel 13", "Bref v3", "Lambda (arm64)", "DynamoDB", "SvelteKit 2", "Svelte 5", "Tailwind CSS v4", "lav", "WebCrypto API", "Terraform", "GitHub Actions", "Playwright", "CloudFront"],
      "repo": "https://github.com/tommykey-apps/cinis",
      "liveUrl": "https://cinis.tommykeyapp.com/",
      "spot": { "index": 5, "color": "#d9855f" }
    },
    {
      "id": "ui-components",
      "title": "ui-components",
      "summary": {
        "ja": "Svelte 5 コンポーネント集。集と言いつつ1個だけ。ガントみたいなやつです。shadcn/ui-svelteになかったってだけ",
        "en": "A Svelte 5 component collection. Calls itself a collection, has exactly one. Some Gantt-ish thing. Only made it because shadcn/ui-svelte didn't have one."
      },
      "tech": ["Svelte 5", "svelte-package", "Vite 8", "Storybook 10", "Changesets", "date-fns", "flox", "GitHub Actions"],
      "repo": "https://github.com/tommykey-apps/ui-components",
      "spot": { "index": 6, "color": "#a15fd9" }
    },
    {
      "id": "kiichiro",
      "title": "kiichi.ro",
      "summary": {
        "ja": "今あなたが見てるこのサイトのソースですよ笑",
        "en": "The source of the site you're looking at right now, lol."
      },
      "tech": ["SvelteKit 2", "Svelte 5", "Three.js", "adapter-static", "Cloudflare Workers", "GitHub Actions"],
      "repo": "https://github.com/tommykey0925/kiichiro",
      "liveUrl": "https://kiichi.ro/",
      "credits": [
        "Bee by jeremy [CC-BY] via Poly Pizza",
        "Flower by Zoe XR [CC-BY] via Poly Pizza",
        "Honeybee by Twitter (Twemoji) [CC-BY 4.0]"
      ],
      "spot": { "index": 7, "color": "#d95f5f" }
    }
  ]
) satisfies Work[];

export const featured = works.filter((w) => w.spot);

export const showcase = works.filter((w) => w.main);

export const others = works.filter((w) => !w.main);
