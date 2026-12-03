# atohs.me

Astro で構築したポートフォリオサイトです。

## 開発

```bash
npm install
npm run dev
```

http://localhost:4321 でプレビューできます。

## ビルド

```bash
npm run build
npm run preview
```

`dist/` に静的ファイルが出力されます。`dev` / `build` の前に自動スクリプトは走らない（下記「必要なときだけ」参照）。

### 必要なときだけ実行するスクリプト

| タイミング | コマンド |
|-----------|----------|
| 新規記事・タイトル/タグ/公開日変更 | `npm run og:generate -- --slug=<slug>` |
| OGP レイアウト変更 | `npm run og:generate:force` |
| `site-logo.png` 変更 | `npm run favicon:generate`（favicon と OGP 用円形ロゴ PNG） |
| リンクカード定義変更 | `npm run link-card-ogp:refresh` |
| Hanoi Clicker を同期 | `npm run sync:hanoi-clicker` |

`og:generate` は内部で `ensure-og-font` 相当のフォント確認も行う。

## ブログ

記事は `src/content/blog/` に Markdown で追加します。

```md
---
title: 記事タイトル
description: 概要
pubDate: 2026-07-17
# 同日に複数公開する場合は時刻も指定できる（並び順の制御用。表示は日付のみ）
# pubDate: 2026-08-31T23:00:00+09:00
draft: false
---

本文をここに書きます。
```

- 一覧: `/blog`
- 記事: `/blog/<ファイル名>`（例: `blog-open.md` → `/blog/blog-open`）
- OGP画像: `public/blog/<slug>/og.png` に配置（ビルドでは再生成しない）。新規記事やレイアウト変更時は `npm run og:generate`（不足分のみ）または `npm run og:generate:force`（全記事）
- 本文用画像: `src/content/blog/img/` に置き、Markdown で `![](./img/ファイル名.png)` と書く

## Memo

**本文の正本は `src/content/memo/*.md`**（Git 管理）。ビルド時に Astro コンテンツコレクションとして読み込み、Scrapbox 記法の本文を HTML に変換して `/memo/` 以下に出力する。ランタイムの API 呼び出しは行わない。

- 一覧: `/memo/`（カードグリッド・タイトル `YYYY-MM-DD` のみ・公開日の新しい順）
- 各ページ: `/memo/<タイトル>/`
- 同名ページのないタグ: `/memo/tag/<タグ>/`（そのタグを含む公開メモ一覧）
- 記事下にリンク・バックリンク・2 ホップ（共通リンク先ごとの関連メモ）をカード表示
- `[ページ]` / `#タグ` は公開ページへリンク（タイトルは大文字小文字・空白と `_` を同一視）。未公開・未存在は Scrapbox 風の非リンク表示
- 行内に `#private` があるページはビルド対象から除外
- 公開メモ・タグページは通常どおりインデックス可能（サイトマップに含める。`description` は抜粋ベース）

### Markdown の書き方

ファイル名はページ URL の slug と同じ（例: `2026-11-09.md` → `/memo/2026-11-09/`）。frontmatter の `title` を省略するとファイル名がタイトルになる。

```md
---
created: 2026-11-09T09:14:00+09:00
updated: 2026-11-10T12:00:00+09:00
---

本文は Scrapbox と同じ行記法（インデント・`[リンク]`・`#タグ`・`code:` ブロック）。
```

`draft: true` のページはビルド対象外。行内 `#private` も除外。

### Cosense から取り込む（任意）

初回や一括移行時は Scrapbox API で `src/content/memo/` に `.md` を書き出す。

```bash
export SCRAPBOX_SID='（connect.sid の値）'   # 非公開プロジェクト時
export SCRAPBOX_PUBLISH_TAG=publish           # 公開タグ制限を使うとき
SCRAPBOX_FORCE_REFRESH=1 npm run memo:sync
```

API 用の差分キャッシュは `.scrapbox-cache/`（Git 管理外）。日常の編集は `.md` を直して commit する。

**定期取り込み**: `.github/workflows/scheduled-memo-sync.yml` が毎日 Cosense から `npm run memo:sync` し、`src/content/memo/` に差分があれば commit して `npm run ship` する（`SCRAPBOX_SID`・`CLOUDFLARE_API_TOKEN` が Actions Secrets に必要。`SCRAPBOX_PUBLISH_TAG` は Variables）。手動は Actions の **Scheduled memo sync** → **Run workflow**。

### 井戸端の共同日記から取り込む（任意）

[井戸端](https://scrapbox.io/villagepump/)（`villagepump`）の日付ページには他者の記述や返信（`○○.icon`）が混ざる。atohs-me には**自分の行だけ**残す。

- **Cosense 同期**（`memo:sync`）: 本文が共同日記形式（複数の `名前.icon` 見出しや pin-diary テンプレ）のとき、自動で自分（既定 `atohs`）の段落だけに絞り、会話行を落とす（`IDOBATA_AUTHOR_ICON` で変更可）。
- **井戸端 API から日付指定で取り込み**:

```bash
npm run memo:import-idobata -- 2026-11-12
npm run memo:import-idobata -- --search --merge   # 井戸端で atohs.icon がある日付を一括
npm run memo:import-idobata -- 2026-11-12 --dry-run            # 書き込まず確認
```

`IDOBATA_SCRAPBOX_PROJECT`（既定 `villagepump`）、`IDOBATA_AUTHOR_ICON`（既定 `atohs`）。日記タイトルは `YYYY/MM/DD`。出典は frontmatter の `idobataViaDate` / `idobataViaUrl`（作者セクション行への `#` 付き）に入り、記事末尾にグレーで `via:井戸端` + 日付リンクとして表示する。

### メモの単語リンク（Phase 1〜3）

ビルド時に、メモタイトル・タグ・`/keywords/` から辞書を作り、リンクを拡張する（実装: `src/lib/memo-linking/`）。

| Phase | 内容 |
| --- | --- |
| 1 | 本文に出現する辞書語をサイドバー「単語リンク」に追加（`[...]` なしでも） |
| 2 | 辞書ヒットを `[...]` で補完（**Git の本文は変えず**ビルド時メモリ上のみ） |
| 3 | 括弧外プレーンテキストを kuromoji 名詞＋辞書で自動リンク（欧文・スペース含む語は最長一致） |

**リバート**（従来どおり `[...]` / `#tag` のみに戻す）:

```bash
export MEMO_LINK_ALL=0          # 一括オフ
# または個別
export MEMO_LINK_PHASE1=0
export MEMO_LINK_PHASE2=0
export MEMO_LINK_PHASE3=0
```

## デプロイ（Cloudflare Workers）

本番は **Cloudflare Workers**（Worker 名 `atohs-me`、`wrangler.jsonc` の `./dist` 静的アセット + `worker/index.ts`）で配信する。`/api/books/search` は Amazon Creators API へのプロキシ（認証情報は wrangler secret / `.dev.vars`）。GitHub Actions（`.github/workflows/ci.yml`）は **ビルド検証のみ**（push / PR）。Pages への自動デプロイは行わない。

#### 30冊チャレンジ（書影検索）

`/works/30-book-challenge/` の検索には次を Worker に登録する（**リポジトリに含めない**）:

```bash
npx wrangler secret put AMAZON_CREATORS_CREDENTIAL_ID
npx wrangler secret put AMAZON_CREATORS_CREDENTIAL_SECRET
npx wrangler secret put AMAZON_PARTNER_TAG
```

ローカル検証: `.dev.vars.example` を `.dev.vars` にコピーして値を入れ、`npm run build` のあと `npx wrangler dev`。

### 初回・ローカルからのデプロイ

1. [Cloudflare API トークン](https://developers.cloudflare.com/fundamentals/api/get-started/create-token/)を作成（Workers 書き込みなど。**値はリポジトリに含めない**）
2. シェルで認証（例）:

```bash
export CLOUDFLARE_API_TOKEN='…'
# CLOUDFLARE_ACCOUNT_ID は npm run ship / deploy:cf が scripts/cloudflare-account-id.sh で既定値を付与（上書き可）
```

3. ビルドして Workers にアップロード（**git は触らない** — プレビュー用）:

```bash
npm run build
npm run deploy:cf
```

`https://atohs-me.<account-subdomain>.workers.dev` で確認できる。設定のドライラン: `npm run deploy:cf:dry-run`

### 本番リリース（`ship`）

変更を **commit 済み**の状態で、**1 回ビルド**したあと **wrangler deploy** と **git push** を並列実行し、成功後に **IndexNow** でサイトマップ内 URL を送信する。

```bash
npm run ship
```

- `ship.sh` はデプロイ前に `scripts/cloudflare-account-id.sh` で `CLOUDFLARE_ACCOUNT_ID` を付与（複数 Cloudflare アカウント環境向け。上書きする場合は実行前に export）
- 未コミットの変更があると終了する（push 前に commit すること）
- ビルド失敗時は deploy / push しない
- IndexNow: キーは `public/indexnow-key.txt`（または `INDEXNOW_KEY`）。ビルド時に `public/{key}.txt` を生成（IndexNow 公式の検証用パス）。`api.indexnow.org` / Bing が 403 なら ship は失敗。手動: `npm run indexnow:submit` / `npm run indexnow:memo`
- force push はしない

DNS がまだ GitHub Pages のときは `ship` で Cloudflare 側だけ先に更新しても、一般ユーザーは Pages を見続ける。カスタムドメイン切替は下記 DNS を参照。

### wrangler と GitHub Pages 相当の挙動

| 項目 | 設定 |
|------|------|
| 出力 | Astro `dist/`（directory 形式の `index.html`、ルートに `404.html`） |
| 404 | `assets.not_found_handling`: `404-page` → 最寄りの `404.html` を HTTP 404 で返す |
| 末尾スラッシュ | `html_handling`: `auto-trailing-slash` + ビルド生成の `dist/_redirects` で **301**（`/about` → `/about/`。`html_handling` 単体は 307）。`canonical` / `og:url` は `src/lib/canonical-url.ts` で同じ形に正規化 |
| リダイレクト | Astro `redirects` で生成された HTML（例: `/my-business-experience/` → `/resume#career`） |
| CNAME | `public/CNAME` → ビルド後 `dist/CNAME`（DNS 切替までは GitHub Pages 設定もそのまま） |

### 静的アセットのキャッシュ（PageSpeed Insights）

Workers 本番では **Cloudflare ダッシュボードのレスポンスヘッダー** で長期キャッシュする（GitHub Pages 時代の `max-age=600` からの移行）。

#### 1. Cloudflare にサイトを追加（カスタムドメイン切替時）

1. [Cloudflare](https://dash.cloudflare.com/) → **ウェブサイトを追加** → `atohs.me`
2. 表示されたネームサーバーを、ムームードメイン等で設定（反映まで最大 24 時間、多くは数十分）
3. **Workers & Pages** → Worker `atohs-me` に **Custom Domain** `atohs.me`（必要なら `www`）を追加

#### 2. DNS（切替後）

GitHub Pages 用の `185.199.*` / `2606:50c0:*` レコードは、Workers カスタムドメイン追加後に Cloudflare が案内するレコードへ差し替える。**MX 等メール用レコードを消さない**こと。サブドメイン（他サービス）のレコードも移行チェックリストに含める（過去の移行記事 `github-pages-to-cloudflare-workers-migration` 参照）。

#### 3. SSL/TLS

**SSL/TLS** → 概要 → **Full (strict)**。**常に HTTPS を使用** をオン。初回は証明書発行に数分かかることがある。

#### 4. レスポンスヘッダー（PSI 対応）

**ルール** → **レスポンス ヘッダーを変更** → **ルールを作成**

**ルール A — ハッシュ付き静的アセット（immutable）**

- **ルール名**: 例 `Long cache for hashed assets`
- **条件（式エディタ）**:

```
(http.host eq "atohs.me") and (starts_with(http.request.uri.path, "/_astro/") or starts_with(http.request.uri.path, "/fonts/"))
```

- **操作**: ヘッダー `Cache-Control` を **設定** → `public, max-age=31536000, immutable`

**ルール B — 記事 OGP 画像（同一 URL で差し替えあり）**

`public/blog/<slug>/og.png` は `npm run og:generate` で更新するため、`immutable` は付けない。

- **ルール名**: 例 `Long cache for blog OGP PNG`
- **条件**:

```
(http.host eq "atohs.me") and (http.request.uri.path matches "^/blog/[^/]+/og\\.png$")
```

- **操作**: `Cache-Control` → `public, max-age=604800, stale-while-revalidate=86400`

#### 5. 確認

```bash
curl -sI https://atohs.me/fonts/roboto-latin-700-normal.woff2 | grep -ei 'cache-control|server|cf-ray'
curl -sI https://atohs.me/blog/blog-open/og.png | grep -ei 'cache-control|server|cf-ray'
```

`/_astro/` や `/fonts/` は `immutable`、`/blog/*/og.png` は 7 日キャッシュ + SWR が付いていれば OK。数分後に PSI を再計測。

### CI ビルドキャッシュ

`.github/workflows/ci.yml` で次を GitHub Actions キャッシュしている。

- `node_modules/.astro/` — 増分静的ビルドのキャッシュ（`incremental-build.json` と再利用 HTML）。`package-lock.json`・`astro.config.mjs`・`src/content/**` をキーに含める
- `npm` — `actions/setup-node` の `cache: npm`

**注意:** CI は `dist/` を artifact 化しない。本番反映はローカルの `npm run ship`（または `build` + `deploy:cf`）のみ。

## 増分静的ビルド

`astro.config.mjs` で `experimental.incrementalBuild: true` を有効にしている（Astro 7.2+ の**実験機能**）。`getStaticPaths()` で返したページのうち `cacheKey` 付きのものは、前回ビルドとデータ・依存コードが同じなら再レンダリングをスキップする。キャッシュ本体は **`node_modules/.astro/`** に保存される。

### エージェント・CI 作業時の注意

1. **実験機能** — 将来の Astro でフラグ名や仕様が変わる可能性がある。
2. **`cacheKey` は動的ルートで必須** — 新しい `[param].astro` を足すときは `getStaticPaths()` の各エントリに、内容が変わったとき必ず変わる `cacheKey` を付ける（コンテンツコレクションなら `String(entry.digest)` など）。
3. **記事ページの `cacheKey`** — `src/pages/blog/[slug].astro` は当該記事の `String(post.digest)` のみでよい（記事本文・フロントmatter の変更だけがそのページの出力に効く）。**他記事のタイトル・並びなど他記事データに依存する表示**を将来足す場合は、依存する digest なども `cacheKey` に含める。含めないと他記事だけ編集したときスキップされた HTML が古いまま残る（PR #23 で「最近書いた記事」削除前に再現確認済み）。
4. **レイアウト・コンポーネント・CSS・ミドルウェア** — ページから import されるテンプレート・CSS の変更は、多くの場合モジュール依存ハッシュで該当ルートが再生成される（本リポジトリでは `BaseLayout` が `blog.css` を読み込むため、CSS 変更は広い範囲が再生成されうる）。**ミドルウェア**は公式ドキュメントどおり、変更がキャッシュ済み prerender ページに反映されないことがある。心配な変更後のデプロイでは `astro build --force` を使うか、Actions のキャッシュキーに `src/**` や該当パスを含めて古い `node_modules/.astro` を復元しないようにする。
5. **`build.concurrency` を 1 より大きくしない** — 設定すると増分キャッシュは無効になる。
6. **フル再生成** — ローカルまたは CI で `npm run build -- --force`（`astro build --force`）。

### ローカル確認の例

```bash
rm -rf dist node_modules/.astro
npm run build          # 1 回目: 全ページ生成
npm run build          # 2 回目: ログに (restored) が並ぶ
```

記事 Markdown を 1 件だけ変えたビルドでは、その記事と影響を受けるタグ一覧などだけが `(+Nms)` となり、他は `(restored)` になる。

### 検証メモ（PR #23）

| 懸念 | 結果 |
|------|------|
| (3) 他記事タイトル変更（「最近書いた記事」あり） | **再現した**（当該 UI 削除前）。関連欄が古いタイトルのまま残った。 |
| (3) 再検証（「最近書いた記事」削除後） | 他記事タイトルのみ変更 → 当該記事のみ再生成、他記事ページは `(restored)` で**他記事タイトルへの参照なし**（問題なし）。 |
| (4) コンポーネント変更 | import グラフで該当ルート**再生成**（削除前の `BlogOtherPosts.astro` で確認）。 |
| (4) `blog.css` 1 行変更 | **BaseLayout 経由のため多数ページが再生成**（skills も含む）。通常の CSS デプロイで `--force` は必須ではない。 |
| (4) ミドルウェア | 本リポジトリに middleware 未使用。公式: 変更時は `--force` 推奨。 |

