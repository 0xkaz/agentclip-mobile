# AgentClip Mobile（日本語）

[AgentClip](https://agentclip.dev) のクロスプラットフォーム（iOS / Android）モバイルクライアント。
**Expo + React Native + TypeScript** で実装しています。外出先でテキストやリンクを保存し、タグで
整理し、キーワード／セマンティック検索で探し、MCP 対応の AI エージェントから後で参照できます。

> 単一コードベースで両プラットフォームに対応。アプリは既存の AgentClip REST API を呼び出します
> （このリポジトリにバックエンドは含まれません）。

## 主な機能

- 🔐 **ログイン**: ネイティブ Google Sign-In（`@react-native-google-signin`）または API トークンの
  貼り付け。トークンは `expo-secure-store` で端末に暗号化保存します。
- 📋 **一覧**: 最近のクリップをプルダウン更新・無限スクロールで閲覧。
- 🔎 **検索**: **キーワード**検索と**セマンティック**（ベクトル）検索の 2 モード。
- ✍️ **作成 / 編集 / 削除**: タイトル・Markdown 本文・タグ・任意の参照 URL。
- 📤 **共有シート連携**: ネイティブの iOS Share Extension と Android の `SEND` インテントフィルタ
  （`expo-share-intent`）により、任意のアプリからテキスト／URL を AgentClip に共有でき、内容が
  新規作成フォームに自動入力されます。
- 🙈 **暗号化クリップ**: マスク表示し、トグルで復号表示。
- 📡 **オフライン表示**: 接続が切れるとバナーを表示（キャッシュの読み取り専用）。

## スクリーンショット

<img src="assets/screenshots/home.png" alt="AgentClip — ホーム画面" width="280" />

## ダウンロード / インストール

アプリは AgentClip バックエンドに接続します。既定はホスト済みインスタンスを指します。
自前のバックエンドを使う場合は `EXPO_PUBLIC_API_BASE_URL`、またはアプリ内の
**設定 → ベース URL を上書き** で変更してください。

- **Android** — [最新リリース](https://github.com/0xkaz/agentclip-mobile/releases/latest) から `AgentClip-<version>.apk`
  をダウンロードし、ブラウザ/ファイルマネージャに「提供元不明アプリのインストール」を
  許可してから APK を開きます。リリースビルドは単体動作（開発サーバー不要）。
- **iOS** — Apple はファイルからのインストール（TestFlight / App Store 以外）を許可
  しないため、iOS バイナリは配布していません。Xcode で自前ビルドしてください
  （`npx expo run:ios`）。

プライバシーポリシー・利用規約は [PRIVACY.md](./PRIVACY.md) /
[TERMS.md](./TERMS.md) を参照してください。

## アーキテクチャ

フレームワーク非依存の **core** と、薄い **Expo UI** 層に分割しています。

```
src/core/        純粋な TypeScript（React Native 非依存）。ユニットテスト対象。
  api/           fetch ベースの HttpClient と型付き API 呼び出し
  auth/          トークンモデル・Google OAuth の URL/コールバック処理
  lib/           マスク・検索パラメータ・整形・バリデーション
  model/         スニペットのドメイン型とパース
  config.ts      環境変数からの設定解決
src/             Expo / React Native 層
  adapters/      SecureStore によるトークン・設定の永続化
  store/         Zustand ストア（認証・設定）
  hooks/         TanStack Query フック（CRUD・検索）
  api/           core クライアントと認証/設定を結ぶ React コンテキスト
  components/    再利用 UI（ClipCard, SearchBar, Button …）
app/             expo-router のファイルベースルート（タブ・ログイン・詳細・編集）
tests/           src/core に対する Node テストランナーのテスト
```

ビジネスロジックを `src/core` に集約することで、React Native ランタイムを起動せずに軽量な
ツールチェーン（`tsc` ＋ Node テストランナー）で高速にテストできます。

## 必要環境

- Node.js 20 以上 と npm
- 実機 / シミュレータ実行: [Expo Go](https://expo.dev/go)、または Xcode / Android Studio
- （任意）ストア配布用に `eas-cli`

## セットアップ

```bash
npm install
cp .env.example .env   # 値を編集

npm run start          # Expo 開発サーバー（i / a / w で iOS / Android / web）
```

### 環境変数

クライアントに埋め込まれるのは `EXPO_PUBLIC_*` のみです。サーバー側の機密情報は置かないでください。

| 変数                           | 説明                                                 | 既定値                        |
| ------------------------------ | ---------------------------------------------------- | ----------------------------- |
| `EXPO_PUBLIC_API_BASE_URL`     | AgentClip REST API のベース URL                      | `https://agentclip.0xkaz.com` |
| `EXPO_PUBLIC_GOOGLE_CLIENT_ID` | Google OAuth クライアント ID（空なら Google 非表示） | _(空)_                        |
| `EXPO_PUBLIC_API_TIMEOUT_MS`   | リクエストのタイムアウト（ミリ秒）                   | `15000`                       |

API ベース URL は **設定** タブから実行時に上書きすることもできます。

> **フォークする場合**: コミット済みの既定値 — API ホスト（`src/core/config.ts`）、
> Bundle ID / package `com.agentclip.mobile`、`app.json` の Google iOS URL スキーム
> — は**公式ビルド用の値**です。自前のバックエンドや独自ビルドを公開する場合は、API
> ベース URL・Bundle ID/package・Google OAuth クライアント ID を自分のものに変更して
> ください。

## 開発コマンド

```bash
make help            # タスク一覧
make lint            # core の型チェック＋整形チェック
make test            # core のユニットテスト（Node テストランナー）
make typecheck-app   # アプリ全体の型チェック（`make install` 後）
make format          # Prettier で自動整形
make start           # Expo 開発サーバー
```

push する前に `make lint` と `make test` を緑に保ってください。

### ローカルモック API

既定の `EXPO_PUBLIC_API_BASE_URL` はホスト済み AgentClip API を指します。オフラインで全機能
（ログイン・一覧・検索・作成・編集・削除・復号）を試したいとき、または **Web** ビルド（ホスト API
の CORS 設定が `localhost` オリジンを拒否する場合がある）では、同梱のモックを起動します。

```bash
make mock        # http://localhost:8788、依存ゼロ、CORS 許可
```

アプリで **設定 → ベース URL を上書き** にモックの URL を入力します（API トークンは任意の文字列で
OK。入力後、Home で下に引っ張って再取得）。

- Web / iOS シミュレータ: `http://localhost:8788`
- 実機（Expo Go）: `http://<MacのLAN IP>:8788`（例 `http://192.168.0.111:8788`）

### トラブルシューティング

- **「API に到達できない」/ クリップが読み込めない** — 設定中の URL にバックエンドがありません。
  `EXPO_PUBLIC_API_BASE_URL`（または設定の上書き）を実 API に向けるか、上記モックを使ってください。
  **Web** ビルドでは API 側で CORS 許可も必要です。
- **Web で確認ダイアログのボタンが反応しない** — 修正済み。react-native-web は `Alert.alert` の
  ボタンを実装しないため、クロスプラットフォームのダイアログ（`src/lib/dialog.ts`）を使用します。

## ストア向けビルド

```bash
npm install -g eas-cli
eas login
make build           # eas build --platform all
```

EAS プロファイルは `eas.json` にあります。

## Google ログイン（ネイティブ）

ログインはネイティブ SDK
[`@react-native-google-signin/google-signin`](https://react-native-google-signin.github.io/) を
使うため、**開発ビルド**（Expo Go 不可）で動作します。端末上でサインインして Google の **ID トークン**
を取得し、バックエンド（`POST /auth/google/native`）へ送信。バックエンドが Google の JWKS で検証し、
AgentClip のトークンを返します。端末側でクライアント **シークレットは不要**です。

[Google Cloud Console](https://console.cloud.google.com/apis/credentials) でクライアント ID を作成します。

| プラットフォーム | Google Cloud での種別                    | 設定 / 用途                                                                       |
| ---------------- | ---------------------------------------- | --------------------------------------------------------------------------------- |
| **Web**          | 「ウェブ アプリケーション」              | `EXPO_PUBLIC_GOOGLE_CLIENT_ID_WEB` → `webClientId`。ID トークンの `aud` になる    |
| **iOS**          | 「iOS」（Bundle `com.agentclip.mobile`） | `EXPO_PUBLIC_GOOGLE_CLIENT_ID_IOS` ＋ `app.json` に逆引きクライアント ID スキーム |
| **Android**      | 「Android」（パッケージ + 署名 SHA‑1）   | `EXPO_PUBLIC_GOOGLE_CLIENT_ID_ANDROID`                                            |

- 重要なのは **Web クライアント ID**。ネイティブ SDK が返す ID トークンの audience がこれになり、
  バックエンドが `aud` を検証します。未設定（`EXPO_PUBLIC_GOOGLE_CLIENT_ID` も含め）なら Google
  ボタンは非表示になり、API トークン貼り付けでログインします。
- **iOS の逆引きクライアント ID** は `app.json` の `@react-native-google-signin/google-signin`
  プラグインに `iosUrlScheme`（`com.googleusercontent.apps.<id>`）として設定し、`npx expo prebuild`
  を再実行します。
- **Android の SHA‑1**: ビルドに署名するキーストアの指紋（EAS は `eas credentials`、ローカル
  デバッグは `keytool -list -v -keystore ~/.android/debug.keystore -alias androiddebugkey
-storepass android`）。
- **バックエンド契約**: `POST /auth/google/native` は `{ "idToken": "..." }` を受け取り、
  `{ "token": "...", "tokenType": "Bearer" }` を返します。

## Share Extension（ネイティブ）

共有ターゲットはネイティブコードを追加するため、Expo Go ではなく**開発ビルド**で動作します。

```bash
npx expo prebuild              # ios/ android/ を拡張付きで生成
npx expo run:ios               # または eas build --profile development
npx expo run:android
```

設定は `app.json` の `expo-share-intent` プラグイン（`iosActivationRules`,
`iosAppGroupIdentifier`, `androidIntentFilters`）にあります。受け取り処理は
`src/components/ShareIntentHandler.tsx` で、共有内容をクリップ編集画面へ渡します。

## macOS での動作確認

| 目的                               | 方法                                                              |
| ---------------------------------- | ----------------------------------------------------------------- |
| コアロジック / ユニットテスト      | `make test`（シミュレータ不要）                                   |
| UI を手早く（ネイティブ機能なし）  | `npm run web`、または実機の Expo Go（共有拡張は無効）             |
| iOS シミュレータ（フル機能）       | Xcode + `npx expo run:ios`                                        |
| Android エミュレータ（フル機能）   | Android Studio + `npx expo run:android`                           |
| Share Extension / ネイティブ OAuth | 開発ビルド（`expo run:*` または `eas build`）が必要。Expo Go 不可 |

macOS なら Xcode で **iOS** をローカルにビルド・実行できます。Android Studio で Android も可能です。

## API 仕様（クライアントが期待するエンドポイント）

| メソッド | パス                        | 用途                         |
| -------- | --------------------------- | ---------------------------- |
| GET      | `/api/snippets`             | 一覧（`limit`, `cursor`）    |
| GET      | `/api/snippets/search`      | 検索（`q`, `mode`, `limit`） |
| GET      | `/api/snippets/:id`         | 取得                         |
| POST     | `/api/snippets`             | 作成                         |
| PATCH    | `/api/snippets/:id`         | 更新                         |
| DELETE   | `/api/snippets/:id`         | 削除                         |
| POST     | `/api/snippets/:id/decrypt` | 暗号化クリップの復号         |
| POST     | `/auth/google/native`       | Google ID トークンの交換     |

全リクエストに `Authorization: Bearer <token>` を付与します。401/403 を受け取ると自動的に
ログアウトします。

## ライセンス

MIT — [LICENSE](./LICENSE) を参照してください。
