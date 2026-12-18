# 学内限定コミュニティ Webサイト（hennyu-community）開発仕様書

## プロジェクト概要
高専・大学生向けの大学編入支援アプリ（hennyu-v2）から独立させた、**学内限定コミュニティ専用Webアプリケーション**。
既存の Supabase プロジェクト（認証・DB・PDF Storage）をそのまま共有する。

## 技術スタック
- React + TypeScript + Vite + Tailwind CSS v4 (@tailwindcss/vite)
- Icons: lucide-react
- Backend: Supabase REST API / Auth API / Storage API（.env.local の VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY を使用）

## 既存 Supabase データベース・認証仕様（実装済みのもの）
1. **認証（学内メール OTP 認証）**
   - 対象ドメイン：.ac.jp および .ed.jp（高専・大学ドメイン）
   - メールアドレスのドメイン部分から学校名を自動判定（ロジックは docs/legacy_supabaseSchoolClient.ts を参照）
   - 6〜8桁のワンタイムコード（OTP）でログインし、ccess_token と efresh_token を localStorage に永続保存。
   - 起動時および40分ごとに /auth/v1/token?grant_type=refresh_token で自動リフレッシュし、明示的なログアウトまでログイン状態を永続維持する。

2. **データベーステーブル：public.school_posts**
   - id (uuid / text)
   - school_domain (text): 学校ドメイン（例: maizuru-ct.ac.jp）— RLS により同じドメインのユーザーのみ閲覧・投稿可
   - user_id (uuid): 投稿者の uth.uid()
   - category (text): 'past_exam' | 'recommendation' | 'english' | 'target_univ' | 'general'
   - uthor_nickname (text): 表示名
   - uthor_badge (text): 学科・学年・志望校バッジ
   - 	itle (text): 投稿タイトル
   - ody (text): 投稿本文
   - ttachment_url (text, nullable): 参考URL
   - ttachment_pdf_url (text, nullable): 添付PDFの公開URL
   - ttachment_pdf_name (text, nullable): 添付PDFの元のファイル名
   - likes (int): いいね数
   - eplies (jsonb): 返信配列（{ id, userId, authorNickname, authorBadge, body, createdAt }[]）
   - created_at (timestamptz)

3. **Storage バケット：school-attachments**
   - 15MB以下の PDF ファイルをアップロードし公開 URL を取得する。

4. **RPC 関数：get_school_member_count(target_domain text)**
   - 同じ学校の登録メンバー数を返す。

## UI / UX 方針
- PC（2〜3カラム：左にカテゴリ・学校情報・参加人数、中央にタイムライン＆投稿フォーム）とスマホ（レスポンシブ）の両方で快適に表示されるモダンな掲示板・コミュニティUI。
- 既存の移植元コードは docs/legacy_supabaseSchoolClient.ts と docs/legacy_SchoolCommunitySection.tsx に格納済み。
