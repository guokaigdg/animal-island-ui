# Animal Island UI

<div align="center">
    <img src="img/logo.png" alt="animal-island-ui" style="border-radius: 24px; width: 220px; display: block; margin: 0 auto;" />
</div>
<p align="center">
    <a href="../LICENSE"><img src="https://img.shields.io/badge/license-MIT-orange.svg?style=flat-square" alt="License: MIT"></a>
    <a href="https://www.npmjs.com/package/animal-island-ui"><img src="https://img.shields.io/npm/dm/animal-island-ui.svg?style=flat-square" alt="Monthly downloads"></a>
    <a href="https://www.npmjs.com/package/animal-island-ui"><img src="https://img.shields.io/npm/v/animal-island-ui?label=version&style=flat-square" alt="Version"></a>
    <img src="https://img.shields.io/badge/a11y-WAI--ARIA%20APG-brightgreen?style=flat-square" alt="Accessibility">
    <br/>
    <img src="https://img.shields.io/badge/React-19-61dafb?style=flat-square&logo=react&logoColor=white" alt="React 19">
    <img src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript">
    <a href="https://github.com/guokaigdg/animal-island-ui/stargazers"><img src="https://img.shields.io/github/stars/guokaigdg/animal-island-ui?style=flat-square" alt="Stars"></a>
    <a href="https://atomgit.com/guokaigdg/animal-island-ui"><img alt="AtomGit Star" src="https://atomgit.com/guokaigdg/animal-island-ui/star/badge.svg"></a>
</p>

<p align="center">
    <a href="https://trendshift.io/repositories/34594?utm_source=trendshift-badge&amp;utm_medium=badge&amp;utm_campaign=badge-trendshift-34594" target="_blank" rel="noopener noreferrer"><img src="https://trendshift.io/api/badge/trendshift/repositories/34594/daily?language=TypeScript" alt="guokaigdg%2Fanimal-island-ui | Trendshift" width="250" height="55"/></a>
    <a href="https://hellogithub.com/repository/guokaigdg/animal-island-ui" target="_blank"><img src="https://api.hellogithub.com/v1/widgets/recommend.svg?rid=98ecff41d142466d8d72694a6fadf9e9&claim_uid=pyGqTPIRMdo7fBS&theme=neutral" alt="Featured｜HelloGitHub" style="width: 250px; height: 54px;" width="250" height="54" /></a>
    <a href="https://atomgit.com/guokaigdg/animal-island-ui"><img alt="AtomGit G-Star" src="https://atomgit.com/guokaigdg/animal-island-ui/star/new_badge.svg"></a>
</p>

<p align="center">
    <a href="../README.md">English</a> | <a href="./README.zh-CN.md">简体中文</a> | 日本語
</p>

<h2>
    <img src="img/icons/bell.svg" width="18" alt="" />
    はじめに
</h2>

Animal Island UI は、TypeScript で書かれた軽量な React コンポーネントライブラリです。島の暮らしをイメージした温かみのあるデザインが特徴で、イラストやレイアウト、アイコン、アニメーションはすべて作者が一から制作しています。

<h2>
    <img src="img/icons/monitor.svg" width="18" alt="" />
    プレビュー
</h2>

- オンラインプレビュー：[animal-island-ui](https://guokaigdg.github.io/animal-island-ui/#/)

<h2>
    <img src="img/icons/git-branch.svg" width="18" alt="" />
    関連プロジェクト
</h2>

- アイコン（**naive-icons**）：<https://github.com/guokaigdg/naive-icons>
- Vue 版（**animal-island-vue**）：<https://github.com/guokaigdg/animal-island-vue>
- WeChat ミニプログラム版（**animal-island-wx**）：<https://github.com/lns567/animal-island-wx>
- Flutter 版（**animal-island-ui-flutter**）：<https://github.com/Ibuprofenighty/animal-island-ui-flutter>

<h2>
    <img src="img/icons/users.svg" width="18" alt="" />
    コミュニティ作品
</h2>

[Discussions → Show and tell](https://github.com/guokaigdg/animal-island-ui/discussions/categories/show-and-tell) で作品を共有し、コミュニティのさまざまなアイデアに触れてみましょう。

<h2>
    <img src="img/icons/ai-agent.svg" width="18" alt="" />
    AI で Animal Island UI 風のページを生成
</h2>

### 方法 1：AI コーディングエージェントにスキルを追加する（推奨）

Claude Code、Codex、Cursor などの AI コーディングエージェントをお使いの場合は、次のコマンドで [animal-island-ui-style スキル](../skills/animal-island-ui-style/README.md)をインストールしてください。

```bash
skills add guokaigdg/animal-island-ui
```

### 方法 2：ワンクリックプロンプトを使う（コードの記述もインストールも不要）

コードを書かずにページを作りたい方には、[ワンクリックプロンプト](./one-click-prompt.md)がおすすめです。npm もビルドツールも必要ありません。

**使い方**

1. [`docs/one-click-prompt.md`](./one-click-prompt.md) のコードブロック内のプロンプトをすべてコピーします。
2. URL にアクセスできる AI ツール（Cursor、Claude、ChatGPT、Gemini、v0、Bolt など）に貼り付けて送信します。
3. AI にどんなページを作りたいか聞かれたら、「個人ブログ」「商品一覧」「FAQ」などと一言で答えます。
4. 生成されたファイルを `index.html` として保存し、ダブルクリックしてブラウザでプレビューします。

<h2>
    <img src="img/icons/download.svg" width="18" alt="" />
    インストール
</h2>

```bash
npm install animal-island-ui
```

<h2>
    <img src="img/icons/rocket.svg" width="18" alt="" />
    クイックスタート
</h2>

> ⚠️ **アプリのエントリーポイントに `import 'animal-island-ui/style'` を追加してください。** この行がないと、コンポーネントの標準スタイルとフォントが読み込まれません。

```tsx
import { Button, Card } from 'animal-island-ui';
import 'animal-island-ui/style';

function App() {
    return (
        <div>
            <Button type="primary">冒険を始める</Button>
            <Card color="app-blue">島へようこそ！</Card>
        </div>
    );
}
```

<h2>
    <img src="img/icons/copy.svg" width="18" alt="" />
    ドキュメント
</h2>

ドキュメントは対象読者と用途に応じて分類しています。原文は英語で、中国語訳は [`docs/zh-CN/`](./zh-CN/) にあります。

| ドキュメント                                                                   | 用途                                                                                                                                                  |
| ------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`docs/design-system/`](./design-system/README.md)                             | デザインシステムの基本仕様。デザイントークン、デザインルール、各コンポーネントのピクセル単位の仕様、CSS 変数のテンプレートをまとめています。          |
| [`skills/animal-island-ui-style/`](../skills/animal-island-ui-style/README.md) | React プロジェクトでのページ作成や、単独で動作する HTML ファイルの生成に使えるスキル。コンポーネント別の props リファレンスも含まれます。             |
| [`docs/one-click-prompt.md`](./one-click-prompt.md)                            | コードを書かずにページを作成できるワンクリックプロンプト。AI がデザイン仕様を読み取り、ブラウザでプレビューできる `index.html` ファイルを生成します。 |
| [`docs/design-prompts.md`](./design-prompts.md)                                | v0、Figma AI、Midjourney、DALL-E などのデザイン・画像生成ツール向けのプロンプト。関連するデザイン仕様へのリンクもあります。                           |
| [`docs/development/`](./development/README.md)                                 | リポジトリの構成、コンポーネント開発、コーディング規約、テスト、ビルド要件をまとめた開発ガイド。                                                      |
| [`docs/adr/`](./adr/README.md)                                                 | アーキテクチャ決定記録（ADR）。                                                                                                                       |
| [`AGENTS.md`](../AGENTS.md)                                                    | このリポジトリで作業する AI コーディングエージェント向けの手引き。                                                                                    |
| [`CONTRIBUTING.md`](../CONTRIBUTING.md)                                        | プロジェクトへの貢献方法。                                                                                                                            |

<h2>
    <img src="img/icons/terminal.svg" width="18" alt="" />
    ローカル開発
</h2>

```bash
# リポジトリをクローン
git clone https://github.com/guokaigdg/animal-island-ui.git
cd animal-island-ui

# 依存パッケージをインストール
npm install

# デモサイトの開発サーバーを起動
npm run dev

# コンポーネントライブラリをビルド
npm run build

# デモサイトをビルド
npm run build:demo
```

<h2>
    <img src="img/icons/shield.svg" width="18" alt="" />
    ライセンスと免責事項
</h2>

- 本プロジェクトは **MIT ライセンス** の下で公開されています —— ソフトウェアのコピーを自由に使用、複製、改変、統合、公開、配布、サブライセンス、販売できます（商用利用を含む。全文は [LICENSE](../LICENSE) ファイルを参照）。すべてのコピーまたは相当な部分に、上記の著作権表示とこの許諾表示を含める必要があります。
- 本ソフトウェアは現状のまま提供され、いかなる保証も伴いません。作者は、本ソフトウェアの使用に起因する損害賠償請求や損害などについて、一切の責任を負いません。本コンポーネントライブラリの使用に伴うリスクは、すべて利用者が負担します。
- Animal Island UI は独立して開発されたオープンソースプロジェクトです。いずれのゲーム会社の公式製品でもなく、ゲーム会社から許諾や公認を受けているものでもありません。
- 本リポジトリ内のすべての視覚素材（アイコン、イラスト、アニメーション）は本プロジェクトのために制作されたオリジナル作品です。

<h2>
    <img src="img/icons/medal.svg" width="18" alt="" />
    謝辞
</h2>

[Codex for Open Source](https://openai.com/form/codex-for-oss/) プログラムを通じて Animal Island UI のメンテナンスを支援してくださった [OpenAI](https://openai.com/) に心より感謝いたします。

<h2>
    <img src="img/icons/heart.svg" width="18" alt="" />
    サポート
</h2>

- 最も手軽な応援方法は、リポジトリにスターを付けて、ほかの人にも紹介することです。アイデアやご提案があれば、ぜひ [Issue](https://github.com/guokaigdg/animal-island-ui/issues) や PR をお寄せください。

- このプロジェクトがお役に立ったら、開発者の猫に猫缶をひとつごちそうしませんか？実は、この島を動かしているのは猫なんです！[この島を応援する](https://guokaigdg.github.io/home/payment.html)
