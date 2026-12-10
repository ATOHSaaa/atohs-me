# atohs.me

伊藤祥太（あとーす）の個人サイト（ポートフォリオ・ブログ・メモなど）のソースです。[Astro](https://astro.build/) で静的サイトを生成し、[Cloudflare Workers](https://developers.cloudflare.com/workers/) の静的アセットとして配信しています。

## 公開URL・デモ

| 種別 | URL | 確認（2026-12-10 時点） |
|------|-----|-------------------------|
| 本番（カスタムドメイン） | https://atohs.me/ | HTTP 200（`server: cloudflare`）。Worker `atohs-me` にカスタムドメイン `atohs.me` を割り当て済み |
| Workers 既定 URL | https://atohs-me.atohslit1113.workers.dev/ | HTTP 200（同一 Worker の `workers.dev`） |
| 埋め込みミニゲーム | https://atohs.me/works/hanoi-clicker/ | HTTP 200 |

**公開していない／到達できない URL**

- **GitHub Pages**: リポジトリは `has_pages: false`（GitHub API）。`https://atohsaaa.github.io/atohs-me/` は HTTP 404。
- 旧ホスティング用の `public/CNAME`（`atohs.me`）はリポジトリに残っていますが、本番 DNS は Cloudflare 側です。

## 主な機能

静的生成（`output: 'static'`）で、主に次のページを公開しています（本番 URL はいずれも curl で 200 を確認済み）。

- **トップ**（`/`）— Bento 風レイアウト（`HomeBento`）
- **About**（`/about/`）— `src/content/about/`
- **ブログ**（`/blog/`）— Markdown 記事、タグ（`/blog/tags/`）、執筆統計（`/blog/stats/`、`/stats` からリダイレクト）
- **Memo**（`/memo/`）— Scrapbox 風記法（正本は `src/content/memo/*.md`）。タグページ、リンク・バックリンク、ビルド時の単語リンク（`src/lib/memo-linking/`）
- **Keywords**（`/keywords/`）— `src/content/keywords/`
- **Works**（`/works/`）— 個人プロジェクト一覧と、同梱の **ハノイクリッカー**（`public/works/hanoi-clicker/`）
- **Resume**（`/resume/`）— `src/content/career/` など
- **Contact**（`/contact/`）、**Cat in the park.**（`/cat-in-the-park/`）、**太宰治と私**（`/project/osamudazai-and-me/`）

ブログ Markdown では、リンクカード・Amazon カード・X 埋め込み・脚注（`[[...]]`）などの remark プラグインを利用できます（`astro.config.mjs`）。

### Skills（`/skills/`）

`src/lib/skills.ts` の `SKILLS_SECTION_PUBLISHED` は **`false`** です。

- **一覧** https://atohs.me/skills/ — 本番・ローカルビルドとも HTML が生成され HTTP **200**（サイトマップにも `/skills/` のみ掲載）。
- **各スキル詳細** `/skills/<slug>/` — `getStaticPaths()` が空のため **404**（例: `/skills/wordpress/`）。ヘッダーナビにも Skills リンクはありません。
- 詳細ページまで公開する場合は `SKILLS_SECTION_PUBLISHED` を `true` にしてビルド・デプロイしてください。

## 使い方

### サイトを閲覧する

上記の本番 URL をブラウザで開きます。

### コンテンツを追加・更新する

- **ブログ**: `src/content/blog/<slug>.md`（OGP: `public/blog/<slug>/og.png`、`npm run og:generate -- --slug=<slug>`）
- **Memo**: `src/content/memo/`（Cosense / 井戸端からの取り込みは任意・下表）
- **About / Keywords / Career**: 各 `src/content/` 配下

### 本番へ反映する

commit 済みの状態で:

```bash
npm run ship
```

`ship` はビルド → Cloudflare デプロイと `git push`（並列）→ 成功後 IndexNow。`CLOUDFLARE_API_TOKEN` が必要です。`CLOUDFLARE_ACCOUNT_ID` は `npm run ship` / `npm run deploy:cf` が `scripts/cloudflare-account-id.sh` で付与します。

プレビューのみ:

```bash
npm run build
npm run deploy:cf
```

[GitHub Actions（`.github/workflows/ci.yml`）](.github/workflows/ci.yml) は push / PR 時のビルド検証のみで、本番デプロイは行いません。

## ローカルでの動かし方

**要件**: Node.js `>=22.23.4`（`package.json` の `engines`）

```bash
npm install
npm run dev
```

http://localhost:4321 で開発サーバーが起動します。

```bash
npm run build
npm run preview
```

成果物は `dist/`。`npm run build` は IndexNow 用の公開キーファイルと `dist/_redirects` も生成します。

### 必要なときだけ実行するスクリプト

| 用途 | コマンド |
|------|----------|
| 記事 OGP（不足分 / 全件） | `npm run og:generate -- --slug=<slug>` / `npm run og:generate:force` |
| favicon / OGP 用ロゴ | `npm run favicon:generate` |
| リンクカード定義 | `npm run link-card-ogp:refresh` |
| Cosense → Memo | `npm run memo:sync` |
| 井戸端 → Memo | `npm run memo:import-idobata -- <YYYY-MM-DD>` |
| ハノイクリッカー同梱資産の同期 | `npm run sync:hanoi-clicker`（ローカルの `Projects/hanoi-clicker` からコピー） |
| IndexNow 手動送信 | `npm run indexnow:submit` |

増分静的ビルドの注意は [AGENTS.md](./AGENTS.md)。フル再ビルドは `npm run build -- --force`。

## 使っている技術

| 分野 | 技術 |
|------|------|
| フレームワーク | Astro 7（静的出力、`experimental.incrementalBuild`） |
| コンテンツ | Astro Content Collections（blog / memo / about / keywords / career） |
| Markdown | `@astrojs/markdown-remark`、rehype-slug、カスタム remark / rehype |
| サイトマップ | `@astrojs/sitemap` |
| OGP | satori、@resvg/resvg-js |
| Memo | kuromoji（単語リンク） |
| アイコン | Font Awesome（SVG） |
| 配信 | Cloudflare Workers 静的アセット、Wrangler |
| CI | GitHub Actions（ビルドのみ） |

## 作者

伊藤祥太（あとーす）

- サイト: https://atohs.me
- X: [@atohsaaa](https://x.com/atohsaaa)