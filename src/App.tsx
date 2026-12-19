import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  ArrowDown,
  BookOpen,
  Bot,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Clock3,
  ExternalLink,
  FileText,
  Flame,
  GraduationCap,
  Languages,
  Layers,
  Link2,
  LoaderCircle,
  LogOut,
  MessageCircle,
  Mic,
  Newspaper,
  Paperclip,
  PenTool,
  RefreshCw,
  School,
  Search,
  Send,
  ShieldCheck,
  Smartphone,
  Sparkles,
  ThumbsUp,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  COMMUNITY_CATEGORIES,
  PDF_MAX_BYTES,
  SESSION_REFRESH_MS,
  createSchoolPost,
  deleteSchoolPost,
  fetchSchoolMemberCount,
  fetchSchoolPosts,
  formatRelativeTime,
  getSavedSchoolSession,
  isSupabaseConfigured,
  refreshSchoolSession,
  refreshStoredSession,
  saveSchoolSession,
  sendSchoolOtpCode,
  toggleLikedFlag,
  updateSchoolPostsLocalOrRemote,
  uploadSchoolAttachmentPdf,
  validateAcademicEmail,
  verifySchoolOtpCode,
  type CommunityCategory,
  type CommunityPost,
  type PdfAttachment,
  type SchoolSession,
} from './lib/schoolClient';

// ログイン画面の背景写真。ローカル画像に差し替える場合は "/login-bg.jpg" に変更してください。
const LOGIN_BG_IMAGE =
  'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=2400&q=80';

const HERO_BG_SLIDES = [
  {
    url: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=2400&q=80',
    label: '最先端の大学キャンパス・研究環境へ',
  },
  {
    url: 'https://unsplash.com/photos/xpcCJbCzuBI/download?force=true&w=2400',
    label: '国公立・難関大学のアカデミックなキャンパス風景',
  },
  {
    url: 'https://unsplash.com/photos/U2ufMeGsltQ/download?force=true&w=2400',
    label: '機械・電気・情報など工学分野の研究室・ものづくり現場',
  },
  {
    url: 'https://unsplash.com/photos/TVqIFqGFA2I/download?force=true&w=2400',
    label: '電子制御・情報工学・テクノロジーの先進性',
  },
  {
    url: 'https://unsplash.com/photos/k25HyiNv51Q/download?force=true&w=2400',
    label: '編入試験に向けた集中学習・過去問演習',
  },
] as const;

// 日本語が最も読みやすく見えるフォントスタック
const FONT_FAMILY =
  '"Noto Sans JP", "Hiragino Sans", "Hiragino Kaku Gothic ProN", "Yu Gothic UI", "Yu Gothic", "Meiryo", system-ui, sans-serif';

const CATEGORY_ICONS = {
  past_exam: BookOpen,
  recommendation: GraduationCap,
  english: Languages,
  target_univ: School,
  general: MessageCircle,
} as const;

const CATEGORY_TONES = {
  past_exam: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
  recommendation: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  english: 'bg-cyan-50 text-cyan-700 ring-cyan-200',
  target_univ: 'bg-violet-50 text-violet-700 ring-violet-200',
  general: 'bg-slate-100 text-slate-600 ring-slate-200',
} as const;

type ConfirmState =
  | { kind: 'post'; postId: string; label: string }
  | { kind: 'reply'; postId: string; replyId: string; label: string }
  | null;

function isMyContent(ownerId: string | undefined, ownerName: string, session: SchoolSession, isSeed = false): boolean {
  if (isSeed) return false;
  if (ownerId && session.userId) return ownerId === session.userId;
  return ownerName === session.nickname;
}

function FontStyle() {
  return (
    <style>{`@import url('https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;500;700&display=swap');
html { -webkit-text-size-adjust: 100%; scroll-behavior: smooth; }
body { font-family: ${FONT_FAMILY}; font-feature-settings: "palt"; }`}</style>
  );
}

const baseTextClass = 'font-[inherit] antialiased tracking-[0.02em] text-slate-900';
const focusRing =
  'outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/15';

// スクロールで画面に入ったらふわっと表示するアニメーションコンポーネント
function Reveal({
  children,
  delay = 0,
  className = '',
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.14 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={`transition-all duration-700 ease-out ${
        visible ? 'translate-y-0 opacity-100' : 'translate-y-8 opacity-0'
      } ${className}`}
    >
      {children}
    </div>
  );
}

const SHOWCASE_FEATURES = [
  {
    id: 0,
    appTag: '本体アプリ機能 ① / ホーム・マイページ・体験記',
    badge: '志望校カウントダウン ＆ 合否判定・全毎日増える体験記',
    title: '第1〜第3志望の合否判定・日程管理と、毎日自動で増える合格体験記を収録',
    description:
      'TOEIC・席次・個人平均点・勉強時間から志望校別の合否判定（S/A/B判定・ポイント算出）を自動計算。試験日カウントダウン、出願・対策ToDo、募集要項PDF保存に加え、ZENPEN・note・オンライン編入学院など計毎日自動で増える合格体験記とGoogle検索連動AIの最新入試ニュースも閲覧できます。',
    points: [
      '第1〜第3志望の試験日カウントダウン＆出願締切・参考書期限カレンダー',
      'TOEIC・席次・平均点・勉強時間から志望校ごとの合否判定を自動算出',
      '全毎日自動で増える合格体験記データベース＆Google検索連動AIの最新募集要項ニュース',
    ],
  },
  {
    id: 1,
    appTag: '本体アプリ機能 ② / 試験対策（数学・TOEIC）',
    badge: '体験記データ×AIの必要TOEIC分析 ＆ 数学演習',
    title: '合格体験記のスコア分布とAI分析で、目標TOEICと残り勉強時間を可視化',
    description:
      '志望校の合格体験記データから平均点・ボリュームゾーン・スコア分布を集計し、Gemini AIが目標推奨スコアと学習戦略を提案。現在のベストスコアとの差や1日あたりの必要勉強時間も自動計算します。',
    points: [
      '志望校ごとの合格者平均TOEIC・目標目安レンジ・スコア分布グラフを表示',
      '現在スコアから安全圏までの不足点数と必要勉強時間（1日あたり目安）を算出',
      '数学・TOEIC・面接・小論文の4科目タブで日々の対策を完結',
    ],
  },
  {
    id: 2,
    appTag: '本体アプリ機能 ③ / 試験対策（音声模擬面接・AI小論文添削）',
    badge: '志望校教授AIとの音声模擬面接 ＆ タイマー付き小論文演習',
    title: '質問ノート連携の音声AI模擬面接と、字数・時間制限付きAI小論文添削',
    description:
      '志望校別に登録した「面接質問ノート」と連動し、担当教授役のAI面接官と音声で本番形式の模擬面接（標準面接・圧迫面接・口頭試問／3分・5分・10分）が可能。さらに工学系テーマの小論文演習（制限時間・目標字数カウント）とAI小論文添削も搭載しています。',
    points: [
      '標準面接・圧迫面接・口頭試問から選べる音声対話型のAI模擬面接',
      '志望校別の「面接質問ノート」と連携し、登録した質問を優先出題',
      '制限時間タイマー・目標字数進捗バー付きの演習エディタ＆AI小論文添削',
    ],
  },
  {
    id: 3,
    appTag: '学内限定コミュニティ / 舞鶴高専専用ルーム',
    badge: '学内メール認証のメンバーだけで過去問PDF・体験談を共有',
    title: '舞鶴高専の仲間と先輩だけで、過去問PDFやリアルな相談を安全に共有',
    description:
      '本体アプリのホーム画面からもワンタップで開ける学内限定コミュニティ。@g.maizuru-ct.ac.jp のワンタイムコード認証を通過したメンバーだけが閲覧・投稿でき、最大15MBの過去問PDFや参考URLをカテゴリ別に共有できます。',
    points: [
      '舞鶴高専の学内メール認証のみで入室できる完全クローズド空間',
      '過去問・推薦・英語・志望校・雑談の5カテゴリ＆キーワード検索',
      '最大15MBまでの過去問PDFや参考リンクを投稿に添付可能',
    ],
  },
] as const;

export default function App() {
  const [session, setSession] = useState<SchoolSession | null>(null);
  const [booting, setBooting] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const saved = getSavedSchoolSession();
      if (!saved) {
        if (!cancelled) setBooting(false);
        return;
      }
      const fresh = await refreshSchoolSession(saved, true);
      if (!cancelled) {
        setSession(fresh);
        setBooting(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const persistLogin = Boolean(session && !session.isDemo && session.refreshToken);
  useEffect(() => {
    if (!persistLogin) return;
    const id = window.setInterval(() => {
      void refreshStoredSession(true).then((next) => {
        if (next) setSession(next);
      });
    }, SESSION_REFRESH_MS);
    return () => window.clearInterval(id);
  }, [persistLogin]);

  if (booting) {
    return (
      <>
        <FontStyle />
        <div
          style={{ fontFamily: FONT_FAMILY }}
          className="grid min-h-screen place-items-center bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 text-white antialiased"
        >
          <div className="flex items-center gap-3 rounded-full bg-white/10 px-5 py-3 shadow-lg ring-1 ring-white/15 backdrop-blur-md">
            <LoaderCircle className="animate-spin text-cyan-300" size={18} />
            <span className="text-sm font-medium tracking-wide">ログイン状態を確認しています</span>
          </div>
        </div>
      </>
    );
  }

  if (!session) {
    return (
      <>
        <FontStyle />
        <AuthGate onAuthenticated={setSession} />
      </>
    );
  }

  return (
    <>
      <FontStyle />
      <CommunityBoard
        session={session}
        onSessionChange={setSession}
        onLogout={() => {
          saveSchoolSession(null);
          setSession(null);
        }}
      />
    </>
  );
}

function AuthGate({ onAuthenticated }: { onAuthenticated: (session: SchoolSession) => void }) {
  const [emailInput, setEmailInput] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpInput, setOtpInput] = useState('');
  const [nicknameInput, setNicknameInput] = useState('');
  const [deptInput, setDeptInput] = useState('4年・本科');
  const [targetInput, setTargetInput] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authMessage, setAuthMessage] = useState('');
  const [authError, setAuthError] = useState('');

  // ヒーロー背景スライドショー用インデックス（5秒ごとに自動切り替え）
  const [heroSlide, setHeroSlide] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setHeroSlide((prev) => (prev + 1) % HERO_BG_SLIDES.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, []);

  // スクロール連動ショーケース用のアクティブインデックス
  const [activeFeature, setActiveFeature] = useState(0);
  const stepRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const observers: IntersectionObserver[] = [];
    stepRefs.current.forEach((el, idx) => {
      if (!el) return;
      const obs = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            setActiveFeature(idx);
          }
        },
        { rootMargin: '-32% 0px -32% 0px', threshold: 0.1 }
      );
      obs.observe(el);
      observers.push(obs);
    });
    return () => observers.forEach((o) => o.disconnect());
  }, []);

  const preview = useMemo(() => validateAcademicEmail(emailInput), [emailInput]);
  const configured = isSupabaseConfigured();

  const handleSendOtp = async () => {
    setAuthLoading(true);
    setAuthError('');
    setAuthMessage('');
    const res = await sendSchoolOtpCode(emailInput);
    setAuthLoading(false);
    if (!res.ok) {
      setAuthError(res.message);
      return;
    }
    setAuthMessage(res.message);
    setOtpSent(true);
    if (res.isDemoMode) setOtpInput('123456');
  };

  const handleVerify = async () => {
    setAuthLoading(true);
    setAuthError('');
    const res = await verifySchoolOtpCode({
      email: emailInput,
      token: otpInput,
      nickname: nicknameInput || '匿名学生',
      department: deptInput || '4年・本科',
      targetUniversity: targetInput || '国公立大学志望',
    });
    setAuthLoading(false);
    if (!res.ok || !res.session) {
      setAuthError(res.message);
      return;
    }
    onAuthenticated(res.session);
  };

  const startDemo = () => {
    setEmailInput('s23001@g.maizuru-ct.ac.jp');
    setOtpSent(true);
    setOtpInput('123456');
    setNicknameInput('デモ学生');
    setAuthError('');
    setAuthMessage('プレビューモードです。確認コード 123456 でデモルームに入れます。');
  };

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  const inputClass = `mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-base text-slate-900 placeholder:text-slate-400 sm:text-sm ${focusRing}`;

  return (
    <div style={{ fontFamily: FONT_FAMILY }} className={`min-h-screen bg-slate-950 ${baseTextClass}`}>
      {/* ヘッダーナビゲーション */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-slate-950/85 text-white backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <div className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 text-white shadow-md shadow-emerald-500/25">
              <GraduationCap size={19} />
            </div>
            <div>
              <p className="text-sm font-bold tracking-wide">高専編入サポート ＆ 学内限定コミュニティ</p>
              <p className="text-[11px] text-slate-400">Personal Prep App × Maizuru Kosen Hub</p>
            </div>
          </div>
          <nav className="flex items-center gap-2 sm:gap-5">
            <button
              type="button"
              onClick={() => scrollToSection('features')}
              className="hidden text-xs font-medium text-slate-300 transition hover:text-white md:inline-block"
            >
              アプリ機能紹介
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('app-install')}
              className="hidden text-xs font-medium text-slate-300 transition hover:text-white sm:inline-block"
            >
              アプリ導入・使い方
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('login-section')}
              className="hidden text-xs font-medium text-slate-300 transition hover:text-white sm:inline-block"
            >
              学内コミュニティ
            </button>
            <a
              href="https://hennyu-v2-rbvs-peach.vercel.app"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 px-4 py-2 text-xs font-bold text-slate-950 shadow-md shadow-emerald-500/25 transition hover:from-emerald-400 hover:to-teal-400"
            >
              対策アプリを開く
              <ExternalLink size={13} />
            </a>
          </nav>
        </div>
      </header>

      {/* 1. ファーストビュー（ヒーローセクション：5秒ごとの背景スライドショー） */}
      <section className="relative overflow-hidden py-20 sm:py-28 lg:py-32">
        {HERO_BG_SLIDES.map((slide, idx) => {
          const isCurrent = heroSlide === idx;
          return (
            <div
              key={slide.url}
              aria-hidden="true"
              className={`absolute inset-0 bg-cover bg-center transition-all duration-[1800ms] ease-out ${
                isCurrent ? 'scale-105 opacity-100' : 'scale-100 opacity-0'
              }`}
              style={{ backgroundImage: `url("${slide.url}")` }}
            />
          );
        })}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-br from-slate-950/90 via-slate-900/75 to-indigo-950/85"
        />
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-slate-950 to-transparent"
        />

        <div className="relative mx-auto max-w-5xl px-4 text-center text-white sm:px-6 lg:px-8">
          <Reveal>
            <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 text-xs font-medium text-emerald-200 ring-1 ring-white/20 backdrop-blur-md">
              <Sparkles size={14} className="text-emerald-300" />
              編入対策オールインワンアプリ × 舞鶴高専 学内限定コミュニティ
            </p>
          </Reveal>

          <Reveal delay={100}>
            <h1 className="mx-auto mt-7 max-w-3xl text-3xl font-bold leading-[1.4] tracking-wide sm:text-5xl sm:leading-[1.35]">
              個人のAI対策と毎日増える体験記、
              <br />
              <span className="bg-gradient-to-r from-emerald-300 via-cyan-200 to-white bg-clip-text text-transparent">
                さらに同じ学校の仲間との情報共有をひとつに。
              </span>
            </h1>
          </Reveal>

          <Reveal delay={200}>
            <p className="mx-auto mt-6 max-w-2xl text-sm leading-8 text-slate-300 sm:text-base sm:leading-8">
              志望校別の合否判定・受験カレンダー・音声AI模擬面接・AI小論文添削・TOEIC分析を備えた「個人対策アプリ」と、
              学内メール（@g.maizuru-ct.ac.jp）認証のメンバーだけで過去問PDFや体験談を共有する「学内コミュニティ」で大学編入を完全サポートします。
            </p>
          </Reveal>

          <Reveal delay={300}>
            <div className="mt-10 flex flex-col items-center justify-center gap-3.5 sm:flex-row sm:flex-wrap">
              <a
                href="https://hennyu-v2-rbvs-peach.vercel.app"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-emerald-400 to-teal-400 px-8 py-4 text-sm font-bold tracking-wide text-slate-950 shadow-xl shadow-emerald-500/25 transition hover:from-emerald-300 hover:to-teal-300 sm:w-auto"
              >
                編入対策アプリを開く（舞鶴高専限定）
                <ExternalLink size={16} />
              </a>
              <button
                type="button"
                onClick={() => scrollToSection('features')}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-white/10 px-7 py-4 text-sm font-semibold text-white ring-1 ring-white/20 backdrop-blur-md transition hover:bg-white/20 sm:w-auto"
              >
                実際のアプリ画面・機能を見る
                <ArrowDown size={15} className="text-emerald-300" />
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('login-section')}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-indigo-600/85 px-6 py-4 text-sm font-semibold text-white ring-1 ring-indigo-400/40 backdrop-blur-md transition hover:bg-indigo-500 sm:w-auto"
              >
                学内コミュニティへ入室
                <ChevronRight size={15} />
              </button>
            </div>
            <p className="mt-4 text-xs text-slate-400">
              ※ 対策アプリ・学内コミュニティともに舞鶴高専の学内メール（@g.maizuru-ct.ac.jp）認証が必要です
            </p>
            <div className="mt-7 flex items-center justify-center gap-2" aria-label="背景スライド切り替え">
              {HERO_BG_SLIDES.map((slide, idx) => (
                <button
                  key={slide.url}
                  type="button"
                  aria-label={slide.label}
                  onClick={() => setHeroSlide(idx)}
                  className={`h-1.5 rounded-full transition-all duration-500 ${
                    heroSlide === idx ? 'w-7 bg-emerald-400' : 'w-2 bg-white/30 hover:bg-white/60'
                  }`}
                />
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      {/* 2. スクロール連動・機能紹介（画面固定 × 実機UI再現プレビュー切り替え） */}
      <section id="features" className="relative bg-slate-950 py-20 text-white sm:py-28">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <Reveal className="max-w-2xl">
            <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-emerald-400">
              <Layers size={14} />
              Real App Walkthrough
            </p>
            <h2 className="mt-3 text-2xl font-bold leading-snug sm:text-4xl">
              編入対策アプリの実際の機能と、
              <br />
              学内限定ルームの仕組み。
            </h2>
            <p className="mt-3 text-sm leading-7 text-slate-400">
              下にスクロールすると、右側のアプリ画面プレビューが自動で切り替わります。
            </p>
          </Reveal>

          <div className="mt-14 grid gap-12 lg:grid-cols-[0.95fr_1.1fr] lg:items-start lg:gap-14">
            {/* 左カラム：スクロールする4つの機能ステップ */}
            <div className="space-y-24 lg:py-8 lg:space-y-44">
              {SHOWCASE_FEATURES.map((item, index) => {
                const isActive = activeFeature === index;
                return (
                  <div
                    key={item.id}
                    ref={(el) => {
                      stepRefs.current[index] = el;
                    }}
                    onClick={() => setActiveFeature(index)}
                    className={`cursor-pointer rounded-3xl border p-6 transition-all duration-500 sm:p-8 ${
                      isActive
                        ? 'border-emerald-400/50 bg-white/[0.06] shadow-2xl shadow-emerald-950/30'
                        : 'border-white/10 bg-white/[0.02] opacity-55 hover:opacity-85'
                    }`}
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                          index < 3
                            ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/30'
                            : 'bg-indigo-500/25 text-indigo-200 ring-1 ring-indigo-400/40'
                        }`}
                      >
                        {item.appTag}
                      </span>
                    </div>

                    <p className="mt-3 text-xs font-semibold text-slate-400">{item.badge}</p>
                    <h3 className="mt-2 text-xl font-bold leading-relaxed text-white sm:text-2xl">
                      {item.title}
                    </h3>
                    <p className="mt-3 text-sm leading-7 text-slate-300 sm:text-[15px]">
                      {item.description}
                    </p>
                    <ul className="mt-5 space-y-2.5">
                      {item.points.map((pt) => (
                        <li key={pt} className="flex items-start gap-2.5 text-xs leading-6 text-slate-200 sm:text-sm">
                          <CheckCircle2 size={16} className="mt-1 shrink-0 text-emerald-400" />
                          <span>{pt}</span>
                        </li>
                      ))}
                    </ul>

                    {/* モバイル表示時のみカード内にプレビューを表示 */}
                    <div className="mt-6 lg:hidden">
                      <FeatureScreenMock step={index} />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* 右カラム（PC）：スクロール中ずっと画面に固定され中身が切り替わる実機風UI */}
            <div className="hidden lg:sticky lg:top-24 lg:block">
              <div className="relative rounded-[2rem] border border-white/15 bg-[#080d18] p-4 shadow-2xl shadow-black/70">
                {/* ウィンドウトップバー */}
                <div className="mb-3 flex items-center justify-between border-b border-white/10 px-2 pb-3">
                  <div className="flex items-center gap-1.5">
                    <span className="size-2.5 rounded-full bg-rose-400/80" />
                    <span className="size-2.5 rounded-full bg-amber-400/80" />
                    <span className="size-2.5 rounded-full bg-emerald-400/80" />
                  </div>
                  <span className="rounded-full bg-white/5 px-3 py-1 text-[11px] font-medium text-slate-300">
                    {activeFeature === 0 && 'ホーム / 受験カレンダー / マイページ'}
                    {activeFeature === 1 && '試験対策 ＞ TOEIC・体験記AI分析'}
                    {activeFeature === 2 && '試験対策 ＞ 音声模擬面接・小論文添削'}
                    {activeFeature === 3 && '舞鶴工業高等専門学校 学内限定コミュニティ'}
                  </span>
                  <div className="flex gap-1.5">
                    {[0, 1, 2, 3].map((dot) => (
                      <button
                        key={dot}
                        type="button"
                        aria-label={`プレビュー ${dot + 1}`}
                        onClick={() => setActiveFeature(dot)}
                        className={`h-1.5 rounded-full transition-all ${
                          activeFeature === dot ? 'w-5 bg-emerald-400' : 'w-1.5 bg-white/25'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                {/* 切り替わる画面コンテンツ */}
                <div className="relative min-h-[450px] overflow-hidden rounded-2xl">
                  <FeatureScreenMock step={activeFeature} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. はじめ方：対策アプリの起動＆ホーム画面追加（PWAガイド） */}
      <section
        id="app-install"
        className="border-t border-white/10 bg-gradient-to-b from-slate-950 via-[#0b1526] to-slate-950 py-20 text-white sm:py-28"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <Reveal className="text-center">
            <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-emerald-400">
              <Smartphone size={14} />
              Get Started in 2 Steps
            </p>
            <h2 className="mt-3 text-2xl font-bold sm:text-4xl">まずは対策アプリを開いて、ホーム画面に追加しよう</h2>
            <p className="mx-auto mt-3 max-w-2xl text-sm leading-7 text-slate-300">
              App Store や Google Play からのダウンロードは不要です。ブラウザで開いてホーム画面に追加するだけで、
              通知・フルスクリーン表示の専用アプリとしてすぐ使い始められます。
            </p>
          </Reveal>

          <div className="mt-12 grid gap-6 lg:grid-cols-2">
            {/* Step 1: 対策アプリを開く ＆ PWA追加 */}
            <Reveal>
              <div className="flex h-full flex-col justify-between rounded-3xl border border-emerald-400/35 bg-gradient-to-br from-emerald-950/40 via-slate-900/90 to-slate-900 p-7 shadow-2xl sm:p-9">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="rounded-full bg-emerald-500/20 px-3.5 py-1 text-xs font-bold text-emerald-300 ring-1 ring-emerald-400/30">
                      STEP 1 / 個人対策アプリを使う
                    </span>
                    <span className="text-xs text-slate-400">iPhone / Android / PC 対応</span>
                  </div>
                  <h3 className="mt-4 text-xl font-bold text-white sm:text-2xl">
                    編入対策アプリを開き、ホーム画面に追加
                  </h3>
                  <p className="mt-2.5 text-sm leading-7 text-slate-300">
                    下のボタンからアプリを開き、舞鶴高専のメールアドレス（<code className="rounded bg-white/10 px-1.5 py-0.5 text-xs text-emerald-200">@g.maizuru-ct.ac.jp</code>）に届く確認コードを入力するだけで利用開始できます。
                  </p>

                  <div className="mt-5 space-y-2.5 rounded-2xl border border-white/10 bg-slate-950/60 p-4 text-xs leading-6 text-slate-300">
                    <p className="font-bold text-emerald-300">📱 スマホのホーム画面への追加方法（10秒）</p>
                    <p>
                      <strong className="text-white">iPhone (Safari):</strong> 画面下の共有アイコン（□↑）→「ホーム画面に追加」をタップ
                    </p>
                    <p>
                      <strong className="text-white">Android (Chrome):</strong> 右上の「︙」メニュー →「ホーム画面に追加（アプリをインストール）」をタップ
                    </p>
                  </div>
                </div>

                <div className="mt-7">
                  <a
                    href="https://hennyu-v2-rbvs-peach.vercel.app"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-400 to-teal-400 px-6 py-4 text-sm font-bold text-slate-950 shadow-lg shadow-emerald-500/25 transition hover:from-emerald-300 hover:to-teal-300"
                  >
                    編入対策アプリを今すぐ開く
                    <ExternalLink size={16} />
                  </a>
                </div>
              </div>
            </Reveal>

            {/* Step 2: 学内限定コミュニティに入る */}
            <Reveal delay={120}>
              <div className="flex h-full flex-col justify-between rounded-3xl border border-indigo-400/35 bg-gradient-to-br from-indigo-950/40 via-slate-900/90 to-slate-900 p-7 shadow-2xl sm:p-9">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="rounded-full bg-indigo-500/20 px-3.5 py-1 text-xs font-bold text-indigo-300 ring-1 ring-indigo-400/30">
                      STEP 2 / 学内限定コミュニティに入る
                    </span>
                    <span className="text-xs text-slate-400">舞鶴高専生限定ルーム</span>
                  </div>
                  <h3 className="mt-4 text-xl font-bold text-white sm:text-2xl">
                    同じ学校の仲間・先輩と過去問や体験談を共有
                  </h3>
                  <p className="mt-2.5 text-sm leading-7 text-slate-300">
                    対策アプリのホーム画面にある「🏫 学内限定コミュニティを開く」ボタン、または下のログインフォームから入室できます。同じ学内ドメイン認証のメンバーだけのクローズドな掲示板です。
                  </p>

                  <ul className="mt-5 space-y-2.5 rounded-2xl border border-white/10 bg-slate-950/60 p-4 text-xs leading-6 text-slate-300">
                    <li className="flex items-center gap-2">
                      <CheckCircle2 size={15} className="shrink-0 text-indigo-400" />
                      <span>過去問PDF（最大15MB）・口頭試問レポート・参考リンクを共有</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 size={15} className="shrink-0 text-indigo-400" />
                      <span>推薦・学力・TOEIC・志望校別のカテゴリ検索で欲しい情報に即アクセス</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 size={15} className="shrink-0 text-indigo-400" />
                      <span>一度ログインすれば次回以降もワンタップで入室可能</span>
                    </li>
                  </ul>
                </div>

                <div className="mt-7">
                  <button
                    type="button"
                    onClick={() => scrollToSection('login-section')}
                    className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-500 to-indigo-600 px-6 py-4 text-sm font-bold text-white shadow-lg shadow-indigo-600/25 transition hover:from-indigo-400 hover:to-indigo-500"
                  >
                    下のフォームから学内コミュニティへ入室
                    <ArrowDown size={16} />
                  </button>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* 4. 2つのアプリの使い分け ＆ 4ステップ活用フロー */}
      <section
        id="ecosystem"
        className="border-t border-white/10 bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 py-20 text-white sm:py-28"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <Reveal className="text-center">
            <p className="text-xs font-bold uppercase tracking-widest text-emerald-400">Workflow & Usage</p>
            <h2 className="mt-3 text-2xl font-bold sm:text-4xl">「個人対策アプリ」×「学内コミュニティ」の使い方</h2>
            <p className="mx-auto mt-3 max-w-2xl text-sm leading-7 text-slate-300">
              毎日の学習計画・TOEIC分析・AI面接・小論文添削は「個人対策アプリ」で進め、
              舞鶴高専の先輩・同期にしか聞けない過去問PDFや授業・推薦の相談は「学内コミュニティ」で共有します。
            </p>
          </Reveal>

          <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                step: 'STEP 01',
                tag: '本体アプリ',
                title: '志望校登録 ＆ 合否判定・日程管理',
                desc: '第1〜第3志望校と現在のTOEIC・席次・平均点を登録。試験日カウントダウンと受験カレンダーで出願締切を管理します。',
                icon: Calendar,
              },
              {
                step: 'STEP 02',
                tag: '本体アプリ',
                title: '体験記分析 ＆ 4科目AI対策',
                desc: '毎日自動で増える合格体験記データから目標TOEICを分析し、数学・TOEIC・音声模擬面接・AI小論文添削で実力を高めます。',
                icon: Bot,
              },
              {
                step: 'STEP 03',
                tag: '学内コミュニティ',
                title: '学内メールで舞鶴高専ルームへ',
                desc: '本体アプリのボタンまたは下のフォームから @g.maizuru-ct.ac.jp を入力し、確認コードで学内専用ルームへ入室します。',
                icon: ShieldCheck,
              },
              {
                step: 'STEP 04',
                tag: '学内コミュニティ',
                title: '過去問PDF・面接レポートを共有',
                desc: '先輩が残した過去問PDF（15MBまで）や口頭試問レポートを検索し、自分の質問や知見も投稿して後輩へ繋ぎます。',
                icon: Users,
              },
            ].map((card, i) => {
              const Icon = card.icon;
              return (
                <Reveal key={card.step} delay={i * 100}>
                  <div className="flex h-full flex-col justify-between rounded-3xl border border-white/10 bg-white/[0.04] p-6 backdrop-blur-md transition hover:border-emerald-400/40 hover:bg-white/[0.07]">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold tracking-wider text-emerald-300">{card.step}</span>
                        <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-slate-200">
                          {card.tag}
                        </span>
                      </div>
                      <div className="mt-4 grid size-10 place-items-center rounded-xl bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-400/30">
                        <Icon size={18} />
                      </div>
                      <h3 className="mt-4 text-base font-bold text-white">{card.title}</h3>
                      <p className="mt-2 text-xs leading-6 text-slate-300 sm:text-sm">{card.desc}</p>
                    </div>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. ログインセクション（ガラス建築＆入室カード） */}
      <section id="login-section" className="relative overflow-hidden border-t border-white/10 py-20 sm:py-28">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: `url("${LOGIN_BG_IMAGE}")` }}
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-br from-slate-950/90 via-slate-900/80 to-indigo-950/85"
        />

        <main className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-[1.15fr_0.85fr] lg:gap-14 lg:px-8">
          <Reveal className="text-white">
            <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-medium text-cyan-100 ring-1 ring-white/20 backdrop-blur-md">
              <ShieldCheck size={14} className="text-cyan-300" />
              学内ドメイン自動認証
            </p>
            <h2 className="mt-6 max-w-2xl text-[1.75rem] font-bold leading-[1.45] tracking-[0.03em] sm:text-4xl sm:leading-[1.4]">
              さあ、舞鶴高専の
              <br className="hidden sm:block" />
              学内ルームへ入室しましょう。
            </h2>
            <p className="mt-5 max-w-xl text-sm leading-8 text-slate-200 sm:text-base sm:leading-8">
              6〜8桁のワンタイムコードでログインでき、ログアウトするまでログイン状態は維持されます。
            </p>
            <ul className="mt-8 flex flex-wrap gap-2.5 text-sm">
              {[
                { icon: ShieldCheck, text: '学内メールで本人確認' },
                { icon: FileText, text: '過去問PDF・URLを添付' },
                { icon: Users, text: '同じ学校だけのルーム' },
              ].map(({ icon: BadgeIcon, text }) => (
                <li
                  key={text}
                  className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 font-medium text-white ring-1 ring-white/20 backdrop-blur-md"
                >
                  <BadgeIcon size={15} className="text-cyan-300" />
                  {text}
                </li>
              ))}
            </ul>
          </Reveal>

          <Reveal delay={120}>
            <section className="rounded-3xl bg-white/95 p-6 shadow-2xl shadow-slate-950/40 ring-1 ring-white/40 backdrop-blur-xl sm:p-8">
              <div className="flex items-center gap-3">
                <div className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-indigo-600 to-cyan-500 text-white shadow-md shadow-indigo-500/30">
                  <School size={19} />
                </div>
                <div>
                  <h3 className="text-lg font-bold tracking-wide text-slate-900">学内ルームに入る</h3>
                  <p className="text-xs leading-5 text-slate-500">メールアドレスから学校名を自動判定します。</p>
                </div>
              </div>

              <form
                className="mt-6 space-y-4"
                onSubmit={(event) => {
                  event.preventDefault();
                  if (!otpSent) void handleSendOtp();
                  else void handleVerify();
                }}
              >
                <label className="block text-sm font-semibold text-slate-800">
                  学内メールアドレス
                  <input
                    type="email"
                    autoComplete="email"
                    required
                    value={emailInput}
                    onChange={(event) => {
                      setEmailInput(event.target.value);
                      setOtpSent(false);
                      setAuthMessage('');
                      setAuthError('');
                    }}
                    placeholder="s23001@g.maizuru-ct.ac.jp"
                    className={inputClass}
                  />
                </label>

                {emailInput.trim() && preview.valid && (
                  <p className="flex items-start gap-2.5 rounded-xl bg-indigo-50 px-4 py-3 text-sm text-indigo-950 ring-1 ring-indigo-100">
                    <School size={16} className="mt-0.5 shrink-0 text-indigo-600" />
                    <span className="leading-6">
                      自動判定: <strong className="font-bold">{preview.schoolName}</strong>
                      <span className="block text-xs text-indigo-700/80">@{preview.schoolDomain}</span>
                    </span>
                  </p>
                )}
                {emailInput.trim() && !preview.valid && preview.error && (
                  <p className="rounded-xl bg-rose-50 px-4 py-3 text-sm leading-6 text-rose-700 ring-1 ring-rose-100">
                    {preview.error}
                  </p>
                )}

                {otpSent && (
                  <div className="space-y-4 rounded-2xl bg-slate-50 p-4 ring-1 ring-slate-200/80">
                    <label className="block text-sm font-semibold text-slate-800">
                      確認コード（6〜8桁）
                      <input
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        maxLength={8}
                        value={otpInput}
                        onChange={(event) => setOtpInput(event.target.value)}
                        placeholder="123456"
                        className={`mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-center text-xl font-bold tracking-[0.35em] text-slate-900 placeholder:text-slate-300 ${focusRing}`}
                      />
                    </label>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="block text-sm font-semibold text-slate-800">
                        表示名
                        <input
                          value={nicknameInput}
                          onChange={(event) => setNicknameInput(event.target.value)}
                          placeholder="機械4年A"
                          className={inputClass}
                        />
                      </label>
                      <label className="block text-sm font-semibold text-slate-800">
                        学科・学年
                        <input
                          value={deptInput}
                          onChange={(event) => setDeptInput(event.target.value)}
                          placeholder="電子制御 4年"
                          className={inputClass}
                        />
                      </label>
                    </div>
                    <label className="block text-sm font-semibold text-slate-800">
                      志望校（任意）
                      <input
                        value={targetInput}
                        onChange={(event) => setTargetInput(event.target.value)}
                        placeholder="国公立大学志望"
                        className={inputClass}
                      />
                    </label>
                  </div>
                )}

                {authMessage && (
                  <p className="rounded-xl bg-cyan-50 px-4 py-3 text-sm leading-6 text-cyan-950 ring-1 ring-cyan-100">
                    {authMessage}
                  </p>
                )}
                {authError && (
                  <p className="rounded-xl bg-rose-50 px-4 py-3 text-sm leading-6 text-rose-700 ring-1 ring-rose-100">
                    {authError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={authLoading}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 px-4 py-3.5 text-sm font-bold tracking-wide text-white shadow-lg shadow-indigo-600/25 transition hover:from-indigo-500 hover:to-indigo-600 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-500/30 disabled:opacity-60"
                >
                  {authLoading ? (
                    <LoaderCircle className="animate-spin" size={16} />
                  ) : otpSent ? (
                    <ShieldCheck size={16} />
                  ) : (
                    <Send size={16} />
                  )}
                  {authLoading ? '処理中...' : otpSent ? '認証して学内ルームへ入る' : '学内メールに確認コードを送る'}
                </button>
              </form>

              {!configured && (
                <button
                  type="button"
                  onClick={startDemo}
                  className="mt-3 w-full rounded-xl border border-dashed border-slate-300 px-4 py-3 text-sm font-medium text-slate-600 transition hover:border-indigo-300 hover:bg-indigo-50/60 hover:text-indigo-700"
                >
                  Supabase未接続のため、デモ学内メールで試す
                </button>
              )}
            </section>
          </Reveal>
        </main>
      </section>

      <footer className="border-t border-white/10 bg-slate-950 py-8 text-center text-xs text-slate-500">
        <p>高専編入サポート ＆ 舞鶴工業高等専門学校 学内限定コミュニティ — 非公開</p>
      </footer>
    </div>
  );
}

// スクロール位置に応じて切り替わる4種類の実機再現UIプレビューカード
function FeatureScreenMock({ step }: { step: number }) {
  // 0: ホーム / 合否判定 / カレンダー / 体験記毎日自動収集（実機のダーク×エメラルドUI再現）
  if (step === 0) {
    return (
      <div className="space-y-3 rounded-2xl bg-[#0B1220] p-4 text-white ring-1 ring-white/10 transition-all duration-500">
        {/* 志望校カウントダウンカード */}
        <div className="rounded-xl border border-emerald-500/40 bg-[#0F1E24] p-3.5">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <span className="rounded bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white">第1希望</span>
                <span className="text-sm font-bold text-white">東北大学</span>
              </div>
              <p className="mt-1 text-[11px] text-slate-300">工学部 機械知能・航空工学科 ・ 8/20(金)</p>
            </div>
            <div className="text-right">
              <p className="text-[10px] text-emerald-300">試験まで</p>
              <p className="text-lg font-bold text-emerald-400">
                あと <span className="text-2xl">245</span> 日
              </p>
            </div>
          </div>
          <div className="mt-2.5 flex items-center justify-between border-t border-white/10 pt-2 text-[11px] text-slate-300">
            <span>出願・対策 ToDo (0/5)</span>
            <span className="text-emerald-300">受験カレンダー連携中</span>
          </div>
        </div>

        {/* マイページ合否判定カード */}
        <div className="rounded-xl border border-white/10 bg-[#111927] p-3.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-white">合否判定（マイページ）</span>
            <span className="text-[11px] text-slate-400">TOEIC 860 / 席次 1/40位 / 平均 95点</span>
          </div>
          <div className="mt-2.5 grid grid-cols-2 gap-2">
            <div className="flex items-center gap-2.5 rounded-lg border border-emerald-500/35 bg-emerald-950/30 p-2.5">
              <span className="grid size-8 shrink-0 place-items-center rounded-md bg-emerald-600 text-xs font-bold text-white">
                A判定
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-white">東北大学</p>
                <p className="text-[10px] text-emerald-300">合格有力 (84pt)</p>
              </div>
            </div>
            <div className="flex items-center gap-2.5 rounded-lg border border-blue-500/35 bg-blue-950/30 p-2.5">
              <span className="grid size-8 shrink-0 place-items-center rounded-md bg-blue-600 text-xs font-bold text-white">
                S判定
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-white">岡山大学</p>
                <p className="text-[10px] text-blue-300">合格最有力 (98pt)</p>
              </div>
            </div>
          </div>
        </div>

        {/* 体験記＆AIニュースサマリー */}
        <div className="flex items-center justify-between rounded-xl border border-white/10 bg-[#111927] px-3.5 py-2.5 text-xs">
          <div>
            <p className="font-bold text-white">合格体験記データベース（毎日自動増加中）</p>
            <p className="text-[10px] text-slate-400">ZENPEN 638件 ・ note 760件 ・ オンライン編入学院 279件</p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-1 text-[10px] font-bold text-emerald-300">
            <Newspaper size={11} /> AI最新入試動向
          </span>
        </div>
      </div>
    );
  }

  // 1: 試験対策 ＞ TOEIC（スコアトラッカー・体験記スコア分布・Gemini AI分析）
  if (step === 1) {
    return (
      <div className="space-y-3 rounded-2xl bg-[#0B1220] p-4 text-white ring-1 ring-white/10 transition-all duration-500">
        {/* 4科目タブ */}
        <div className="grid grid-cols-4 gap-1 rounded-xl bg-[#111927] p-1 text-center text-[11px] font-bold">
          <span className="py-1.5 text-slate-400">数学</span>
          <span className="rounded-lg bg-emerald-600 py-1.5 text-white">TOEIC</span>
          <span className="py-1.5 text-slate-400">面接</span>
          <span className="py-1.5 text-slate-400">小論文</span>
        </div>

        {/* 合格ラインとの差 */}
        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-xl border border-white/10 bg-[#111927] p-3">
            <p className="text-[10px] text-slate-400">東北大 目安(780点)まで</p>
            <p className="mt-1 text-lg font-bold text-cyan-400">あと 50点</p>
            <p className="mt-0.5 text-[10px] text-slate-400">現在 730点 → 目標 800点</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#111927] p-3">
            <p className="text-[10px] text-slate-400">必要勉強時間の目安</p>
            <p className="mt-1 text-lg font-bold text-white">約 120時間</p>
            <p className="mt-0.5 text-[10px] text-cyan-300">1日 約1.4時間 (86分)</p>
          </div>
        </div>

        {/* 合格体験記のTOEICスコア分布 */}
        <div className="rounded-xl border border-white/10 bg-[#111927] p-3.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-bold text-white">合格体験記のTOEICスコア分布（全18件）</span>
            <span className="text-amber-400">■ あなたの現在帯 (730点)</span>
          </div>
          <div className="mt-3 grid grid-cols-6 items-end gap-1.5 text-center text-[10px]">
            {[
              { label: '~645', count: '3件', h: 'h-7', active: false },
              { label: '650~', count: '2件', h: 'h-5', active: false },
              { label: '700~', count: '2件', h: 'h-5', active: true },
              { label: '750~', count: '3件', h: 'h-7', active: false },
              { label: '800~', count: '4件', h: 'h-9', active: false },
              { label: '850~', count: '4件', h: 'h-9', active: false },
            ].map((bar) => (
              <div key={bar.label} className="flex flex-col items-center gap-1">
                <span className="text-[9px] text-slate-400">{bar.count}</span>
                <div className={`w-full rounded-t ${bar.h} ${bar.active ? 'bg-amber-400' : 'bg-emerald-400'}`} />
                <span className="text-[9px] text-slate-300">{bar.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Gemini AI分析コメント */}
        <div className="rounded-xl border border-emerald-500/35 bg-[#0F1E24] p-3 text-xs">
          <p className="font-bold text-emerald-300">✦ 志望校別 体験記フルAI分析結果</p>
          <p className="mt-1 text-[11px] leading-5 text-slate-200">
            合格者平均780点に肉薄しています。早期に800点を取得し、配点の高い数学・専門科目へリソースを集中する戦略が最適です。
          </p>
        </div>
      </div>
    );
  }

  // 2: 試験対策 ＞ 音声模擬面接 & AI小論文添削
  if (step === 2) {
    return (
      <div className="space-y-3 rounded-2xl bg-[#0B1220] p-4 text-white ring-1 ring-white/10 transition-all duration-500">
        {/* 4科目タブ */}
        <div className="grid grid-cols-4 gap-1 rounded-xl bg-[#111927] p-1 text-center text-[11px] font-bold">
          <span className="py-1.5 text-slate-400">数学</span>
          <span className="py-1.5 text-slate-400">TOEIC</span>
          <span className="rounded-lg bg-emerald-600 py-1.5 text-white">面接</span>
          <span className="rounded-lg bg-emerald-900/60 py-1.5 text-emerald-200">小論文</span>
        </div>

        {/* 模擬面接カード */}
        <div className="rounded-xl border border-emerald-500/35 bg-[#0F1E24] p-3.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Mic size={15} className="text-emerald-400" />
              <span className="text-xs font-bold text-white">音声AI模擬面接（東北大学 担当教授）</span>
            </div>
            <div className="flex gap-1 text-[10px]">
              <span className="rounded bg-emerald-600 px-2 py-0.5 font-bold">標準面接</span>
              <span className="rounded bg-white/10 px-2 py-0.5 text-slate-300">圧迫面接</span>
              <span className="rounded bg-white/10 px-2 py-0.5 text-slate-300">口頭試問</span>
            </div>
          </div>
          <p className="mt-2 rounded-lg bg-black/30 p-2.5 text-[11px] leading-5 text-slate-200">
            「「開始する」を押すと、志望校の教授が本番形式の音声セッションを始めます。（面接質問ノートの登録質問を優先出題 ON）」
          </p>
        </div>

        {/* 小論文演習＆AI小論文添削カード */}
        <div className="rounded-xl border border-white/10 bg-[#111927] p-3.5">
          <div className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-1.5">
              <PenTool size={14} className="text-emerald-400" />
              <span className="font-bold text-white">小論文演習 ＆ AI小論文添削</span>
            </div>
            <span className="font-bold text-emerald-400">45:00 ・ 754 / 800字 (94%)</span>
          </div>
          <p className="mt-2 rounded-lg bg-[#0B1220] p-2.5 text-[11px] leading-5 text-slate-300">
            テーマ：「製造や工学分野におけるAI活用の利点と課題を挙げ、技術者としてどのように向き合うべきか論じなさい。」
          </p>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
            <div className="h-full w-[94%] rounded-full bg-emerald-500" />
          </div>
        </div>
      </div>
    );
  }

  // 3: 舞鶴高専 学内限定コミュニティ
  return (
    <div className="space-y-3.5 rounded-2xl bg-slate-100 p-4 text-slate-900 ring-1 ring-slate-200 transition-all duration-500">
      <div className="flex items-center justify-between rounded-xl bg-slate-900 px-4 py-3 text-white">
        <div className="flex items-center gap-2.5">
          <ShieldCheck size={18} className="text-cyan-400" />
          <span className="text-xs font-bold">舞鶴工業高等専門学校 限定ルーム</span>
        </div>
        <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
          @g.maizuru-ct.ac.jp
        </span>
      </div>

      <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
        <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700">
          <BookOpen size={11} /> 過去問・PDF共有
        </span>
        <p className="mt-2 text-sm font-bold text-slate-900">
          推薦入試の口頭試問レポート＆自作解答PDF（H30〜R7）
        </p>
        <p className="mt-1.5 text-xs leading-6 text-slate-600">
          面接官3名・15分間で聞かれた質問リストと、過去問の略解をPDFにまとめました。後輩の参考になれば！
        </p>

        <div className="mt-3 space-y-2">
          <div className="flex items-center gap-2.5 rounded-xl bg-rose-50/70 px-3 py-2 text-xs font-semibold text-slate-800 ring-1 ring-rose-200/80">
            <FileText size={15} className="shrink-0 text-rose-600" />
            <span className="truncate">R3-R7_編入数学_略解まとめ.pdf (4.2MB)</span>
          </div>
          <div className="flex items-center gap-2.5 rounded-xl bg-indigo-50/70 px-3 py-2 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-200/80">
            <Link2 size={15} className="shrink-0 text-indigo-600" />
            <span className="truncate">募集要項・出題範囲シラバス公式ページ</span>
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-[11px] text-slate-500">
          <span>機械工学 5年 ・ 舞鶴高専ルーム</span>
          <span className="inline-flex items-center gap-1 font-bold text-indigo-600">
            <ThumbsUp size={12} /> 18 ・ 返信 5件
          </span>
        </div>
      </div>
    </div>
  );
}

function CommunityBoard({
  session,
  onSessionChange,
  onLogout,
}: {
  session: SchoolSession;
  onSessionChange: (session: SchoolSession) => void;
  onLogout: () => void;
}) {
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [memberCount, setMemberCount] = useState(1);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<'all' | CommunityCategory>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'popular'>('newest');
  const [searchQuery, setSearchQuery] = useState('');
  const [composerOpen, setComposerOpen] = useState(true);
  const [editingProfile, setEditingProfile] = useState(false);
  const [editNickname, setEditNickname] = useState(session.nickname);
  const [editDept, setEditDept] = useState(session.department);
  const [editTarget, setEditTarget] = useState(session.targetUniversity);
  const [postCategory, setPostCategory] = useState<CommunityCategory>('past_exam');
  const [postTitle, setPostTitle] = useState('');
  const [postBody, setPostBody] = useState('');
  const [postUrl, setPostUrl] = useState('');
  const [pickedPdf, setPickedPdf] = useState<PdfAttachment | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [banner, setBanner] = useState('');
  const [openReplyId, setOpenReplyId] = useState<string | null>(null);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [confirmState, setConfirmState] = useState<ConfirmState>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const load = async (active = session, quiet = false) => {
    if (!quiet) setLoadingPosts(true);
    const [list, count] = await Promise.all([fetchSchoolPosts(active), fetchSchoolMemberCount(active)]);
    setPosts(list);
    setMemberCount(count);
    setLoadingPosts(false);
  };

  useEffect(() => {
    void load(session);
    // session identity is stable enough; reload when school or user changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session.email, session.schoolDomain, session.userId]);

  const visiblePosts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const filtered = posts.filter((post) => {
      if (selectedCategory !== 'all' && (post.category || 'general') !== selectedCategory) return false;
      if (!query) return true;
      const haystack = [
        post.title,
        post.body,
        post.authorNickname,
        post.authorBadge,
        ...post.replies.flatMap((reply) => [reply.body, reply.authorNickname]),
      ]
        .join('\n')
        .toLowerCase();
      return haystack.includes(query);
    });
    return [...filtered].sort((a, b) => {
      if (sortBy === 'popular') {
        const byLikes = (b.likes || 0) - (a.likes || 0);
        if (byLikes !== 0) return byLikes;
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [posts, searchQuery, selectedCategory, sortBy]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: posts.length };
    for (const category of COMMUNITY_CATEGORIES) counts[category.id] = 0;
    for (const post of posts) counts[post.category] = (counts[post.category] || 0) + 1;
    return counts;
  }, [posts]);

  const saveProfile = () => {
    const updated: SchoolSession = {
      ...session,
      nickname: editNickname.trim() || '匿名学生',
      department: editDept.trim() || '4年・本科',
      targetUniversity: editTarget.trim() || '国公立大学志望',
    };
    saveSchoolSession(updated);
    onSessionChange(updated);
    setEditingProfile(false);
  };

  const onPickPdf = (file: File | undefined) => {
    if (!file) return;
    if (file.size > PDF_MAX_BYTES) {
      setBanner('PDFサイズは15MB以下にしてください。');
      return;
    }
    if (file.type && file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setBanner('添付できるのはPDFファイルのみです。');
      return;
    }
    setBanner('');
    setPickedPdf({ name: file.name, mimeType: file.type || 'application/pdf', file });
  };

  const submitPost = async () => {
    if (!postTitle.trim() || !postBody.trim()) {
      setBanner('タイトルと本文を入力してください。');
      return;
    }
    setSubmitting(true);
    setBanner('');
    let pdfUrl: string | undefined;
    let pdfName: string | undefined;
    if (pickedPdf) {
      const uploaded = await uploadSchoolAttachmentPdf(session, pickedPdf);
      if (!uploaded.ok || !uploaded.publicUrl) {
        setSubmitting(false);
        setBanner(uploaded.error || 'PDFのアップロードに失敗しました。');
        return;
      }
      pdfUrl = uploaded.publicUrl;
      pdfName = uploaded.fileName;
    }
    const result = await createSchoolPost(session, {
      title: postTitle,
      body: postBody,
      category: postCategory,
      attachmentUrl: postUrl,
      attachmentPdfUrl: pdfUrl,
      attachmentPdfName: pdfName,
    });
    setSubmitting(false);
    if (result.error) {
      setBanner(result.error);
      setPosts(result.posts);
      return;
    }
    setPosts(result.posts);
    setPostTitle('');
    setPostBody('');
    setPostUrl('');
    setPickedPdf(null);
    if (window.innerWidth < 768) setComposerOpen(false);
  };

  const toggleLike = async (postId: string) => {
    let target: CommunityPost | undefined;
    const next = posts.map((post) => {
      if (post.id !== postId) return post;
      const liked = !post.likedByMe;
      target = { ...post, likedByMe: liked, likes: Math.max(0, post.likes + (liked ? 1 : -1)) };
      toggleLikedFlag(session, postId, liked);
      return target;
    });
    setPosts(next);
    await updateSchoolPostsLocalOrRemote(session, next, target);
  };

  const addReply = async (postId: string) => {
    const text = (replyDrafts[postId] || '').trim();
    if (!text) return;
    let target: CommunityPost | undefined;
    const next = posts.map((post) => {
      if (post.id !== postId) return post;
      target = {
        ...post,
        replies: [
          ...post.replies,
          {
            id: `rep_${Date.now()}`,
            userId: session.userId,
            authorNickname: session.nickname,
            authorBadge: session.department,
            body: text,
            createdAt: new Date().toISOString(),
          },
        ],
      };
      return target;
    });
    setPosts(next);
    setReplyDrafts((prev) => ({ ...prev, [postId]: '' }));
    await updateSchoolPostsLocalOrRemote(session, next, target);
  };

  const runConfirm = async () => {
    if (!confirmState) return;
    if (confirmState.kind === 'post') {
      const next = await deleteSchoolPost(session, confirmState.postId, posts);
      setPosts(next);
    } else {
      let target: CommunityPost | undefined;
      const next = posts.map((post) => {
        if (post.id !== confirmState.postId) return post;
        target = { ...post, replies: post.replies.filter((reply) => reply.id !== confirmState.replyId) };
        return target;
      });
      setPosts(next);
      await updateSchoolPostsLocalOrRemote(session, next, target);
    }
    setConfirmState(null);
  };

  const cardClass = 'rounded-2xl bg-white shadow-sm shadow-slate-900/[0.04] ring-1 ring-slate-900/[0.06]';
  const composerInputClass = `w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-base text-slate-900 placeholder:text-slate-400 sm:text-sm ${focusRing}`;

  return (
    <div
      style={{ fontFamily: FONT_FAMILY }}
      className={`min-h-screen bg-gradient-to-b from-slate-200/70 via-slate-50 to-slate-50 ${baseTextClass}`}
    >
      <header className="sticky top-0 z-20 border-b border-white/10 bg-gradient-to-r from-slate-950 via-slate-900 to-indigo-950 text-white shadow-lg shadow-slate-950/20 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 lg:px-6">
          <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-400 text-white shadow-md shadow-indigo-900/40">
            <School size={18} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold tracking-wide sm:text-base">{session.schoolName}</p>
            <p className="truncate text-xs text-slate-300">
              @{session.schoolDomain}
              {session.isDemo ? ' ・ プレビュー' : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setRefreshing(true);
              void load(session, true).finally(() => setRefreshing(false));
            }}
            className="grid size-10 place-items-center rounded-xl bg-white/10 text-slate-100 ring-1 ring-white/15 transition hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
            aria-label="投稿を更新"
          >
            <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-white/10 px-3 text-xs font-semibold text-slate-100 ring-1 ring-white/15 transition hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
          >
            <LogOut size={14} />
            <span className="hidden sm:inline">退出</span>
          </button>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-5 px-4 py-5 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-6 lg:px-6 xl:grid-cols-[260px_minmax(0,1fr)_260px]">
        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <section className={`${cardClass} p-4`}>
            <p className="text-xs font-semibold tracking-wide text-slate-500">参加メンバー</p>
            <p className="mt-1.5 flex items-end gap-1.5">
              <Users size={18} className="mb-1.5 text-indigo-600" />
              <span className="text-3xl font-bold leading-none text-slate-900">{memberCount}</span>
              <span className="mb-0.5 text-sm text-slate-500">人</span>
            </p>
            <p className="mt-2.5 text-xs leading-6 text-slate-500">同じ学校ドメインの登録者だけがこのルームを閲覧できます。</p>
          </section>

          <section className={`${cardClass} p-3`}>
            <p className="px-2 pb-2 text-xs font-semibold tracking-wide text-slate-500">カテゴリ</p>
            <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 lg:mx-0 lg:block lg:space-y-1 lg:overflow-visible lg:px-0">
              <CategoryButton
                active={selectedCategory === 'all'}
                label="すべて"
                count={categoryCounts.all}
                onClick={() => setSelectedCategory('all')}
              />
              {COMMUNITY_CATEGORIES.map((category) => {
                const Icon = CATEGORY_ICONS[category.id];
                return (
                  <CategoryButton
                    key={category.id}
                    active={selectedCategory === category.id}
                    label={category.label}
                    count={categoryCounts[category.id] || 0}
                    icon={<Icon size={15} />}
                    onClick={() => setSelectedCategory(category.id)}
                  />
                );
              })}
            </div>
          </section>

          <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-900 p-4 text-white shadow-md shadow-slate-900/20">
            <div aria-hidden="true" className="absolute -right-10 -top-10 size-32 rounded-full bg-cyan-400/15 blur-2xl" />
            <div className="relative">
              <p className="text-xs text-cyan-200">あなたの表示</p>
              <p className="mt-1 text-base font-bold tracking-wide">{session.nickname}</p>
              <p className="mt-1.5 text-xs leading-6 text-slate-300">
                {session.department}
                <br />
                {session.targetUniversity}
              </p>
              <button
                type="button"
                onClick={() => {
                  setEditNickname(session.nickname);
                  setEditDept(session.department);
                  setEditTarget(session.targetUniversity);
                  setEditingProfile((open) => !open);
                }}
                className="mt-3 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-semibold ring-1 ring-white/15 transition hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
              >
                表示名を編集
              </button>
            </div>
          </section>
        </aside>

        <main className="min-w-0 space-y-4">
          {editingProfile && (
            <section className={`${cardClass} p-4 ring-indigo-500/30`}>
              <div className="grid gap-3 sm:grid-cols-3">
                <Field label="表示名" value={editNickname} onChange={setEditNickname} />
                <Field label="学科・学年" value={editDept} onChange={setEditDept} />
                <Field label="志望校" value={editTarget} onChange={setEditTarget} />
              </div>
              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  onClick={saveProfile}
                  className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-500"
                >
                  保存する
                </button>
                <button
                  type="button"
                  onClick={() => setEditingProfile(false)}
                  className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-500 transition hover:bg-slate-100"
                >
                  キャンセル
                </button>
              </div>
            </section>
          )}

          <section className={`${cardClass} p-3 sm:p-4`}>
            <div className="flex flex-col gap-3 sm:flex-row">
              <label className="flex min-w-0 flex-1 items-center gap-2 rounded-xl bg-slate-50 px-3.5 py-2.5 ring-1 ring-slate-200 transition focus-within:bg-white focus-within:ring-2 focus-within:ring-indigo-400">
                <Search size={16} className="shrink-0 text-slate-400" />
                <input
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="キーワード（過去問、東工大、TOEIC）"
                  className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-slate-400 sm:text-sm"
                />
                {searchQuery && (
                  <button type="button" onClick={() => setSearchQuery('')} aria-label="検索をクリア">
                    <X size={15} className="text-slate-400" />
                  </button>
                )}
              </label>
              <div className="flex rounded-xl bg-slate-100 p-1 ring-1 ring-slate-200">
                <SortButton active={sortBy === 'newest'} onClick={() => setSortBy('newest')} icon={<Clock3 size={14} />} label="新着" />
                <SortButton active={sortBy === 'popular'} onClick={() => setSortBy('popular')} icon={<Flame size={14} />} label="人気" />
              </div>
            </div>
          </section>

          <section className={cardClass}>
            <button
              type="button"
              onClick={() => setComposerOpen((open) => !open)}
              className="flex w-full items-center justify-between px-4 py-3.5 text-left md:hidden"
            >
              <span className="text-sm font-semibold text-slate-800">{composerOpen ? '投稿フォームを閉じる' : '学内に投稿する'}</span>
              <span className="rounded-full bg-indigo-600 px-3 py-1 text-xs font-semibold text-white">投稿</span>
            </button>
            <form
              className={`${composerOpen ? 'block' : 'hidden'} space-y-3 border-t border-slate-100 p-4 md:block md:border-t-0 md:p-5`}
              onSubmit={(event) => {
                event.preventDefault();
                void submitPost();
              }}
            >
              <p className="hidden text-sm font-bold tracking-wide text-slate-900 md:block">学内の仲間に共有する</p>
              <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
                {COMMUNITY_CATEGORIES.map((category) => (
                  <button
                    key={category.id}
                    type="button"
                    onClick={() => setPostCategory(category.id)}
                    className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                      postCategory === category.id
                        ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-600/30'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {category.label}
                  </button>
                ))}
              </div>
              <input
                value={postTitle}
                onChange={(event) => setPostTitle(event.target.value)}
                placeholder="タイトル（例: 専門科目の出題傾向）"
                className={composerInputClass}
              />
              <textarea
                value={postBody}
                onChange={(event) => setPostBody(event.target.value)}
                rows={4}
                placeholder="同じ学校の先輩・同期に聞きたいこと、共有したいことを書いてください"
                className={`${composerInputClass} resize-y leading-7`}
              />
              <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 transition focus-within:border-indigo-400 focus-within:ring-4 focus-within:ring-indigo-500/15">
                <Link2 size={16} className="shrink-0 text-indigo-600" />
                <input
                  value={postUrl}
                  onChange={(event) => setPostUrl(event.target.value)}
                  placeholder="参考URL（任意）"
                  className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-slate-400 sm:text-sm"
                />
              </label>
              <div>
                <input
                  ref={fileRef}
                  type="file"
                  accept="application/pdf,.pdf"
                  className="hidden"
                  onChange={(event) => {
                    onPickPdf(event.target.files?.[0]);
                    event.target.value = '';
                  }}
                />
                {pickedPdf ? (
                  <div className="flex items-center gap-2 rounded-xl bg-indigo-50 px-3.5 py-2.5 text-sm text-indigo-900 ring-1 ring-indigo-100">
                    <FileText size={16} className="shrink-0" />
                    <span className="min-w-0 flex-1 truncate">{pickedPdf.name}</span>
                    <button type="button" onClick={() => setPickedPdf(null)} aria-label="PDFを外す">
                      <X size={16} />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 px-3 py-3 text-sm text-slate-600 transition hover:border-indigo-300 hover:bg-indigo-50/50 hover:text-indigo-700"
                  >
                    <Paperclip size={16} />
                    PDFを添付（15MB以下・任意）
                  </button>
                )}
              </div>
              {banner && <p className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-sm leading-6 text-rose-700 ring-1 ring-rose-100">{banner}</p>}
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 px-5 py-3 text-sm font-bold tracking-wide text-white shadow-md shadow-indigo-600/25 transition hover:from-indigo-500 hover:to-indigo-600 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-500/30 disabled:opacity-60 sm:w-auto"
              >
                {submitting ? <LoaderCircle className="animate-spin" size={16} /> : <Send size={16} />}
                {submitting ? '投稿中...' : '学内限定で公開'}
              </button>
            </form>
          </section>

          {loadingPosts ? (
            <div className={`${cardClass} grid place-items-center py-16 text-indigo-600`}>
              <LoaderCircle className="animate-spin" />
            </div>
          ) : visiblePosts.length === 0 ? (
            <div className={`${cardClass} px-6 py-14 text-center`}>
              <MessageCircle className="mx-auto text-slate-300" />
              <p className="mt-3 font-bold text-slate-900">一致する投稿がありません</p>
              <p className="mt-1.5 text-sm leading-7 text-slate-500">検索ワードやカテゴリを変えるか、最初の質問を投稿してみてください。</p>
            </div>
          ) : (
            visiblePosts.map((post) => {
              const meta = COMMUNITY_CATEGORIES.find((category) => category.id === post.category) || COMMUNITY_CATEGORIES[4];
              const Icon = CATEGORY_ICONS[meta.id];
              const tone = CATEGORY_TONES[meta.id];
              const mine = isMyContent(post.userId, post.authorNickname, session, Boolean(post.isSeed || post.id.startsWith('seed_')));
              return (
                <article key={post.id} className={`${cardClass} p-4 sm:p-6`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1.5">
                      <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${tone}`}>
                        <Icon size={13} />
                        {meta.label}
                      </span>
                      <span className="truncate text-xs text-slate-400">{session.schoolName}</span>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      {(post.isSeed || post.id.startsWith('seed_')) && (
                        <span className="rounded-full bg-amber-50 px-2 py-1 text-[11px] font-semibold text-amber-800 ring-1 ring-amber-200">サンプル</span>
                      )}
                      {mine && (
                        <button
                          type="button"
                          onClick={() => setConfirmState({ kind: 'post', postId: post.id, label: 'この投稿を削除しますか？' })}
                          className="rounded-full p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                          aria-label="投稿を削除"
                        >
                          <Trash2 size={15} />
                        </button>
                      )}
                    </div>
                  </div>
                  <h3 className="mt-3.5 text-[1.05rem] font-bold leading-[1.7] tracking-[0.02em] text-slate-900 sm:text-lg">{post.title}</h3>
                  <p className="mt-2 whitespace-pre-wrap text-[0.9375rem] leading-[1.9] tracking-[0.02em] text-slate-700">{post.body}</p>
                  {(post.attachmentUrl || post.attachmentPdfUrl) && (
                    <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                      {post.attachmentUrl && (
                        <a
                          href={post.attachmentUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex min-w-0 items-center gap-2.5 rounded-xl bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-indigo-700 ring-1 ring-slate-200 transition hover:bg-indigo-50 hover:ring-indigo-200"
                        >
                          <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-indigo-100 text-indigo-600">
                            <Link2 size={14} />
                          </span>
                          <span className="truncate">参考リンク</span>
                        </a>
                      )}
                      {post.attachmentPdfUrl && (
                        <a
                          href={post.attachmentPdfUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex min-w-0 items-center gap-2.5 rounded-xl bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-indigo-700 ring-1 ring-slate-200 transition hover:bg-indigo-50 hover:ring-indigo-200"
                        >
                          <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-rose-100 text-rose-600">
                            <FileText size={14} />
                          </span>
                          <span className="truncate">{post.attachmentPdfName || '添付PDF'}</span>
                        </a>
                      )}
                    </div>
                  )}
                  <div className="mt-5 flex items-center gap-3 border-t border-slate-100 pt-4">
                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-gradient-to-br from-slate-800 to-indigo-700 text-xs font-bold text-white">
                      {(post.authorNickname || '?').slice(0, 1)}
                    </span>
                    <div className="min-w-0 flex-1 text-xs leading-5 text-slate-500">
                      <p className="truncate font-semibold text-slate-800">{post.authorNickname}</p>
                      <p className="truncate">
                        {post.authorBadge}
                        <span className="mx-1.5 text-slate-300">/</span>
                        {formatRelativeTime(post.createdAt)}
                      </p>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <button
                        type="button"
                        onClick={() => void toggleLike(post.id)}
                        className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition ${
                          post.likedByMe
                            ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-600/30'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        <ThumbsUp size={13} />
                        {post.likes}
                      </button>
                      <button
                        type="button"
                        onClick={() => setOpenReplyId((current) => (current === post.id ? null : post.id))}
                        className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3.5 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-200"
                      >
                        <MessageCircle size={13} />
                        返信 {post.replies.length}
                      </button>
                    </div>
                  </div>

                  {(post.replies.length > 0 || openReplyId === post.id) && (
                    <div className="mt-4 space-y-3 border-t border-slate-100 pt-4">
                      {post.replies.map((reply) => {
                        const ownReply = isMyContent(reply.userId, reply.authorNickname, session);
                        return (
                          <div key={reply.id} className="rounded-xl bg-slate-50 px-3.5 py-3 ring-1 ring-slate-100">
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-xs leading-5 text-slate-500">
                                <span className="font-semibold text-slate-800">{reply.authorNickname}</span>
                                <span className="mx-1.5 text-slate-300">/</span>
                                {reply.authorBadge}
                                <span className="mx-1.5 text-slate-300">/</span>
                                {formatRelativeTime(reply.createdAt)}
                              </p>
                              {ownReply && (
                                <button
                                  type="button"
                                  aria-label="返信を削除"
                                  onClick={() =>
                                    setConfirmState({
                                      kind: 'reply',
                                      postId: post.id,
                                      replyId: reply.id,
                                      label: 'この返信を削除しますか？',
                                    })
                                  }
                                  className="shrink-0 text-slate-400 transition hover:text-rose-600"
                                >
                                  <Trash2 size={13} />
                                </button>
                              )}
                            </div>
                            <p className="mt-1.5 whitespace-pre-wrap text-sm leading-7 tracking-[0.02em] text-slate-700">{reply.body}</p>
                          </div>
                        );
                      })}
                      {openReplyId === post.id && (
                        <form
                          className="flex flex-col gap-2 sm:flex-row"
                          onSubmit={(event) => {
                            event.preventDefault();
                            void addReply(post.id);
                          }}
                        >
                          <input
                            value={replyDrafts[post.id] || ''}
                            onChange={(event) => setReplyDrafts((prev) => ({ ...prev, [post.id]: event.target.value }))}
                            placeholder="返信を書く"
                            className={`min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-base placeholder:text-slate-400 sm:text-sm ${focusRing}`}
                          />
                          <button
                            type="submit"
                            className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500"
                          >
                            返信する
                          </button>
                        </form>
                      )}
                    </div>
                  )}
                </article>
              );
            })
          )}
        </main>

        <aside className="hidden space-y-4 xl:sticky xl:top-24 xl:block xl:self-start">
          <section className={`${cardClass} p-4`}>
            <p className="text-sm font-bold tracking-wide text-slate-900">このルームの使い方</p>
            <ul className="mt-3 space-y-3 text-sm leading-7 text-slate-600">
              <li className="flex gap-2">
                <span className="mt-2.5 size-1.5 shrink-0 rounded-full bg-cyan-500" />
                投稿は同じ学校ドメインのメンバーにだけ届きます。
              </li>
              <li className="flex gap-2">
                <span className="mt-2.5 size-1.5 shrink-0 rounded-full bg-cyan-500" />
                過去問PDFは15MBまで。参考URLも一緒に付けられます。
              </li>
              <li className="flex gap-2">
                <span className="mt-2.5 size-1.5 shrink-0 rounded-full bg-cyan-500" />
                人気順はいいね数、同数なら新しい投稿が上です。
              </li>
              <li className="flex gap-2">
                <span className="mt-2.5 size-1.5 shrink-0 rounded-full bg-cyan-500" />
                自分の投稿と返信だけ削除できます。
              </li>
            </ul>
          </section>
          <section className="rounded-2xl bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950 p-4 text-white shadow-md ring-1 ring-emerald-500/30">
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300 ring-1 ring-emerald-400/30">
                舞鶴高専生限定・非公開
              </span>
            </div>
            <p className="mt-2.5 text-sm font-bold tracking-wide text-white">
              高専編入サポート（個人対策アプリ）
            </p>
            <p className="mt-1.5 text-xs leading-6 text-slate-300">
              合否判定・受験カレンダー・TOEIC分析・音声AI模擬面接・小論文添削が使える専用アプリです。
            </p>
            <a
              href="https://hennyu-v2-rbvs-peach.vercel.app"
              target="_blank"
              rel="noreferrer"
              className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2.5 text-xs font-bold text-slate-950 shadow-sm transition hover:bg-emerald-400"
            >
              専用アプリを開く（学内認証）
              <ChevronRight size={14} />
            </a>
            <div className="mt-3 rounded-xl bg-white/5 p-3 text-[11px] leading-5 text-slate-300 ring-1 ring-white/10">
              <p className="font-bold text-emerald-300">スマホにインストールする方法</p>
              <p className="mt-1">・iPhone (Safari): 共有ボタン →「ホーム画面に追加」</p>
              <p>・Android (Chrome): メニュー →「アプリをインストール」</p>
              <p className="mt-1 text-[10px] text-slate-400">※今後の機能アップデートも自動で反映されます。</p>
            </div>
          </section>

          <section className="rounded-2xl bg-indigo-50 p-4 text-sm leading-7 text-indigo-950 ring-1 ring-indigo-100">
            個人情報や未公開の入試問題の無断転載は避け、出典が分かる形で共有してください。
          </section>
        </aside>
      </div>

      {confirmState && (
        <div className="fixed inset-0 z-30 grid place-items-end bg-slate-950/60 p-4 backdrop-blur-sm sm:place-items-center">
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl ring-1 ring-slate-900/10">
            <p className="font-bold text-slate-900">{confirmState.label}</p>
            <p className="mt-1.5 text-sm leading-6 text-slate-500">削除すると元に戻せません。</p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmState(null)}
                className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-500 transition hover:bg-slate-100"
              >
                キャンセル
              </button>
              <button
                type="button"
                onClick={() => void runConfirm()}
                className="rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-500"
              >
                削除する
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function CategoryButton({
  active,
  label,
  count,
  onClick,
  icon,
}: {
  active: boolean;
  label: string;
  count: number;
  onClick: () => void;
  icon?: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex shrink-0 items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm transition lg:w-full ${
        active
          ? 'bg-gradient-to-r from-slate-900 to-indigo-800 text-white shadow-sm shadow-indigo-900/20'
          : 'text-slate-700 hover:bg-slate-100'
      }`}
    >
      <span className="inline-flex items-center gap-2 font-medium">
        {icon}
        {label}
      </span>
      <span
        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
          active ? 'bg-white/15 text-cyan-100' : 'bg-slate-100 text-slate-500'
        }`}
      >
        {count}
      </span>
    </button>
  );
}

function SortButton({
  active,
  onClick,
  icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: ReactNode;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition sm:flex-none ${
        active ? 'bg-white text-indigo-700 shadow-sm ring-1 ring-slate-200' : 'text-slate-500 hover:text-slate-700'
      }`}
    >
      {icon}
      {label}
    </button>
  );
}

function Field({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="block text-xs font-semibold text-slate-500">
      {label}
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={`mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-base text-slate-900 sm:text-sm ${focusRing}`}
      />
    </label>
  );
}