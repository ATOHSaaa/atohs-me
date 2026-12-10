# atohs.me

伊藤祥太（あとーす）の個人サイト用リポジトリです。[Astro](https://astro.build/) で静的サイトを生成し、Cloudflare Workers の静的アセットとして本番配信しています。

## 公開URL・デモ

| 種別 | URL |
|------|-----|
| 本番サイト | https://atohs.me |
| 埋め込みミニゲーム | https://atohs.me/works/hanoi-clicker/ |

プレビューデプロイ（Workers）の URL は `https://atohs-me.<アカウントの workers.dev サブドメイン>/` の形式です（Worker 名は `wrangler.jsonc` の `atohs-me`）。

## 主な機能

サイトは静的生成（`output: 'static'`）で、主に次のコンテンツ・ページを公開します。

- **トップ**（`/`）— プロフィールの Bento 風レイアウト
- **About**（`/about/`）— 自己紹介（`src/content/about/`）
- **ブログ**（`/blog/`）— Markdown 記事、タグ一覧（`/blog/tags/`）、執筆統計（`/blog/stats/`。`/stats` からリダイレクト）
- **Memo**（`/memo/`）— Scrapbox 風記法のメモ（正本は `src/content/memo/*.md`）。タグページ、リンク・バックリンク表示、ビルド時の単語リンク拡張（`src/lib/memo-linking/`）
- **Keywords**（`/keywords/`）— 用語集（`src/content/keywords/`）
- **Works**（`/works/`）— 個人プロジェクトの一覧。サイト内に **ハノイクリッカー**（`public/works/hanoi-clicker/`）を同梱
- **履歴書**（`/resume/`）— 学歴・職歴など（`src/content/career/` などと連携）
- **Contact**（`/contact/`）、**Cat in the park.**（`/cat-in-the-park/`）、**太宰治と私**（`/project/osamudazai-and-me/`）ほか

ブログ Markdown では、カスタム remark プラグインによりリンクカード・Amazon カード・X（Twitter）埋め込み・脚注（`[[...]]`）などを利用できます（`astro.config.mjs` 参照）。

`src/lib/skills.ts` の `SKILLS_SECTION_PUBLISHED` が `false` のため、**Skills**（`/skills/`）用ページは現状ビルド対象に含まれません。

## 使い方

### サイトを閲覧する

ブラウザで https://atohs.me を開くだけです。特別なクライアントや API キーは不要です。

### コンテンツを追加・更新する

- **ブログ**: `src/content/blog/<slug>.md` に frontmatter 付き Markdown を追加・編集します。公開記事の OGP 画像は `public/blog/<slug>/og.png`（`npm run og:generate` で生成）。
- **Memo**: `src/content/memo/` の `.md` を編集します（Cosense / 井戸端からの取り込みは任意。下記スクリプト参照）。
- **About / Keywords / Career**: それぞれ `src/content/about/`、`src/content/keywords/`、`src/content/career/` を編集します。

新規ブログ記事やタイトル・タグ・公開日を変えたときは `npm run og:generate -- --slug=<slug>` を実行してください。

### 本番へ反映する

変更を commit したうえで、リポジトリルートから次を実行します（未コミットの変更があると失敗します）。

```bash
npm run ship
```

`ship` はビルド後に Cloudflare へのデプロイと `git push` を行い、成功後に IndexNow でサイトマップ内 URL を送信します。環境変数 `CLOUDFLARE_API_TOKEN` が必要です。`CLOUDFLARE_ACCOUNT_ID` は `npm run ship` / `npm run deploy:cf` が `scripts/cloudflare-account-id.sh` で付与します（事前に export して上書き可）。

プレビューのみ（git を触らない）の場合:

```bash
npm run build
npm run deploy:cf
```

GitHub Actions（`.github/workflows/ci.yml`）は push / PR 時の**ビルド検証のみ**で、本番デプロイは行いません。

## ローカルでの動かし方

**要件**: Node.js `>=22.23.4`（`package.json` の `engines`）

```bash
npm install
npm run dev
```

開発サーバーは http://localhost:4321 で起動します（Astro の既定）。

本番同等の出力を確認する場合:

```bash
npm run build
npm run preview
```

ビルド成果物は `dist/` に出力されます。`npm run build` は IndexNow 用キーファイルの生成と、`dist/_redirects` の生成も行います。

### 必要なときだけ実行するスクリプト

| 用途 | コマンド |
|------|----------|
| 記事 OGP 画像（不足分） | `npm run og:generate -- --slug=<slug>` |
| 記事 OGP 画像（全件） | `npm run og:generate:force` |
| favicon / OGP 用ロゴ | `npm run favicon:generate` |
| リンクカード定義の更新 | `npm run link-card-ogp:refresh` |
| Cosense から Memo 同期 | `npm run memo:sync`（`SCRAPBOX_SID` 等が必要な場合あり） |
| 井戸端から Memo 取り込み | `npm run memo:import-idobata -- <YYYY-MM-DD>` |
| ハノイクリッカー資産の同期 | `npm run sync:hanoi-clicker`（ローカルの別リポジトリパス前提） |
| IndexNow 手動送信 | `npm run indexnow:submit` |

増分静的ビルド（`experimental.incrementalBuild`）の注意点は [AGENTS.md](./AGENTS.md) を参照してください。フル再ビルドは `npm run build -- --force` です。

## 使っている技術

| 分野 | 技術 |
|------|------|
| フレームワーク | [Astro](https://astro.build/) 7（静的出力、実験的な増分ビルド） |
| コンテンツ | Astro Content Collections（blog / memo / about / keywords / career） |
| Markdown | `@astrojs/markdown-remark`、rehype-slug、カスタム remark / rehype プラグイン |
| サイトマップ | `@astrojs/sitemap` |
| OGP 画像生成 | satori、@resvg/resvg-js |
| Memo 形態素・リンク | kuromoji |
| アイコン | Font Awesome（SVG） |
| 本番ホスティング | [Cloudflare Workers](https://developers.cloudflare.com/workers/) 静的アセット（[Wrangler](https://developers.cloudflare.com/workers/wrangler/)） |
| CI | GitHub Actions（ビルドのみ） |

## 作者

伊藤祥太（あとーす）

- サイト: https://atohs.me
- X: [@atohsaaa](https://x.com/atohsaaa)