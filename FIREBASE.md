# 単語帳メーカーの権限設定

対象は Firebase プロジェクト `sagami-vocab-maker` の Cloud Firestore（default）です。GitHub Pages の更新と Firestore のルール公開は別の操作です。

## 1. 管理者を先に登録

1. [Authentication のユーザー一覧](https://console.firebase.google.com/project/sagami-vocab-maker/authentication/users)で、管理者本人が学校の Google アカウントでログインした行の「ユーザー UID」をコピーします。未登録ならメーカーで一度ログインします。
2. [Firestore のデータ](https://console.firebase.google.com/project/sagami-vocab-maker/firestore/databases/-default-/data)を開き、ルートのコレクション `admins` にドキュメントを作ります。ドキュメント ID はその UID と完全に同じにします。自動 ID は使いません。
3. フィールド名 `email`、型 `string`、値は Authentication に表示される管理者本人の学校メールアドレスとします。管理者が複数なら各自の UID で同じ登録をします。管理者の登録・解除は Firebase コンソールでのみ行います。通常の利用者にはこの操作をしません。
4. 既存の `teachers` と `decks` は残します。過去に利用を止めた人の記録は `status` が `revoked` または `denied` であることを確認します。停止中のドキュメントを削除すると新規利用者扱いになります。

## 2. ルールを公開

1. [Firestore のルール](https://console.firebase.google.com/project/sagami-vocab-maker/firestore/databases/-default-/rules)で現在のルールを控えます。
2. [firestore.rules の全文](https://raw.githubusercontent.com/sagamienglish/vocab-maker/main/firestore.rules)をコピーします。対象は admins、teachers、decks です。このプロジェクトが単語帳専用ならルール全体を置き換え、「公開」を押します。ほかの用途と兼用なら、そのコレクションの制限も維持してください。全パスを許可する古いルールを重ねないでください。
3. [単語帳メーカー](https://sagamienglish.github.io/vocab-maker/)を再読み込みし、いったんログアウトして学校の Google アカウントで入り直します。管理者に「利用者一覧・権限管理」が表示されれば登録成功です。表示されなければ UID と email とプロジェクトを再確認します。

## 3. 動作を確認

- 数字のみの学校アドレスは「利用を申請する」から申請します。管理者の「承認」後に作成できます。メール通知はありません。
- 同じ学校ドメインで数字以外を含む確認済み Google アドレスは、初回ログイン時に自動登録されます。既存の承認待ちも次のログイン時に承認されます。この条件に当てはまる生徒や共有アカウントも対象になるので、学校の命名規則を確認してください。
- 却下・利用停止は管理者が再承認するまで維持されます。既存の公開教材は引き続き閲覧可能です。配布を止める場合は管理者が教材を非公開にします。
- 学校外・未確認のアカウントには作成権限がありません。ログイン不要の体験版と公開教材の閲覧は従来どおりです。
- 一般利用者は自分の教材のみ管理できます。管理者は全教材を管理できます。公開教材の単独取得はリンクを知る全員に許可されます。教材には個人情報を含めないでください。
- 動作に問題があれば、控えたルールに戻して公開し、管理者の登録を確認してください。
