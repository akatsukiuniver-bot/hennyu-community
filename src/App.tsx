import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ArrowUpRight, BookOpen, CheckCircle2, ChevronLeft, ChevronRight, Clock3, Download, ExternalLink, FileText, Flame, GraduationCap, Languages, Link2, LoaderCircle, LogOut, MessageCircle, Mic, Newspaper, Paperclip, PenTool, RefreshCw, School, Search, Send, ShieldCheck, Smartphone, Sparkles, ThumbsUp, Trash2, TrendingUp, Users, Volume2, X, Bookmark, Sun, Moon, Bot, MicOff, VolumeX, Radio, KeyRound, Camera, Maximize2, Minimize2, Scan } from 'lucide-react';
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

const LOGIN_BG_IMAGE =
  'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=2400&q=80';

const HERO_BG_SLIDES = [
  {
    url: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=2400&q=80',
    num: '01',
    tag: 'MODERN CAMPUS ARCHITECTURE',
    label: '最先端の大学キャンパス・研究環境へ',
  },
  {
    url: 'https://unsplash.com/photos/xpcCJbCzuBI/download?force=true&w=2400',
    num: '02',
    tag: 'NATIONAL UNIVERSITY',
    label: '国公立・難関大学のアカデミックな学び舎',
  },
  {
    url: 'https://unsplash.com/photos/U2ufMeGsltQ/download?force=true&w=2400',
    num: '03',
    tag: 'ROBOTICS & MECHANICS LAB',
    label: '機械・電気・情報など工学分野の研究室・ものづくり現場',
  },
  {
    url: 'https://unsplash.com/photos/TVqIFqGFA2I/download?force=true&w=2400',
    num: '04',
    tag: 'ELECTRONICS & AI TECH',
    label: '電子制御・情報工学・テクノロジーの先進性',
  },
  {
    url: 'https://unsplash.com/photos/k25HyiNv51Q/download?force=true&w=2400',
    num: '05',
    tag: 'ACADEMIC READING ROOM',
    label: '編入試験に向けた集中演習・過去問アーカイブ',
  },
] as const;

const FONT_FAMILY =
  '"Plus Jakarta Sans", "Noto Sans JP", "Hiragino Sans", "Hiragino Kaku Gothic ProN", "Yu Gothic UI", system-ui, sans-serif';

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
    <style>{`@import url('https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;500;700;800&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap');
html { -webkit-text-size-adjust: 100%; scroll-behavior: smooth; }
body { font-family: ${FONT_FAMILY}; font-feature-settings: "palt"; background-color: #F8FAFC; color: #0F172A; }
.bg-tech-grid {
  background-image: radial-gradient(rgba(15, 23, 42, 0.11) 1px, transparent 1px);
  background-size: 24px 24px;
}
.writing-vertical {
  writing-mode: vertical-rl;
}`}</style>
  );
}

const baseTextClass = 'font-[inherit] antialiased tracking-[-0.01em] text-slate-900';
const focusRing =
  'outline-none transition focus:border-emerald-600 focus:ring-4 focus:ring-emerald-500/15';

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
      { threshold: 0.1 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={`transition-all duration-700 ease-out ${
        visible ? 'translate-y-0 opacity-100' : 'translate-y-6 opacity-0'
      } ${className}`}
    >
      {children}
    </div>
  );
}

const getFeatureShowcase = (totalArticles: number) => [
  {
    id: 0,
    tab: '合格体験記・AI判定',
    kicker: '01 / ARCHIVE & PREDICTION',
    title: `${totalArticles.toLocaleString()}件の合格体験記と、あなたの現在地からの合格可能性`,
    copy: 'ZENPEN・note・オンライン編入学院から毎日自動収集される合格体験記を大学・学科別に横断検索。さらにあなたのTOEIC・席次・平均点を入力すると、志望校ごとの合格判定と試験日までの残り日数をリアルタイムに算出します。',
    metrics: [
      { label: '収録体験記', value: `${totalArticles.toLocaleString()}件` },
      { label: '更新頻度', value: '毎日自動' },
      { label: '対応志望校', value: '国公立・難関大' },
    ],
  },
  {
    id: 1,
    tab: 'TOEICスコア逆算',
    kicker: '02 / SCORE ANALYTICS',
    title: '合格者の実データから、あと何点・1日何時間必要かを逆算',
    copy: '「なんとなく800点」ではなく、志望大学の合格者データから平均スコアと安全圏ラインを可視化。現在のベストスコアとの差分から、試験本番までに必要な1日あたりの英語・専門学習時間をAIが組み立てます。',
    metrics: [
      { label: '分析指標', value: '合格者分布' },
      { label: 'AI戦略提案', value: '科目別配分' },
      { label: '進捗管理', value: '4科目統合' },
    ],
  },
  {
    id: 2,
    tab: '音声AI面接・小論文',
    kicker: '03 / AI INTERVIEW & ESSAY',
    title: '志望校の教授AIとの音声模擬面接と、制限時間付き小論文添削',
    copy: '高専の卒業研究や志望理由を登録した「質問ノート」と連動し、AI面接官が音声で深掘り質問（標準・圧迫・口頭試問モード）。さらに工学系テーマの制限時間付き小論文エディタと即時AI採点で、本番の緊張感そのままに練習できます。',
    metrics: [
      { label: '面接モード', value: '標準/圧迫/試問' },
      { label: '質問ノート', value: '志望校別連動' },
      { label: '小論文添削', value: '字数・時間計測' },
    ],
  },
  {
    id: 3,
    tab: '舞鶴高専限定ルーム',
    kicker: '04 / CAMPUS COMMUNITY',
    title: '学内メール認証のメンバーだけで、過去問PDFとリアルな相談を共有',
    copy: '一般公開されない完全クローズドな舞鶴高専専用ボード。先輩が残した最大15MBの過去問PDF・解答メモや、推薦入試の口頭試問レポートをカテゴリ別に検索・保存でき、後輩へ知見をつなぐことができます。',
    metrics: [
      { label: '認証ドメイン', value: '@g.maizuru-ct' },
      { label: 'PDF共有上限', value: '最大 15MB' },
      { label: '公開範囲', value: '学内限定・非公開' },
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
          className="grid min-h-screen place-items-center bg-slate-50 text-slate-900 antialiased"
        >
          <div className="flex items-center gap-3 rounded-full border border-white bg-white/85 px-5 py-3 shadow-lg shadow-slate-200/60 backdrop-blur-xl">
            <LoaderCircle className="animate-spin text-emerald-600" size={18} />
            <span className="text-sm font-semibold text-slate-700">ログイン状態を確認しています</span>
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

  // フルスクリーン背景スライドショー（5秒ごとに自動切り替え）
  const [heroSlide, setHeroSlide] = useState(0);
  useEffect(() => {
    const timer = window.setInterval(() => {
      setHeroSlide((prev) => (prev + 1) % HERO_BG_SLIDES.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, []);

  // 機能プレビューの選択タブ
  const [autoCollectedCount, setAutoCollectedCount] = useState<number>(11);
  const BASE_ARTICLE_COUNT = 1639;
  const totalArticleCount = BASE_ARTICLE_COUNT + autoCollectedCount;
  const featureShowcase = getFeatureShowcase(totalArticleCount);

  useEffect(() => {
    let cancelled = false;
    fetch('https://raw.githubusercontent.com/akatsukiuniver-bot/hennyu-v2/main/public/latest-articles.json', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data) {
          const rawCount = Array.isArray(data.articles)
            ? data.articles.length
            : typeof data.count === 'number'
              ? data.count
              : 12;
          // 初期1,639件に含まれる既出記事(1件)を除外した正味の新規件数を反映
          setAutoCollectedCount(Math.max(0, rawCount - 1));
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const [activeFeature, setActiveFeature] = useState(0);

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
      nickname: nicknameInput || 'サー',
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

  const inputClass = `mt-1.5 w-full rounded-xl border border-slate-200/90 bg-white/85 px-4 py-3 text-base text-slate-900 placeholder:text-slate-400 focus:bg-white sm:text-sm ${focusRing}`;

  return (
    <div style={{ fontFamily: FONT_FAMILY }} className={`min-h-screen bg-[#F8FAFC] ${baseTextClass}`}>
      {/* 1. フルスクリーン写真背景 × ホワイトすりガラス × エディトリアルタイポグラフィ */}
      <section className="relative flex min-h-screen flex-col justify-between overflow-hidden">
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
          className="absolute inset-0 bg-gradient-to-r from-white/88 via-white/45 to-slate-900/20"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-white/65 via-transparent to-[#F8FAFC]"
        />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-24 right-16 hidden select-none text-right lg:block"
        >
          <p className="text-[88px] font-extrabold leading-none tracking-tighter text-white/65 drop-shadow-sm xl:text-[116px]">
            TRANSFER
            <br />
            2026
          </p>
        </div>

        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-[62%] right-4 z-10 hidden items-center gap-3 rounded-full border border-white/70 bg-white/75 px-2.5 py-4 text-[11px] font-bold tracking-[0.25em] text-slate-800 shadow-sm backdrop-blur-md xl:flex"
        >
          <span className="writing-vertical">高専から難関大学へ挑む</span>
        </div>

        {/* 上部フロストガラス・ナビゲーション */}
        <header className="relative z-20 mx-auto w-full max-w-6xl px-4 pt-5 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between rounded-2xl border border-white/85 bg-white/75 px-4 py-3 shadow-[0_8px_32px_rgba(15,23,42,0.08)] backdrop-blur-2xl sm:px-6">
            <div className="flex items-center gap-3">
              <div className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-emerald-500 via-teal-600 to-indigo-600 text-white shadow-sm">
                <GraduationCap size={18} />
              </div>
              <div>
                <p className="text-xs font-extrabold tracking-tight text-slate-900 sm:text-sm">
                  MAIZURU TRANSFER HUB
                </p>
                <p className="text-[10px] font-semibold text-slate-500">
                  高専編入AI対策 ＆ 舞鶴高専限定コミュニティ
                </p>
              </div>
            </div>

            <nav className="flex items-center gap-2 sm:gap-6">
              <button
                type="button"
                onClick={() => scrollToSection('features')}
                className="hidden text-xs font-bold text-slate-700 transition hover:text-emerald-600 md:inline-block"
              >
                4つの機能
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('pwa-guide')}
                className="hidden text-xs font-bold text-slate-700 transition hover:text-sky-600 sm:inline-block"
              >
                導入・PWA化
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('login-section')}
                className="hidden text-xs font-bold text-slate-700 transition hover:text-indigo-600 sm:inline-block"
              >
                学内ルーム
              </button>
              <a
                href="https://hennyu-v2-rbvs-peach.vercel.app"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white shadow-md shadow-slate-900/15 transition hover:bg-emerald-600"
              >
                対策アプリを開く
                <ArrowUpRight size={14} />
              </a>
            </nav>
          </div>
        </header>

        {/* 中央・非対称エディトリアル＆ライトグラスモーフィズム・ステージ */}
        <div className="relative z-10 mx-auto my-auto grid w-full max-w-6xl items-end gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[minmax(0,1.18fr)_minmax(0,0.82fr)] lg:px-8">
          <div className="rounded-[2.25rem] border border-white/90 bg-white/76 p-7 shadow-[0_24px_80px_rgba(15,23,42,0.14)] backdrop-blur-2xl sm:p-10">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-emerald-500/15 via-sky-500/15 to-violet-500/15 px-3.5 py-1 text-xs font-extrabold text-slate-900 ring-1 ring-emerald-500/25">
                <Sparkles size={13} className="text-emerald-600" />
                MAIZURU KOSEN EDITION
              </span>
              <span className="text-xs font-bold tracking-wider text-slate-500">
                {HERO_BG_SLIDES[heroSlide].num} — {HERO_BG_SLIDES[heroSlide].tag}
              </span>
            </div>

            <h1 className="mt-5 text-3xl font-extrabold leading-[1.24] tracking-tight text-slate-950 sm:text-[42px] sm:leading-[1.2] xl:text-[46px]">
              高専から難関大学へ、
              <br />
              <span className="bg-gradient-to-r from-emerald-600 via-sky-600 to-violet-600 bg-clip-text text-transparent sm:whitespace-nowrap">
                AI対策と学内知見で挑む。
              </span>
            </h1>

            <p className="mt-5 text-sm leading-7 text-slate-700 sm:text-base sm:leading-8">
              {totalArticleCount.toLocaleString()}件の合格体験記に基づく合否判定・TOEIC逆算・音声AI模擬面接を備えた「個人対策アプリ」と、
              <code className="mx-1 rounded-md border border-slate-200 bg-white/90 px-1.5 py-0.5 text-xs font-bold text-slate-900">
                @g.maizuru-ct.ac.jp
              </code>
              認証の仲間だけで過去問PDFを共有する「学内限定ルーム」を統合しました。
            </p>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
              <a
                href="https://hennyu-v2-rbvs-peach.vercel.app"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-600 via-teal-600 to-sky-600 px-7 py-4 text-sm font-bold text-white shadow-xl shadow-emerald-600/20 transition hover:opacity-95"
              >
                AI編入対策アプリを起動
                <ExternalLink size={16} />
              </a>
              <button
                type="button"
                onClick={() => scrollToSection('login-section')}
                className="inline-flex items-center justify-center gap-1.5 rounded-2xl border border-slate-300/90 bg-white/90 px-6 py-4 text-sm font-bold text-slate-800 shadow-sm transition hover:bg-white hover:text-indigo-700"
              >
                学内コミュニティへ入室
                <ChevronRight size={16} />
              </button>
            </div>
          </div>

          {/* 右側：背景のキャンパス写真を大きく見せつつ浮かぶSaaS風フローティングカード群 */}
          <div className="flex min-w-0 flex-col gap-3 lg:pb-2">
            <div className="grid grid-cols-3 gap-2.5">
              <div className="rounded-2xl border border-white/85 bg-white/80 p-3.5 shadow-lg shadow-slate-900/5 backdrop-blur-xl">
                <p className="text-[10px] font-bold text-slate-500">合格体験記DB</p>
                <p className="mt-0.5 text-lg font-extrabold text-slate-950">{totalArticleCount.toLocaleString()}件</p>
                <p className="text-[10px] font-semibold text-emerald-600">毎日自動収集</p>
              </div>
              <div className="rounded-2xl border border-white/85 bg-white/80 p-3.5 shadow-lg shadow-slate-900/5 backdrop-blur-xl">
                <p className="text-[10px] font-bold text-slate-500">AI試験対策</p>
                <p className="mt-0.5 text-lg font-extrabold text-slate-950">4科目対応</p>
                <p className="text-[10px] font-semibold text-sky-600">音声面接・小論文</p>
              </div>
              <div className="rounded-2xl border border-white/85 bg-white/80 p-3.5 shadow-lg shadow-slate-900/5 backdrop-blur-xl">
                <p className="text-[10px] font-bold text-slate-500">学内共有PDF</p>
                <p className="mt-0.5 text-lg font-extrabold text-slate-950">最大15MB</p>
                <p className="text-[10px] font-semibold text-violet-600">舞鶴高専限定</p>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/85 bg-white/80 px-4 py-3 shadow-lg shadow-slate-900/5 backdrop-blur-xl">
              <div className="min-w-0">
                <p className="text-[10px] font-extrabold tracking-widest text-emerald-700 uppercase">
                  VIEWING {HERO_BG_SLIDES[heroSlide].num} / 05
                </p>
                <p className="truncate text-xs font-bold text-slate-900">
                  {HERO_BG_SLIDES[heroSlide].label}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  aria-label="前の写真"
                  onClick={() =>
                    setHeroSlide((prev) => (prev - 1 + HERO_BG_SLIDES.length) % HERO_BG_SLIDES.length)
                  }
                  className="grid size-7 place-items-center rounded-lg border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50"
                >
                  <ChevronLeft size={14} />
                </button>
                <div className="flex items-center gap-1">
                  {HERO_BG_SLIDES.map((slide, idx) => (
                    <button
                      key={slide.url}
                      type="button"
                      aria-label={slide.label}
                      onClick={() => setHeroSlide(idx)}
                      className={`h-1.5 rounded-full transition-all duration-500 ${
                        heroSlide === idx ? 'w-6 bg-emerald-600' : 'w-1.5 bg-slate-300 hover:bg-slate-400'
                      }`}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  aria-label="次の写真"
                  onClick={() => setHeroSlide((prev) => (prev + 1) % HERO_BG_SLIDES.length)}
                  className="grid size-7 place-items-center rounded-lg border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50"
                >
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. 3Dグラデーション＆ドットグリッドのモダンSaaS風 4機能ショーケース */}
      <section id="features" className="bg-tech-grid relative overflow-hidden py-20 sm:py-28">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-16 left-1/4 -z-10 size-[460px] -translate-x-1/2 rounded-full bg-emerald-300/25 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-32 right-1/4 -z-10 size-[460px] translate-x-1/2 rounded-full bg-sky-300/25 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-10 left-1/2 -z-10 size-[420px] -translate-x-1/2 rounded-full bg-violet-300/20 blur-3xl"
        />

        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <Reveal className="text-center">
            <p className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/90 bg-white/90 px-3.5 py-1 text-xs font-extrabold tracking-widest text-slate-700 shadow-2xs uppercase">
              <span className="size-1.5 rounded-full bg-gradient-to-r from-emerald-500 to-violet-500" />
              PLATFORM CAPABILITIES
            </p>
            <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
              編入合格までに必要な4つの機能
            </h2>
            <p className="mx-auto mt-3 max-w-2xl text-sm leading-7 text-slate-600">
              タブを切り替えると、アプリ内のリアルな画面イメージと機能詳細を確認できます。
            </p>
          </Reveal>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-2">
            {featureShowcase.map((item, idx) => {
              const active = activeFeature === idx;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveFeature(idx)}
                  className={`rounded-2xl px-5 py-3 text-xs font-bold transition sm:text-sm ${
                    active
                      ? 'bg-slate-950 text-white shadow-lg shadow-slate-900/20'
                      : 'border border-slate-200/90 bg-white/90 text-slate-600 backdrop-blur-md hover:border-slate-300 hover:text-slate-950'
                  }`}
                >
                  0{idx + 1}. {item.tab}
                </button>
              );
            })}
          </div>

          <div className="mt-8 rounded-[2.35rem] bg-gradient-to-r from-emerald-400/35 via-sky-400/35 to-violet-400/35 p-[1.5px] shadow-[0_28px_80px_-15px_rgba(15,23,42,0.12)]">
            <div className="grid items-center gap-8 rounded-[2.25rem] bg-white/95 p-6 backdrop-blur-xl sm:p-10 lg:grid-cols-[0.95fr_1.05fr] lg:gap-12">
              <div>
                <span className="inline-block rounded-full bg-gradient-to-r from-emerald-50 via-sky-50 to-violet-50 px-3.5 py-1 text-[11px] font-extrabold tracking-wider text-slate-800 ring-1 ring-slate-200/80">
                  {featureShowcase[activeFeature].kicker}
                </span>
                <h3 className="mt-4 text-xl font-extrabold leading-snug text-slate-950 sm:text-2xl">
                  {featureShowcase[activeFeature].title}
                </h3>
                <p className="mt-4 text-sm leading-7 text-slate-600">
                  {featureShowcase[activeFeature].copy}
                </p>

                <div className="mt-7 grid grid-cols-3 gap-3 border-t border-slate-100 pt-6">
                  {featureShowcase[activeFeature].metrics.map((m) => (
                    <div key={m.label} className="rounded-2xl bg-slate-50/90 p-3.5 ring-1 ring-slate-200/70">
                      <p className="text-[10px] font-bold text-slate-400">{m.label}</p>
                      <p className="mt-1 text-xs font-extrabold text-slate-900 sm:text-sm">{m.value}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-[1.75rem] border border-slate-200/90 bg-gradient-to-br from-emerald-50/60 via-sky-50/60 to-violet-50/60 p-4 shadow-inner sm:p-5">
                <RichFeatureVisual step={activeFeature} />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. エディトリアル × SaaSグリッド 導入＆PWAホーム画面追加ガイド */}
      <section
        id="pwa-guide"
        className="border-t border-slate-200/80 bg-white py-20 sm:py-28"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <Reveal className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="bg-gradient-to-r from-emerald-600 via-sky-600 to-violet-600 bg-clip-text text-xs font-extrabold tracking-widest text-transparent uppercase">
                QUICK START & PWA INSTALL
              </p>
              <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
                スマホのホーム画面に追加してすぐ使える
              </h2>
            </div>
            <a
              href="https://hennyu-v2-rbvs-peach.vercel.app"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 self-start rounded-full bg-slate-950 px-5 py-2.5 text-xs font-bold text-white shadow-md transition hover:bg-emerald-600 sm:self-auto"
            >
              編入対策アプリを開く
              <ExternalLink size={14} />
            </a>
          </Reveal>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            <Reveal>
              <div className="group relative h-full overflow-hidden rounded-[2rem] border border-slate-200/90 bg-slate-50/70 p-7 transition hover:border-emerald-300 hover:bg-white hover:shadow-xl hover:shadow-emerald-500/5">
                <span className="inline-flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-xs font-extrabold text-white shadow-sm">
                  01
                </span>
                <h3 className="mt-4 text-lg font-extrabold text-slate-900">Webアプリを開いて認証</h3>
                <p className="mt-2.5 text-sm leading-7 text-slate-600">
                  「編入対策アプリを開く」からアクセスし、舞鶴高専メール（<code className="rounded bg-white px-1.5 py-0.5 text-xs font-bold text-slate-800 ring-1 ring-slate-200">@g.maizuru-ct.ac.jp</code>）に届くワンタイムコードを入力します。
                </p>
              </div>
            </Reveal>

            <Reveal delay={80}>
              <div className="group relative h-full overflow-hidden rounded-[2rem] border border-slate-200/90 bg-slate-50/70 p-7 transition hover:border-sky-300 hover:bg-white hover:shadow-xl hover:shadow-sky-500/5">
                <div className="flex items-center justify-between">
                  <span className="inline-flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-blue-600 text-xs font-extrabold text-white shadow-sm">
                    02
                  </span>
                  <Smartphone size={18} className="text-slate-400" />
                </div>
                <h3 className="mt-4 text-lg font-extrabold text-slate-900">ホーム画面に追加（アプリ化）</h3>
                <p className="mt-2.5 text-sm leading-7 text-slate-600">
                  <strong>iPhone (Safari):</strong> 画面下の共有（□↑）→「ホーム画面に追加」
                  <br />
                  <strong>Android (Chrome):</strong> 右上「︙」→「ホーム画面に追加」
                </p>
              </div>
            </Reveal>

            <Reveal delay={160}>
              <div className="group relative h-full overflow-hidden rounded-[2rem] border border-slate-200/90 bg-slate-50/70 p-7 transition hover:border-violet-300 hover:bg-white hover:shadow-xl hover:shadow-violet-500/5">
                <span className="inline-flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 text-xs font-extrabold text-white shadow-sm">
                  03
                </span>
                <h3 className="mt-4 text-lg font-extrabold text-slate-900">学内ルームで過去問を共有</h3>
                <p className="mt-2.5 text-sm leading-7 text-slate-600">
                  下の認証フォームから舞鶴高専コミュニティへ入室すると、先輩・同級生が投稿した過去問PDFや面接体験談を閲覧・投稿できます。
                </p>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* 4. 学内限定コミュニティ認証セクション */}
      <section id="login-section" className="relative overflow-hidden border-t border-slate-200/80 py-20 sm:py-28">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: `url("${LOGIN_BG_IMAGE}")` }}
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-br from-white/92 via-white/85 to-indigo-50/90 backdrop-blur-md"
        />

        <main className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-[1.08fr_0.92fr] lg:gap-14 lg:px-8">
          <Reveal>
            <p className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-white/90 px-3.5 py-1.5 text-xs font-bold text-indigo-700 shadow-sm">
              <ShieldCheck size={14} className="text-indigo-600" />
              学内ドメイン自動認証（@g.maizuru-ct.ac.jp）
            </p>
            <h2 className="mt-5 max-w-2xl text-2xl font-extrabold leading-[1.35] tracking-tight text-slate-900 sm:text-4xl">
              舞鶴高専の仲間だけの
              <br />
              学内限定コミュニティへ入室する。
            </h2>
            <p className="mt-4 max-w-xl text-sm leading-7 text-slate-600 sm:text-base sm:leading-8">
              6〜8桁のワンタイムコードでログインでき、ログアウトするまでログイン状態は維持されます。過去問PDFの閲覧・投稿や受験相談はこちらのルームで行えます。
            </p>
            <ul className="mt-7 flex flex-wrap gap-2.5 text-xs font-bold sm:text-sm">
              {[
                { icon: ShieldCheck, text: '学内メールで本人確認' },
                { icon: FileText, text: '過去問PDF・URLを添付' },
                { icon: Users, text: '同じ学校だけのルーム' },
              ].map(({ icon: BadgeIcon, text }) => (
                <li
                  key={text}
                  className="inline-flex items-center gap-2 rounded-full border border-white bg-white/90 px-4 py-2 text-slate-700 shadow-sm"
                >
                  <BadgeIcon size={15} className="text-indigo-600" />
                  {text}
                </li>
              ))}
            </ul>
          </Reveal>

          <Reveal delay={100}>
            <section className="rounded-[2rem] border border-white bg-white/85 p-6 shadow-2xl shadow-slate-300/60 backdrop-blur-2xl sm:p-8">
              <div className="flex items-center gap-3">
                <div className="grid size-11 place-items-center rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/25">
                  <School size={20} />
                </div>
                <div>
                  <h3 className="text-lg font-extrabold tracking-tight text-slate-900">学内ルームに入る</h3>
                  <p className="text-xs leading-5 text-slate-500">メールアドレスから学校名を自動判定します。</p>
                </div>
              </div>

              <form
                className="mt-6 space-y-3"
                onSubmit={(event) => {
                  event.preventDefault();
                  if (!otpSent) void handleSendOtp();
                  else void handleVerify();
                }}
              >
                <label className="block text-sm font-bold text-slate-800">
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
                  <p className="flex items-start gap-2.5 rounded-xl bg-indigo-50/90 px-4 py-3 text-sm text-indigo-950 ring-1 ring-indigo-200">
                    <School size={16} className="mt-0.5 shrink-0 text-indigo-600" />
                    <span className="leading-6">
                      自動判定: <strong className="font-bold">{preview.schoolName}</strong>
                      <span className="block text-xs text-indigo-700/80">@{preview.schoolDomain}</span>
                    </span>
                  </p>
                )}
                {emailInput.trim() && !preview.valid && preview.error && (
                  <p className="rounded-xl bg-rose-50 px-4 py-3 text-sm leading-6 text-rose-700 ring-1 ring-rose-200">
                    {preview.error}
                  </p>
                )}

                {otpSent && (
                  <div className="space-y-3 rounded-2xl border border-slate-200 bg-white/80 p-4">
                    <label className="block text-sm font-bold text-slate-800">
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
                      <label className="block text-sm font-bold text-slate-800">
                        表示名
                        <input
                          value={nicknameInput}
                          onChange={(event) => setNicknameInput(event.target.value)}
                          placeholder="機械4年A"
                          className={inputClass}
                        />
                      </label>
                      <label className="block text-sm font-bold text-slate-800">
                        学科・学年
                        <input
                          value={deptInput}
                          onChange={(event) => setDeptInput(event.target.value)}
                          placeholder="電子制御 4年"
                          className={inputClass}
                        />
                      </label>
                    </div>
                    <label className="block text-sm font-bold text-slate-800">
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
                  <p className="rounded-xl bg-emerald-50 px-4 py-3 text-sm leading-6 text-emerald-950 ring-1 ring-emerald-200">
                    {authMessage}
                  </p>
                )}
                {authError && (
                  <p className="rounded-xl bg-rose-50 px-4 py-3 text-sm leading-6 text-rose-700 ring-1 ring-rose-200">
                    {authError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={authLoading}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 px-4 py-3.5 text-sm font-bold tracking-wide text-white shadow-lg shadow-indigo-600/20 transition hover:from-indigo-500 hover:to-indigo-600 disabled:opacity-60"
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
                  className="mt-3 w-full rounded-xl border border-dashed border-slate-300 bg-white/70 px-4 py-3 text-sm font-medium text-slate-600 transition hover:border-indigo-300 hover:bg-indigo-50/70 hover:text-indigo-700"
                >
                  Supabase未接続のため、デモ学内メールで試す
                </button>
              )}
            </section>
          </Reveal>
        </main>
      </section>

      <footer className="border-t border-slate-200 bg-white py-8 text-center text-xs font-medium text-slate-500">
        <p>MAIZURU TRANSFER HUB — 高専編入AI対策 ＆ 舞鶴工業高等専門学校 学内限定コミュニティ</p>
      </footer>
    </div>
  );
}

function RichFeatureVisual({ step }: { step: number }) {
  if (step === 0) {
    return (
      <div className="space-y-3 rounded-2xl border border-white bg-white/95 p-4 shadow-md">
        <div className="flex items-center justify-between rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 p-4 text-white">
          <div>
            <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-bold">第1志望 判定レポート</span>
            <p className="mt-1.5 text-base font-extrabold">東北大学 工学部 機械知能・航空工学科</p>
            <p className="text-[11px] text-emerald-100">試験本番まで あと 245日 ・ 出願書類 80%完了</p>
          </div>
          <div className="rounded-2xl bg-white/15 px-3.5 py-2 text-center backdrop-blur-md">
            <p className="text-[10px] font-bold text-emerald-100">総合判定</p>
            <p className="text-2xl font-extrabold">A判定</p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl border border-slate-100 bg-slate-50 p-2.5">
            <p className="text-[10px] font-bold text-slate-400">TOEIC</p>
            <p className="mt-0.5 text-sm font-extrabold text-slate-900">860点</p>
          </div>
          <div className="rounded-xl border border-slate-100 bg-slate-50 p-2.5">
            <p className="text-[10px] font-bold text-slate-400">クラス席次</p>
            <p className="mt-0.5 text-sm font-extrabold text-emerald-600">1位 / 40人</p>
          </div>
          <div className="rounded-xl border border-slate-100 bg-slate-50 p-2.5">
            <p className="text-[10px] font-bold text-slate-400">岡山大併願</p>
            <p className="mt-0.5 text-sm font-extrabold text-indigo-600">S判定 (98pt)</p>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200/80 bg-slate-50/80 p-3">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-extrabold text-slate-800">合格体験記アーカイブ（毎日自動追加）</span>
            <span className="inline-flex items-center gap-1 font-bold text-emerald-600">
              <Newspaper size={12} /> +12件 新着
            </span>
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5 text-[10px] font-bold">
            <span className="rounded-md bg-white px-2 py-1 text-slate-700 ring-1 ring-slate-200">ZENPEN 638件</span>
            <span className="rounded-md bg-white px-2 py-1 text-slate-700 ring-1 ring-slate-200">note 760件</span>
            <span className="rounded-md bg-white px-2 py-1 text-slate-700 ring-1 ring-slate-200">オンライン編入学院 279件</span>
          </div>
        </div>
      </div>
    );
  }

  if (step === 1) {
    return (
      <div className="space-y-3 rounded-2xl border border-white bg-white/95 p-4 shadow-md">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-900">
            <TrendingUp size={15} className="text-emerald-600" /> 志望校別 TOEIC合格者分布＆目標逆算
          </span>
          <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-800">
            安全圏クリア
          </span>
        </div>

        <div className="space-y-2 rounded-xl border border-slate-100 bg-slate-50/80 p-3.5 text-[11px]">
          <div>
            <div className="flex justify-between font-bold">
              <span className="text-slate-600">合格者平均スコア</span>
              <span className="text-slate-900">815点</span>
            </div>
            <div className="mt-1 h-2 rounded-full bg-slate-200">
              <div className="h-full w-[81%] rounded-full bg-slate-400" />
            </div>
          </div>
          <div>
            <div className="flex justify-between font-bold">
              <span className="text-emerald-700">あなたの現在スコア</span>
              <span className="text-emerald-700">860点（+45点）</span>
            </div>
            <div className="mt-1 h-2 rounded-full bg-emerald-100">
              <div className="h-full w-[88%] rounded-full bg-gradient-to-r from-emerald-500 to-teal-500" />
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-indigo-100 bg-indigo-50/70 p-3.5 text-xs">
          <p className="font-extrabold text-indigo-950">AI 学習時間アロケーション提案</p>
          <p className="mt-1 leading-5 text-slate-700">
            英語の目標ラインは達成済みです。残りの期間は「微分方程式・線形代数 60% / 専門科目 40%」の配分で1日2.5時間の演習を推奨します。
          </p>
        </div>
      </div>
    );
  }

  if (step === 2) {
    return (
      <div className="space-y-3 rounded-2xl border border-white bg-white/95 p-4 shadow-md">
        <div className="rounded-xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-teal-50/60 p-3.5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-950">
              <Volume2 size={15} className="text-emerald-600" /> AI面接官 音声ストリーミング対話
            </span>
            <span className="rounded-full bg-emerald-600 px-2.5 py-0.5 text-[10px] font-bold text-white">
              LIVE 模擬面接
            </span>
          </div>

          <div className="my-3 flex items-center justify-center gap-1 rounded-xl bg-white/90 py-2.5 ring-1 ring-emerald-200/70">
            {[14, 24, 18, 30, 22, 12, 28, 20, 16, 26, 14, 22].map((h, i) => (
              <span
                key={i}
                style={{ height: `${h}px` }}
                className="w-1 rounded-full bg-gradient-to-t from-emerald-500 to-teal-400"
              />
            ))}
            <span className="ml-2 inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
              <Mic size={12} /> 回答を音声認識中...
            </span>
          </div>

          <p className="text-[11px] leading-5 text-slate-700">
            質問ノート出題：「卒業研究の制御モデルについて、従来手法との定量的な違いを説明してください。」
          </p>
        </div>

        <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 text-xs">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 font-extrabold text-slate-900">
              <PenTool size={13} className="text-indigo-600" /> 工学系 小論文AI採点
            </span>
            <span className="inline-flex items-center gap-1 font-bold text-amber-600">
              <Clock3 size={12} /> 残り 38:40
            </span>
          </div>
          <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500">
            <span>文字数: 680 / 800字</span>
            <span className="font-bold text-indigo-600">論理構成・専門用語を即時フィードバック</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3 rounded-2xl border border-white bg-white/95 p-4 shadow-md">
      <div className="flex items-center justify-between rounded-xl bg-indigo-600 px-3.5 py-2.5 text-white">
        <div>
          <p className="text-xs font-extrabold">舞鶴工業高等専門学校 学内限定ルーム</p>
          <p className="text-[10px] text-indigo-100">@g.maizuru-ct.ac.jp 認証済みメンバー専用</p>
        </div>
        <CheckCircle2 size={16} className="text-emerald-300" />
      </div>

      <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5">
        <div className="flex items-center justify-between">
          <span className="rounded bg-indigo-100 px-2 py-0.5 text-[10px] font-extrabold text-indigo-700">過去問PDF</span>
          <span className="text-[10px] font-medium text-slate-400">機械工学科 5年</span>
        </div>
        <p className="mt-1.5 text-xs font-extrabold text-slate-900">
          令和7年度 編入試験 数学・熱力学 過去問＆略解まとめ
        </p>
        <div className="mt-2 flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px]">
          <span className="inline-flex items-center gap-1.5 font-bold text-slate-700">
            <FileText size={13} className="text-rose-500" /> maizuru_exam_2025.pdf (4.2MB)
          </span>
          <span className="inline-flex items-center gap-1 font-bold text-indigo-600">
            <Download size={12} /> 閲覧
          </span>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3">
        <div className="flex items-center gap-2">
          <span className="rounded bg-emerald-100 px-2 py-0.5 text-[10px] font-extrabold text-emerald-700">推薦・面接</span>
          <span className="text-xs font-bold text-slate-900">口頭試問で聞かれた微分方程式と制御工学の質問リスト</span>
        </div>
      </div>
    </div>
  );
}
function useAutoTimeTheme(darkStartHour = 18, lightStartHour = 6) {
  const check = () => { const h = new Date().getHours(); return h >= darkStartHour || h < lightStartHour; };
  const [isDark, setIsDark] = useState(check);
  useEffect(() => {
    const sync = () => setIsDark(check());
    const t = window.setInterval(sync, 60000);
    const v = () => { if (document.visibilityState === 'visible') sync(); };
    document.addEventListener('visibilitychange', v);
    return () => { window.clearInterval(t); document.removeEventListener('visibilitychange', v); };
  }, [darkStartHour, lightStartHour]);
  return isDark;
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
  const autoIsDark = useAutoTimeTheme(18, 6);
  const [themePref, setThemePref] = useState<'auto' | 'light' | 'dark'>(() => {
    try { const s = localStorage.getItem('hennyu_community_theme_pref_v1'); if (s === 'light' || s === 'dark' || s === 'auto') return s; } catch {}
    return 'auto';
  });
  const isDark = themePref === 'auto' ? autoIsDark : themePref === 'dark';
  const cycleThemePref = () => setThemePref(p => {
    const n = p === 'auto' ? (autoIsDark ? 'light' : 'dark') : p === 'dark' ? 'light' : 'auto';
    try { localStorage.setItem('hennyu_community_theme_pref_v1', n); } catch {}
    return n;
  });
  const [savedIds, setSavedIds] = useState<string[]>(() => {
    try { const r = localStorage.getItem('hennyu_community_saved_posts_v1'); const p = r ? JSON.parse(r) : []; return Array.isArray(p) ? p : []; } catch { return []; }
  });
  const toggleSavePost = (id: string) => setSavedIds(p => {
    const n = p.includes(id) ? p.filter(x => x !== id) : [id, ...p];
    try { localStorage.setItem('hennyu_community_saved_posts_v1', JSON.stringify(n)); } catch {}
    return n;
  });
  const [onlyWithPdf, setOnlyWithPdf] = useState(false);
  const [ultronOpen, setUltronOpen] = useState(false);
  const [geminiApiKey, setGeminiApiKey] = useState<string>(() => {
    if (typeof window === 'undefined') return '';
    try {
      const hash = window.location.hash || '';
      const match = hash.match(/gkey=([^&]+)/);
      if (match && match[1]) {
        const decoded = decodeURIComponent(match[1]).trim();
        if (decoded.length > 10) {
          window.localStorage.setItem('hennyu_custom_gemini_api_key_v1', decoded);
          window.history.replaceState(null, '', window.location.pathname + window.location.search);
          return decoded;
        }
      }
      return window.localStorage.getItem('hennyu_custom_gemini_api_key_v1') || '';
    } catch {
      return '';
    }
  });
  const [keyPanelOpen, setKeyPanelOpen] = useState(false);
  const [keyDraft, setKeyDraft] = useState('');
  const [keyStatusMsg, setKeyStatusMsg] = useState('');

  const saveSyncedApiKey = (val: string) => {
    const trimmed = val.trim();
    try {
      if (trimmed) {
        window.localStorage.setItem('hennyu_custom_gemini_api_key_v1', trimmed);
        setGeminiApiKey(trimmed);
        setKeyStatusMsg('設定済み・有効（hennyu-v2 共通形式）');
      } else {
        window.localStorage.removeItem('hennyu_custom_gemini_api_key_v1');
        setGeminiApiKey('');
        setKeyStatusMsg('APIキーを削除しました');
      }
    } catch {}
  };
  const [voiceMode, setVoiceMode] = useState(false);
  const [hudFullscreen, setHudFullscreen] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [scanResultLabel, setScanResultLabel] = useState('OPTICAL SENSOR STANDBY');
  const [hudVisual, setHudVisual] = useState<{
    title: string;
    subtitle?: string;
    badge?: string;
    mode: 'web_portal' | 'roadmap' | 'formula' | 'comparison';
    items: Array<{ label: string; value: string; note?: string; accent?: string }>;
    highlightFormula?: string;
    externalUrl?: string;
    externalLabel?: string;
    autoOpened?: boolean;
    followUpPrompts?: string[];
    matchedPosts?: Array<{ id: string; title: string; category: string; pdf?: string }>;
  } | null>(null);
  const speechQueueRef = useRef<string[]>([]);
  const isQueueSpeakingRef = useRef(false);
  const [jarvisVoiceName, setJarvisVoiceName] = useState<'Charon' | 'Fenrir' | 'Orus'>('Fenrir');
  const activeAudioCtxRef = useRef<AudioContext | null>(null);
  const activeAudioSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const ttsGenerationIdRef = useRef(0);
  const [activeSpokenText, setActiveSpokenText] = useState<string>('');
  void activeSpokenText;
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const toggleJarvisCamera = async (enable?: boolean) => {
    const next = enable !== undefined ? enable : !cameraActive;
    if (!next) {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      setCameraActive(false);
      setScanResultLabel('OPTICAL SENSOR OFFLINE');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 }, audio: false });
      streamRef.current = stream;
      setCameraActive(true);
      setScanResultLabel('OPTICAL TARGETING ACTIVE');
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 80);
    } catch {
      setScanResultLabel('CAMERA PERMISSION DENIED');
    }
  };

  const captureCameraFrameBase64 = (): string | null => {
    if (!cameraActive || !videoRef.current || !canvasRef.current) return null;
    const v = videoRef.current;
    const c = canvasRef.current;
    if (!v.videoWidth || !v.videoHeight) return null;
    c.width = 640;
    c.height = Math.round((v.videoHeight / v.videoWidth) * 640);
    const ctx = c.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(v, 0, 0, c.width, c.height);
    const dataUrl = c.toDataURL('image/jpeg', 0.78);
    return dataUrl.split(',')[1] || null;
  };

  const playJarvisChime = () => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(980, ctx.currentTime + 0.14);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.23);
    } catch {}
  };
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voiceMuted, setVoiceMuted] = useState(false);
  const [liveTranscript, setLiveTranscript] = useState('');
  const recognitionRef = useRef<any>(null);
  const voiceModeRef = useRef(false);

  useEffect(() => {
    voiceModeRef.current = voiceMode;
    if (!voiceMode) {
      try { recognitionRef.current?.stop(); } catch {}
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      setIsListening(false);
      setIsSpeaking(false);
      setLiveTranscript('');
    }
  }, [voiceMode]);

  const cachedModelRef = useRef<string>('gemini-2.5-flash'); void cachedModelRef;
  const ttsAudioPromiseQueueRef = useRef<Array<Promise<ArrayBuffer | null>>>([]);

  const normalizeJapaneseForSpeech = (raw: string): string => {
    return raw
      .replace(/```[\s\S]*?```/g, '')
      .replace(/[*#>`-・■【】「」『』]/g, '')
      .replace(/\n+/g, '、')
      .replace(/\s+/g, ' ')
      .trim();
  };

  const playJarvisTacticalTone = (kind: 'boot' | 'scan' | 'complete' = 'complete') => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!activeAudioCtxRef.current) activeAudioCtxRef.current = new AudioCtx();
      const ctx = activeAudioCtxRef.current;
      if (ctx.state === 'suspended') ctx.resume();
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(kind === 'boot' ? 440 : 580, now);
      osc.frequency.exponentialRampToValueAtTime(kind === 'boot' ? 880 : 920, now + 0.13);
      gain.gain.setValueAtTime(0.035, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.16);
    } catch {}
  };

  const stopAllJarvisAudio = () => {
    ttsGenerationIdRef.current += 1;
    speechQueueRef.current = [];
    ttsAudioPromiseQueueRef.current = [];
    isQueueSpeakingRef.current = false;
    setActiveSpokenText('');
    try {
      activeAudioSourceRef.current?.stop();
      activeAudioSourceRef.current = null;
    } catch {}
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  };

  // ローカルVOICEVOX (50021) / AivisSpeech (10101) が起動していればそちらで人間レベルの音声合成を行う
  const tryLocalNeuralTts = async (exactSubtitleText: string): Promise<ArrayBuffer | null> => {
    const endpoints = [
      { base: 'http://127.0.0.1:50021', speaker: 13 }, // VOICEVOX: 青山龍星（重厚バリトン）
      { base: 'http://127.0.0.1:10101', speaker: 888753760 }, // AivisSpeech
    ];
    for (const ep of endpoints) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 600);
        const qRes = await fetch(
          `${ep.base}/audio_query?text=${encodeURIComponent(exactSubtitleText)}&speaker=${ep.speaker}`,
          { method: 'POST', signal: controller.signal }
        );
        clearTimeout(timer);
        if (!qRes.ok) continue;
        const queryJson = await qRes.json();
        queryJson.speedScale = 1.08;
        queryJson.pitchScale = -0.02;
        const sRes = await fetch(`${ep.base}/synthesis?speaker=${ep.speaker}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(queryJson),
        });
        if (sRes.ok) {
          return await sRes.arrayBuffer();
        }
      } catch {}
    }
    return null;
  };

  const playBrowserNeuralPromise = (exactSubtitleText: string): Promise<void> => {
    return new Promise((resolve) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        resolve();
        return;
      }
      const utter = new SpeechSynthesisUtterance(exactSubtitleText);
      utter.lang = 'ja-JP';
      utter.rate = 1.06;
      utter.pitch = 0.92;
      let voices = window.speechSynthesis.getVoices();
      if (!voices.length) {
        window.speechSynthesis.onvoiceschanged = () => {};
        voices = window.speechSynthesis.getVoices();
      }
      const preferred =
        voices.find((v) => v.lang.includes('ja') && v.name.includes('Keita') && v.name.includes('Natural')) ||
        voices.find((v) => v.lang.includes('ja') && v.name.includes('Keita')) ||
        voices.find((v) => v.lang.includes('ja') && v.name.includes('Natural')) ||
        voices.find((v) => v.lang.includes('ja'));
      if (preferred) utter.voice = preferred;
      utter.onend = () => resolve();
      utter.onerror = () => resolve();
      window.speechSynthesis.speak(utter);
    });
  };

  // 字幕(exactSubtitle)と発話内容を100%同一文字列に固定して再生する
  const speakJarvis = async (exactSubtitle: string) => {
    const cleanExact = normalizeJapaneseForSpeech(exactSubtitle);
    if (!cleanExact || voiceMuted) {
      if (voiceModeRef.current) startJarvisListening();
      return;
    }

    stopAllJarvisAudio();
    const genId = ttsGenerationIdRef.current;
    isQueueSpeakingRef.current = true;
    setIsSpeaking(true);
    setActiveSpokenText(cleanExact);
    playJarvisTacticalTone('boot');
    try { recognitionRef.current?.stop(); } catch {}

    try {
      const localWav = await tryLocalNeuralTts(cleanExact);
      if (genId !== ttsGenerationIdRef.current) return;

      if (localWav) {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        if (!activeAudioCtxRef.current) activeAudioCtxRef.current = new AudioCtx();
        const ctx = activeAudioCtxRef.current;
        if (ctx.state === 'suspended') await ctx.resume();
        const audioBuffer = await ctx.decodeAudioData(localWav.slice(0));
        if (genId !== ttsGenerationIdRef.current) return;

        await new Promise<void>((resolve) => {
          const source = ctx.createBufferSource();
          source.buffer = audioBuffer;
          source.connect(ctx.destination);
          activeAudioSourceRef.current = source;
          source.onended = () => {
            activeAudioSourceRef.current = null;
            resolve();
          };
          source.start(0);
        });
      } else {
        await playBrowserNeuralPromise(cleanExact);
      }
    } catch {
      if (genId === ttsGenerationIdRef.current) {
        await playBrowserNeuralPromise(cleanExact);
      }
    }

    if (genId === ttsGenerationIdRef.current) {
      isQueueSpeakingRef.current = false;
      setIsSpeaking(false);
      if (voiceModeRef.current) {
        setTimeout(() => startJarvisListening(), 120);
      }
    }
  };

  const executeVoiceCommand = (spoken: string): string | null => {
    // 画面遷移やカメラON/OFFの純粋なUI操作のみローカル処理し、それ以外はすべて賢いJARVIS(askUltron)へ直通させる
    if (/カメラ.*(オン|起動|つけ)|光学センサー.*起動/.test(spoken)) {
      toggleJarvisCamera(true);
      return '光学センサーを起動しました。カメラに映した資料や数式を解析できます。';
    }
    if (/カメラ.*(オフ|停止|消して|閉じ)/.test(spoken)) {
      toggleJarvisCamera(false);
      return '光学センサーをスタンバイに戻しました。';
    }
    if (/ハッド.*(閉じ|終了)|全画面.*終了/.test(spoken)) {
      setHudFullscreen(false);
      return 'ホログラムHUDを終了します。';
    }
    return null;
  };

  const startJarvisListening = () => {
    if (typeof window === 'undefined') return;
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      setUltronMessages((prev) => [
        ...prev,
        { role: 'assistant', content: 'お使いのブラウザは音声認識に未対応です。Chrome または Edge でご利用ください。' },
      ]);
      return;
    }
    try { recognitionRef.current?.stop(); } catch {}
    stopAllJarvisAudio();

    const rec = new SpeechRec();
    rec.lang = 'ja-JP';
    rec.interimResults = true;
    rec.continuous = false;

    rec.onstart = () => {
      setIsListening(true);
      setLiveTranscript('');
    };
    rec.onresult = (event: any) => {
      let interim = '';
      let finalStr = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) finalStr += transcript;
        else interim += transcript;
      }
      setLiveTranscript(finalStr || interim);
      if (finalStr.trim()) {
        setIsListening(false);
        setLiveTranscript('');
        const localActionReply = executeVoiceCommand(finalStr);
        if (localActionReply) {
          setUltronMessages((prev) => [
            ...prev,
            { role: 'user', content: `🎙️ ${finalStr.trim()}` },
            { role: 'assistant', content: localActionReply },
          ]);
          speakJarvis(localActionReply);
        } else {
          askUltron(finalStr.trim(), undefined, true);
        }
      }
    };
    rec.onerror = () => {
      setIsListening(false);
    };
    rec.onend = () => {
      setIsListening(false);
    };
    recognitionRef.current = rec;
    rec.start();
  };
  const [ultronInput, setUltronInput] = useState('');
  const [ultronLoading, setUltronLoading] = useState(false);
  const [ultronContext, setUltronContext] = useState<string>('');
  const [ultronMessages, setUltronMessages] = useState<Array<{ role: 'user' | 'assistant'; content: string }>>([
    {
      role: 'assistant',
      content: 'OPEN ULTRON 起動完了。学科・志望校に合わせた編入学習計画、過去問の出題傾向分析、先輩への質問文作成をサポートします。',
    },
  ]);

  const renderJarvisText = (text: string) => {
    const lines = text.split('\n');
    return lines.map((line, i) => {
      const cleaned = line.replace(/^###\s*/, '').replace(/^##\s*/, '').replace(/^#\s*/, '');
      const parts = cleaned.split(/(\*\*[^*]+\*\*)/g);
      return (
        <p key={i} className={line.trim() === '' ? 'h-2' : 'leading-relaxed'}>
          {parts.map((part, j) =>
            part.startsWith('**') && part.endsWith('**') ? (
              <strong key={j} className="font-bold text-cyan-300">{part.slice(2, -2)}</strong>
            ) : (
              <span key={j}>{part}</span>
            )
          )}
        </p>
      );
    });
  };

  const applyJarvisAction = (action: any) => {
    if (!action || typeof action !== 'object') return;
    if (action.type === 'search_posts' && typeof action.query === 'string') {
      setSearchQuery(action.query);
    } else if (action.type === 'filter_pdf') {
      setOnlyWithPdf(Boolean(action.enabled));
    } else if (action.type === 'reset_filter') {
      setOnlyWithPdf(false);
      setSearchQuery('');
    } else if (action.type === 'draft_post') {
      if (typeof setComposerOpen === 'function') setComposerOpen(true);
      if (action.title) setPostTitle(action.title);
      if (action.body) setPostBody(action.body);
      setUltronOpen(false);
    }
  };

  const normalizeVoiceMisrecognitions = (raw: string): string => {
    return raw
      .replace(/^(ジャービス|jarvis|よし|えっと|あの|ねえ|おい)[、,。\s]*/gi, '')
      .replace(/(収入数が|収入数学|変入数学|編入数が)/g, '編入数学')
      .replace(/(編入物理が|変入物理)/g, '編入物理')
      .replace(/(徹底研究|てっていけんきゅう)/g, '徹底研究')
      .replace(/(過去問|かこもん)/g, '過去問')
      .replace(/(東北大|とうほくだい)/g, '東北大学')
      .replace(/(筑波大|つくばだい)/g, '筑波大学')
      .replace(/(電通大|でんつうだい)/g, '電気通信大学')
      .replace(/\s+/g, ' ')
      .trim();
  };

  const cleanSearchPhrase = (raw: string) =>
    normalizeVoiceMisrecognitions(raw)
      .replace(/amazon|アマゾン|youtube|ユーチューブ|wikipedia|ウィキペディア|wiki|動画|サイト|ページ|ホームページ/gi, ' ')
      .replace(/(で|を|の|に|から|まで|開いて|見せて|みて|見て|検索して|調べて|探して|ください|教えて|やって|出して|購入|買いたい|して)/g, ' ')
      .replace(/[、。！!？?「」『』]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

  const resolveSmartExternalUrl = (userQuery: string, aiUrl?: string): { url: string; label: string; embeddable?: boolean } | null => {
    const q = userQuery.trim();
    if (/amazon|アマゾン/i.test(q)) {
      const keyword = cleanSearchPhrase(q) || '大学編入 数学 徹底研究';
      return {
        url: `https://www.amazon.co.jp/s?k=${encodeURIComponent(keyword)}`,
        label: `AMAZON // ${keyword}`,
        embeddable: false,
      };
    }
    if (/youtube|ユーチューブ|動画/i.test(q)) {
      const keyword = cleanSearchPhrase(q) || '大学編入 数学 解説';
      return {
        url: `https://www.youtube.com/results?search_query=${encodeURIComponent(keyword)}`,
        label: `YOUTUBE // ${keyword}`,
        embeddable: false,
      };
    }
    if (/wikipedia|ウィキペディア|wiki/i.test(q)) {
      const keyword = cleanSearchPhrase(q) || '高専';
      return {
        url: `https://ja.wikipedia.org/wiki/${encodeURIComponent(keyword)}`,
        label: `WIKIPEDIA // ${keyword}`,
        embeddable: true,
      };
    }
    if (/東北大/i.test(q) && /サイト|公式|要項|ホームページ|開|見せて/i.test(q)) {
      return {
        url: 'https://www.eng.tohoku.ac.jp/admission/transfer/',
        label: 'TOHOKU UNIV. // TRANSFER PORTAL',
        embeddable: true,
      };
    }
    if (aiUrl && /^https?:\/\//i.test(aiUrl)) {
      return {
        url: aiUrl,
        label: aiUrl.replace(/^https?:\/\//, '').split('/')[0].toUpperCase(),
        embeddable: !/amazon|youtube|google/i.test(aiUrl),
      };
    }
    if (/(サイト|ページ|ホームページ).*(開|見せて)|ググって|検索して/i.test(q)) {
      const keyword = cleanSearchPhrase(q);
      if (keyword) {
        return {
          url: `https://ja.wikipedia.org/wiki/${encodeURIComponent(keyword)}`,
          label: `ARCHIVE // ${keyword}`,
          embeddable: true,
        };
      }
    }
    return null;
  };

  const collectLiveAppContext = () => {
    const lines: string[] = [];
    lines.push(`【ユーザープロフィール】名前: ${session?.nickname || 'サー'} / 学科: ${editDept || '未設定'} / 志望校: ${editTarget || '未設定'}`);

    if (typeof window !== 'undefined') {
      const appKeys = Object.keys(window.localStorage).filter(
        (k) => k.startsWith('hennyu_') && !k.includes('api_key') && !k.includes('session')
      );
      for (const k of appKeys.slice(0, 12)) {
        const val = window.localStorage.getItem(k);
        if (val && val.length > 2 && val.length < 1500) {
          lines.push(`【アプリ保存データ: ${k}】${val}`);
        }
      }
    }

    if (typeof posts !== 'undefined' && Array.isArray(posts) && posts.length > 0) {
      lines.push(`【掲示板アーカイブ全${posts.length}件（最新・関連抜粋）】`);
      posts.slice(0, 25).forEach((p: any) => {
        const snippet = String(p.body || p.content || '').replace(/\s+/g, ' ').slice(0, 90);
        lines.push(
          `- [ID:${p.id}] [${p.category || '一般'}] 「${p.title}」 (投稿者:${p.authorName || '先輩'} / PDF:${p.attachmentPdfName || 'なし'}) 内容:${snippet}`
        );
      });
    } else {
      lines.push('【掲示板アーカイブ】現在0件です。');
    }

    return lines.join('\n');
  };

  // 純粋JavaScriptによる実データ検索（AIの嘘・ハルシネーションを完全排除）
  const searchRealCommunityArchives = (query: string) => {
    if (typeof posts === 'undefined' || !Array.isArray(posts) || posts.length === 0) return [];
    const tokens = cleanSearchPhrase(query)
      .split(/\s+/)
      .filter((t) => t.length >= 2);
    if (tokens.length === 0) return posts.slice(0, 3);

    const scored = posts
      .map((p: any) => {
        const hay = `${p.title || ''} ${p.category || ''} ${p.body || p.content || ''} ${p.attachmentPdfName || ''}`.toLowerCase();
        let score = 0;
        for (const tk of tokens) {
          if (hay.includes(tk.toLowerCase())) score += 1;
        }
        return { post: p, score };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score);

    return scored.slice(0, 4).map((x) => x.post);
  };

  // マルチLLM分散ルーター（OpenRouter(Claude等) / Groq(Llama-3.3-70B) / Gemini を自動分散・無停止切替）
  const queryDistributedBrain = async (systemPrompt: string, userPrompt: string): Promise<string> => {
    const geminiKey = (
      geminiApiKey ||
      (typeof window !== 'undefined' ? window.localStorage.getItem('hennyu_custom_gemini_api_key_v1') || '' : '')
    ).trim();
    const groqKey = (
      typeof window !== 'undefined' ? window.localStorage.getItem('hennyu_groq_api_key_v1') || '' : ''
    ).trim();
    const openRouterKey = (
      typeof window !== 'undefined' ? window.localStorage.getItem('hennyu_openrouter_api_key_v1') || '' : ''
    ).trim();

    // 1. OpenRouter (Claude 3.5 Sonnet / DeepSeek / Llama 3.3 70B 等) が設定されていれば最優先で高精度推論
    if (openRouterKey) {
      try {
        const orRes = await fetch('https://openrouter.ai/api/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${openRouterKey}`,
          },
          body: JSON.stringify({
            model: 'anthropic/claude-3.5-sonnet',
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: userPrompt },
            ],
            temperature: 0.3,
          }),
        });
        if (orRes.ok) {
          const orData = await orRes.json();
          const text = orData?.choices?.[0]?.message?.content;
          if (text) return text;
        }
      } catch {}
    }

    // 2. Groq API (Llama 3.3 70B Versatile - 無料・0.3秒爆速推論)
    if (groqKey) {
      try {
        const gqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${groqKey}`,
          },
          body: JSON.stringify({
            model: 'llama-3.3-70b-versatile',
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: userPrompt },
            ],
            temperature: 0.3,
          }),
        });
        if (gqRes.ok) {
          const gqData = await gqRes.json();
          const text = gqData?.choices?.[0]?.message?.content;
          if (text) return text;
        }
      } catch {}
    }

    // 3. Gemini マルチモデル自動フォールバック
    if (!geminiKey) {
      throw new Error('APIキーが未設定です。右上の設定から Gemini / Groq / OpenRouter のいずれかのキーを入力してください。');
    }

    const candidateModels = ['gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-2.0-flash'];
    let lastErr = '';
    for (const modelName of candidateModels) {
      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-goog-api-key': geminiKey,
            },
            body: JSON.stringify({
              systemInstruction: { parts: [{ text: systemPrompt }] },
              contents: [{ parts: [{ text: userPrompt }] }],
              generationConfig: { temperature: 0.3 },
            }),
          }
        );
        if (res.ok) {
          const data = await res.json();
          const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (text) return text;
        } else {
          lastErr = `HTTP ${res.status}`;
        }
      } catch (e: any) {
        lastErr = e?.message || 'Network error';
      }
    }
    throw new Error(`全AIエンジンが応答しませんでした (${lastErr})`);
  };

  const askUltron = async (promptText?: string, contextText?: string, speakReply = false) => {
    const finalPrompt = normalizeVoiceMisrecognitions((promptText ?? '').trim());
    if (!finalPrompt) return;

    setUltronLoading(true);
    setActiveSpokenText('思考・戦術演算中...');

    try {
      const smartLink = resolveSmartExternalUrl(finalPrompt);
      const isPlanningOrAdvice = /(予定|スケジュール|計画|立て|ロードマップ|勉強法|進め方|対策|教えて|解説|比較|まとめ|どうすれば)/.test(finalPrompt) && !smartLink;
      const matchedPosts = isPlanningOrAdvice ? [] : searchRealCommunityArchives(finalPrompt);

      if (smartLink) {
        try {
          window.open(smartLink.url, '_blank', 'noopener,noreferrer');
        } catch {}
      }

      const userName = session?.nickname || 'サー';
      const liveContext = collectLiveAppContext();
      const cameraBase64 = captureCameraFrameBase64();

      if (isPlanningOrAdvice) {
        // 【モードA: 戦略・スケジュール立案モード】AIに具体的な行動計画（JSON＋発話）を構築させる
        const planSystemPrompt = [
          'あなたは映画アイアンマンのAI執事J.A.R.V.I.S.です。',
          'ユーザーの要望に対して、実践的なスケジュールまたは戦術プランを作成してください。',
          '【絶対ルール】',
          '- 最初の行に、そのまま声に出して読み上げる自然な日本語セリフ（2文以内・60〜90文字・呼びかけは「サー」）を出力してください。',
          '- 架空の過去問正答率や存在しない個人の体験談は書かないでください。',
          '- セリフの直後に必ず以下のJSONブロックを1つだけ出力してください：',
          '```plan',
          '{"title":"今週の戦術スケジュール","summary":"全体の狙いを1文で","steps":[{"label":"DAY 1-2 // 基礎固め","value":"具体的な学習タスク","note":"目標と時間配分"},{"label":"DAY 3-4 // 標準演習","value":"具体的な学習タスク","note":"目標と時間配分"},{"label":"DAY 5-7 // 弱点補強・復習","value":"具体的な学習タスク","note":"目標と時間配分"}],"nextQueries":["次の提案1","次の提案2"]}',
          '```',
          liveContext,
        ].join('\n');

        const rawPlanReply = await queryDistributedBrain(planSystemPrompt, finalPrompt);
        const planMatch = rawPlanReply.match(/```plan\s*([\s\S]*?)```/);
        const speechOnly = normalizeJapaneseForSpeech(rawPlanReply.replace(/```plan[\s\S]*?```/g, '').trim());

        let parsedPlan: any = null;
        if (planMatch) {
          try { parsedPlan = JSON.parse(planMatch[1].trim()); } catch {}
        }

        setHudVisual({
          title: parsedPlan?.title || `TACTICAL PLAN: ${finalPrompt}`,
          subtitle: 'J.A.R.V.I.S. STRATEGIC PLANNER',
          badge: 'ACTION PLAN READY',
          mode: 'roadmap',
          externalUrl: '',
          externalLabel: '',
          highlightFormula: parsedPlan?.summary || '実行可能なステッププランをホログラムに展開しました',
          items: Array.isArray(parsedPlan?.steps) && parsedPlan.steps.length > 0
            ? parsedPlan.steps.map((s: any, idx: number) => ({
                label: s.label || `STEP 0${idx + 1}`,
                value: s.value || '',
                note: s.note || '',
                accent: idx === 0 ? 'cyan' : 'amber',
              }))
            : [{ label: 'PLAN', value: speechOnly, note: '実行準備完了', accent: 'cyan' }],
          followUpPrompts: Array.isArray(parsedPlan?.nextQueries) && parsedPlan.nextQueries.length > 0
            ? parsedPlan.nextQueries
            : ['編入数学の優先単元を教えて', '過去問PDFがある投稿を探して'],
        } as any);

        setActiveSpokenText(speechOnly);
        if (speakReply || voiceModeRef.current) {
          await speakJarvis(speechOnly);
        } else {
          setActiveSpokenText(speechOnly);
        }
      } else {
        // 【モードB: 実データ検索・外部ポータル直結モード（嘘ゼロ）】
        const realItems = matchedPosts.map((p: any, idx: number) => ({
          label: `実データ #${idx + 1} // ${p.category || '投稿'}`,
          value: String(p.title || '無題'),
          note: `投稿者: ${p.authorName || '先輩'} / PDF: ${p.attachmentPdfName || 'なし'} — ${String(p.body || p.content || '').replace(/\s+/g, ' ').slice(0, 65)}`,
          accent: idx === 0 ? 'cyan' : 'amber',
        }));

        setHudVisual({
          title: smartLink ? `ACTION: ${smartLink.label}` : `ARCHIVE SEARCH: ${cleanSearchPhrase(finalPrompt) || finalPrompt}`,
          subtitle: `REAL DATABASE MATCH: ${matchedPosts.length} RECORDS`,
          badge: matchedPosts.length > 0 ? 'VERIFIED ARCHIVE' : 'EXTERNAL / DIRECT',
          mode: smartLink ? 'web_portal' : 'comparison',
          externalUrl: smartLink?.url || '',
          externalLabel: smartLink?.label || '',
          highlightFormula:
            matchedPosts.length > 0
              ? `コミュニティ内実データ ${matchedPosts.length} 件を抽出完了`
              : smartLink
              ? `${smartLink.label} を起動しました`
              : 'コミュニティ内に該当投稿は0件です',
          items:
            realItems.length > 0
              ? realItems
              : [
                  {
                    label: smartLink ? 'PORTAL LAUNCHED' : 'DATABASE STATUS',
                    value: smartLink ? `${smartLink.url} へ接続完了` : '該当する先輩投稿・PDFは0件です',
                    note: smartLink ? '別タブが開かない場合は右上の「別タブで開く」を押してください。' : '別のキーワードで検索するか、計画立案を指示してください。',
                    accent: 'cyan',
                  },
                ],
          followUpPrompts: [
            matchedPosts[0] ? `「${matchedPosts[0].title}」の要点を教えて` : '今週の勉強スケジュールを立てて',
            '過去問PDFがある投稿を探して',
          ],
        } as any);

        const factSummary = [
          `ユーザー名: ${userName}`,
          smartLink ? `実行済み外部アクション: ${smartLink.label} を起動済み` : '外部サイト起動: なし',
          `コミュニティ実投稿ヒット数: ${matchedPosts.length}件`,
          ...matchedPosts.map((p: any) => `- タイトル「${p.title}」(PDF:${p.attachmentPdfName || 'なし'})`),
          cameraBase64 ? '光学カメラ映像取得済み' : '',
          contextText ? `追加参照テキスト: ${contextText.slice(0, 500)}` : '',
        ].join('\n');

        const searchSystemPrompt = [
          'あなたは映画アイアンマンのAI執事J.A.R.V.I.S.です。',
          '以下の【確定事実】だけを元に、ユーザーへ報告する日本語のセリフを2文以内（60〜90文字）で出力してください。',
          '【厳守ルール】',
          '- 確定事実に書かれていない数値や評価を絶対に捏造しないでください。',
          '- JSONや記号は一切出力せず、声に出して読み上げる日本語のセリフだけを返してください。',
          '- 呼びかけは「サー」とし、冷静で知的な執事口調にしてください。',
        ].join('\n');

        const rawReply = await queryDistributedBrain(
          searchSystemPrompt,
          `【ユーザーの指示】${finalPrompt}\n\n【確定事実】\n${factSummary}`
        );

        const exactSpeechAndSubtitle = normalizeJapaneseForSpeech(rawReply);
        setActiveSpokenText(exactSpeechAndSubtitle);
        if (speakReply || voiceModeRef.current) {
          await speakJarvis(exactSpeechAndSubtitle);
        } else {
          setActiveSpokenText(exactSpeechAndSubtitle);
        }
      }
    } catch (err: any) {
      const msg = err?.message || 'システムエラーが発生しました。';
      setActiveSpokenText(msg);
      if (speakReply || voiceModeRef.current) {
        await speakJarvis(msg);
      }
    } finally {
      setUltronLoading(false);
    }
  };

  const [selectedCategory, setSelectedCategory] = useState<'all' | 'saved' | 'mine' | CommunityCategory>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'popular'>('newest');
  const [searchQuery, setSearchQuery] = useState('');
  const [composerOpen, setComposerOpen] = useState(false);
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
      if (onlyWithPdf && !post.attachmentPdfUrl) return false; if (!query) return true;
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
  }, [posts, searchQuery, selectedCategory, sortBy, savedIds, onlyWithPdf, session]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: posts.length };
    for (const category of COMMUNITY_CATEGORIES) counts[category.id] = 0;
    for (const post of posts) counts[post.category] = (counts[post.category] || 0) + 1;
    return counts;
  }, [posts]);

  const saveProfile = () => {
    const updated: SchoolSession = {
      ...session,
      nickname: editNickname.trim() || 'サー',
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

  const cardClass = isDark ? 'rounded-2xl bg-slate-900/95 text-slate-100 shadow-lg shadow-black/30 ring-1 ring-slate-800' : 'rounded-2xl bg-white shadow-sm shadow-slate-900/[0.04] ring-1 ring-slate-900/[0.06]';
  const composerInputClass = isDark ? `w-full rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-base text-slate-100 placeholder:text-slate-400 sm:text-sm ${focusRing}` : `w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-base text-slate-900 placeholder:text-slate-400 sm:text-sm ${focusRing}`;

  return (
    <div
      style={{ fontFamily: FONT_FAMILY }}
      className={isDark ? 'dark-theme min-h-screen bg-slate-950 text-slate-100 transition-colors duration-300' : `min-h-screen bg-gradient-to-b from-slate-200/70 via-slate-50 to-slate-50 transition-colors duration-300 ${baseTextClass}`}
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
          <button type="button" onClick={() => {
                  setUltronOpen(true);
                  setHudFullscreen(true);
                  setVoiceMode(true);
                  playJarvisChime();
                  startJarvisListening();
                }} className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-500/25 to-indigo-500/25 px-3 text-xs font-bold text-cyan-200 ring-1 ring-cyan-400/40 transition hover:from-cyan-500/35 hover:to-indigo-500/35"><Bot size={15} className="text-cyan-300" /><span>ULTRON</span></button>
          <button type="button" onClick={cycleThemePref} className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-white/10 px-3 text-xs font-semibold text-slate-100 ring-1 ring-white/15 transition hover:bg-white/20">{isDark ? <Moon size={15} className="text-cyan-300" /> : <Sun size={15} className="text-amber-300" />}<span className="hidden sm:inline">{themePref === 'auto' ? (isDark ? '夜・自動' : '昼・自動') : isDark ? 'ダーク' : 'ライト'}</span></button>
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
        <aside className="space-y-3 lg:sticky lg:top-24 lg:self-start">
          <section className={`${cardClass} p-4`}>
            <p className="text-xs font-semibold tracking-wide text-slate-500">参加メンバー</p>
            <p className="mt-1.5 flex items-end gap-1.5">
              <Users size={18} className="mb-1.5 text-indigo-600" />
              <span className={`text-3xl font-bold leading-none ${isDark ? 'text-white' : 'text-slate-900'}`}>{memberCount}</span>
              <span className="mb-0.5 text-sm text-slate-500">人</span>
            </p>
            <p className="mt-2.5 text-xs leading-6 text-slate-500">同じ学校ドメインの登録者だけがこのルームを閲覧できます。</p>
          </section>

          <section className={`${cardClass} p-3`}>
            <p className="px-2 pb-2 text-xs font-semibold tracking-wide text-slate-500">カテゴリ</p>
            <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 lg:mx-0 lg:block lg:space-y-1 lg:overflow-visible lg:px-0">
              <CategoryButton isDark={isDark} active={selectedCategory === 'all'} label="すべて" count={categoryCounts.all} onClick={() => setSelectedCategory('all')} />
              <CategoryButton isDark={isDark} active={selectedCategory === 'saved'} label="保存済み" count={savedIds.length} icon={<Bookmark size={15} />} onClick={() => setSelectedCategory('saved')} />
              <CategoryButton isDark={isDark} active={selectedCategory === 'mine'} label="自分の投稿" count={posts.filter(p => isMyContent(p.userId, p.authorNickname, session, Boolean(p.isSeed || p.id.startsWith('seed_')))).length} onClick={() => setSelectedCategory('mine')} />
              {COMMUNITY_CATEGORIES.map((category) => {
                const Icon = CATEGORY_ICONS[category.id];
                return (
                  <CategoryButton isDark={isDark} key={category.id}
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

        <main className="min-w-0 space-y-3">
          {editingProfile && (
            <section className={`${cardClass} p-4 ring-indigo-500/30`}>
              <div className="grid gap-3 sm:grid-cols-3">
                <Field isDark={isDark} label="表示名" value={editNickname} onChange={setEditNickname} />
                <Field isDark={isDark} label="学科・学年" value={editDept} onChange={setEditDept} />
                <Field isDark={isDark} label="志望校" value={editTarget} onChange={setEditTarget} />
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
              <div className="flex flex-wrap items-center gap-2"><button type="button" onClick={() => setOnlyWithPdf(v => !v)} className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold ring-1 transition ${onlyWithPdf ? 'bg-rose-600 text-white ring-rose-600' : isDark ? 'bg-slate-800 text-slate-300 ring-slate-700' : 'bg-slate-50 text-slate-600 ring-slate-200'}`}><FileText size={13} />PDFあり</button><div className={`flex rounded-xl p-1 ring-1 ${isDark ? 'bg-slate-800 ring-slate-700' : 'bg-slate-100 ring-slate-200'}`}>
                <SortButton isDark={isDark} active={sortBy === 'newest'} onClick={() => setSortBy('newest')} icon={<Clock3 size={14} />} label="新着" />
                <SortButton isDark={isDark} active={sortBy === 'popular'} onClick={() => setSortBy('popular')} icon={<Flame size={14} />} label="人気" /></div></div>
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
                        : isDark ? 'bg-slate-800 text-slate-200 ring-1 ring-slate-700 hover:bg-slate-700' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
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
                rows={3}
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
                <article key={post.id} className={`${cardClass} p-4`}>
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
                  <h3 className={`mt-3.5 text-[1.05rem] font-bold leading-[1.7] tracking-[0.02em] sm:text-lg ${isDark ? 'text-white' : 'text-slate-900'}`}>{post.title}</h3>
                  <p className={`mt-2 whitespace-pre-wrap text-[0.9375rem] leading-[1.9] tracking-[0.02em] ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>{post.body}</p>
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
                      <p className={`truncate font-semibold ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>{post.authorNickname}</p>
                      <p className="truncate">
                        {post.authorBadge}
                        <span className="mx-1.5 text-slate-300">/</span>
                        {formatRelativeTime(post.createdAt)}
                      </p>
                    </div>
                    <div className="flex shrink-0 gap-2"><button type="button" onClick={() => { setUltronOpen(true); askUltron(`この投稿「${post.title}」の学習ポイントと対策アプローチを教えてください。`, `タイトル: ${post.title}\n本文: ${post.body}\n添付PDF: ${post.attachmentPdfName || "なし"}`); }} className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold transition ${isDark ? 'bg-cyan-950/80 text-cyan-300 ring-1 ring-cyan-700/60 hover:bg-cyan-900/80' : 'bg-cyan-50 text-cyan-700 ring-1 ring-cyan-200 hover:bg-cyan-100'}`}><Bot size={13} />AI解説</button><button type="button" onClick={() => toggleSavePost(post.id)} className={`inline-flex items-center gap-1 rounded-full px-3 py-2 text-xs font-semibold transition ${savedIds.includes(post.id) ? 'bg-amber-500/20 text-amber-400 ring-1 ring-amber-400/40' : isDark ? 'bg-slate-800 text-slate-300 hover:bg-slate-700' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}><Bookmark size={13} />{savedIds.includes(post.id) ? '保存済' : '保存'}</button>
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

        <aside className="hidden space-y-3 xl:sticky xl:top-24 xl:block xl:self-start">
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

      {ultronOpen && (
        <div className={`fixed inset-0 z-50 flex ${hudFullscreen ? 'items-center justify-center bg-[#020813] p-0' : 'items-end justify-end bg-black/60 p-0 backdrop-blur-xs sm:p-4'}`}>
          {hudFullscreen ? (
            <div className="relative flex h-screen w-screen flex-col justify-between overflow-hidden bg-[radial-gradient(circle_at_center,#071e36_0%,#020813_72%)] p-5 text-cyan-100 select-none">
              <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(34,211,238,0.06)_1px,transparent_1px),linear-gradient(to_bottom,rgba(34,211,238,0.06)_1px,transparent_1px)] bg-[size:44px_44px]" />

              <div className="relative z-10 flex items-center justify-between border-b border-cyan-500/25 pb-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full border border-cyan-400/70 bg-cyan-500/10 shadow-[0_0_18px_rgba(34,211,238,0.45)]">
                    <Bot size={20} className="text-cyan-300" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm font-black tracking-[0.25em] text-cyan-300">J.A.R.V.I.S. // OPEN ULTRON</span>
                      <span className="rounded border border-cyan-400/40 bg-cyan-500/10 px-1.5 py-0.5 font-mono text-[10px] text-cyan-300">HYBRID MK-VIII</span>
                    </div>
                    <p className="font-mono text-[11px] text-cyan-400/80">
                      {isSpeaking ? 'AUDIO OUTPUT STREAMING...' : isListening ? 'ACOUSTIC SENSOR LISTENING...' : ultronLoading ? 'NEURAL CORE COMPUTING...' : 'SYSTEM ONLINE // READY FOR VOICE COMMAND'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const order: Array<'Charon' | 'Fenrir' | 'Orus'> = ['Charon', 'Fenrir', 'Orus'];
                      const next = order[(order.indexOf(jarvisVoiceName) + 1) % order.length];
                      setJarvisVoiceName(next);
                      playJarvisChime();
                    }}
                    title="JARVISの声質を切り替え（Charon: 執事低音 / Fenrir: 重厚 / Orus: クール）"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/50 bg-amber-950/50 px-3 py-1.5 font-mono text-xs font-bold text-amber-200 transition hover:bg-amber-900/60"
                  >
                    <span>VOICE: {jarvisVoiceName.toUpperCase()}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleJarvisCamera()}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-xs font-bold transition ${
                      cameraActive
                        ? 'border-cyan-300 bg-cyan-400 text-slate-950 shadow-[0_0_16px_rgba(34,211,238,0.65)]'
                        : 'border-cyan-500/40 bg-cyan-950/60 text-cyan-200 hover:bg-cyan-900/60'
                    }`}
                  >
                    <Camera size={14} />
                    <span>{cameraActive ? 'OPTICAL ON' : 'CAMERA'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const next = !voiceMode;
                      setVoiceMode(next);
                      if (next) {
                        playJarvisChime();
                        startJarvisListening();
                      } else {
                        try { recognitionRef.current?.stop(); } catch {}
                        stopAllJarvisAudio();
                      }
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-xs font-bold transition ${
                      voiceMode
                        ? 'border-emerald-300 bg-emerald-400 text-slate-950 shadow-[0_0_16px_rgba(52,211,153,0.55)]'
                        : 'border-cyan-500/40 bg-cyan-950/60 text-cyan-200 hover:bg-cyan-900/60'
                    }`}
                  >
                    <Radio size={14} className={voiceMode ? 'animate-pulse' : ''} />
                    <span>{voiceMode ? 'VOICE LINK ON' : 'VOICE LINK'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setHudFullscreen(false)}
                    className="inline-flex items-center gap-1 rounded-lg border border-cyan-500/40 bg-cyan-950/60 px-3 py-1.5 font-mono text-xs font-bold text-cyan-200 hover:bg-cyan-900/60"
                  >
                    <Minimize2 size={14} />
                    <span>EXIT HUD</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setVoiceMode(false);
                      setHudFullscreen(false);
                      toggleJarvisCamera(false);
                      stopAllJarvisAudio();
                      setUltronOpen(false);
                    }}
                    className="rounded-lg border border-rose-500/40 bg-rose-950/50 p-1.5 text-rose-300 hover:bg-rose-900/60"
                  >
                    <X size={16} />
                  </button>
                </div>
              </div>

              <div className="relative z-10 grid flex-1 grid-cols-1 items-center gap-6 py-4 lg:grid-cols-12">
                <div className="flex flex-col gap-3 lg:col-span-4">
                  <div className="relative overflow-hidden rounded-2xl border border-cyan-400/40 bg-slate-950/85 p-3 shadow-[0_0_25px_rgba(6,182,212,0.18)]">
                    <div className="mb-2 flex items-center justify-between font-mono text-[11px] text-cyan-300">
                      <span className="flex items-center gap-1.5">
                        <Scan size={13} className="text-cyan-400" />
                        OPTICAL VISION FEED
                      </span>
                      <span className="text-cyan-400/80">{cameraActive ? 'LIVE 640x480' : 'STANDBY'}</span>
                    </div>

                    <div className="relative flex h-60 w-full items-center justify-center overflow-hidden rounded-xl border border-cyan-500/30 bg-[#030d1c]">
                      <video
                        ref={videoRef}
                        playsInline
                        muted
                        className={`h-full w-full object-cover ${cameraActive ? 'block' : 'hidden'}`}
                      />
                      <canvas ref={canvasRef} className="hidden" />
                      {cameraActive ? (
                        <div className="pointer-events-none absolute inset-0">
                          <div className="absolute top-3 left-3 h-5 w-5 border-t-2 border-l-2 border-cyan-300" />
                          <div className="absolute top-3 right-3 h-5 w-5 border-t-2 border-r-2 border-cyan-300" />
                          <div className="absolute bottom-3 left-3 h-5 w-5 border-b-2 border-l-2 border-cyan-300" />
                          <div className="absolute bottom-3 right-3 h-5 w-5 border-b-2 border-r-2 border-cyan-300" />
                          <div className="animate-jarvis-scan absolute inset-x-4 h-0.5 bg-cyan-300/85 shadow-[0_0_12px_#22d3ee]" />
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => toggleJarvisCamera(true)}
                          className="flex flex-col items-center gap-2 text-cyan-400/75 transition hover:text-cyan-200"
                        >
                          <Camera size={36} />
                          <span className="font-mono text-xs tracking-wider">ACTIVATE OPTICAL SENSOR</span>
                        </button>
                      )}
                    </div>

                    <div className="mt-2 flex items-center justify-between font-mono text-[10px] text-cyan-300/85">
                      <span>STATUS: {scanResultLabel}</span>
                      <span>GEMINI VISION</span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col items-center justify-center lg:col-span-4">
                  <button
                    type="button"
                    onClick={() => {
                      playJarvisChime();
                      if (!voiceMode) setVoiceMode(true);
                      if (isSpeaking) {
                        stopAllJarvisAudio();
                        startJarvisListening();
                      } else if (isListening) {
                        try { recognitionRef.current?.stop(); } catch {}
                      } else {
                        startJarvisListening();
                      }
                    }}
                    className="group relative flex h-72 w-72 items-center justify-center rounded-full focus:outline-none"
                    title="タップして話しかける / 割り込み"
                  >
                    <div className={`animate-jarvis-slow absolute inset-0 rounded-full border-2 border-dashed ${isListening ? 'border-rose-400/85' : isSpeaking ? 'border-emerald-400/85' : 'border-cyan-400/55'}`} />
                    <div className={`animate-jarvis-rev absolute inset-4 rounded-full border border-cyan-300/45 border-t-cyan-300 border-b-cyan-300 ${ultronLoading ? 'animate-jarvis-fast' : ''}`} />
                    <div className="absolute inset-9 rounded-full border border-cyan-500/35 bg-cyan-500/5 shadow-[inset_0_0_40px_rgba(34,211,238,0.28)]" />
                    <div
                      className={`relative flex h-40 w-40 flex-col items-center justify-center rounded-full border-2 transition-all duration-300 ${
                        isListening
                          ? 'scale-105 border-rose-400 bg-rose-500/20 shadow-[0_0_60px_rgba(244,63,94,0.7)]'
                          : isSpeaking
                          ? 'scale-105 border-emerald-400 bg-emerald-500/20 shadow-[0_0_60px_rgba(52,211,153,0.7)]'
                          : ultronLoading
                          ? 'border-amber-300 bg-amber-400/20 shadow-[0_0_55px_rgba(251,191,36,0.6)]'
                          : 'border-cyan-300 bg-cyan-400/15 shadow-[0_0_55px_rgba(34,211,238,0.5)] group-hover:scale-105'
                      }`}
                    >
                      <Bot size={46} className={isListening ? 'text-rose-200' : isSpeaking ? 'text-emerald-200' : 'text-cyan-200'} />
                      <span className="mt-2 font-mono text-[11px] font-bold tracking-[0.22em] text-cyan-100">
                        {isListening ? 'LISTENING' : isSpeaking ? 'SPEAKING' : ultronLoading ? 'THINKING' : 'J.A.R.V.I.S.'}
                      </span>
                      {(isSpeaking || isListening) && (
                        <div className="mt-2 flex h-4 items-end gap-1">
                          <span className="animate-eq-1 h-4 w-1 rounded-full bg-cyan-300" />
                          <span className="animate-eq-2 h-4 w-1 rounded-full bg-emerald-300" />
                          <span className="animate-eq-3 h-4 w-1 rounded-full bg-cyan-200" />
                          <span className="animate-eq-4 h-4 w-1 rounded-full bg-emerald-300" />
                          <span className="animate-eq-2 h-4 w-1 rounded-full bg-cyan-300" />
                        </div>
                      )}
                    </div>
                  </button>

                  <div className="mt-6 min-h-[3.5rem] max-w-md px-4 text-center">
                    {liveTranscript ? (
                      <p className="font-mono text-sm text-rose-300 drop-shadow-[0_0_8px_rgba(244,63,94,0.65)]">
                        &gt; {liveTranscript}
                      </p>
                    ) : (
                      <p className="text-sm font-medium leading-relaxed text-cyan-100/90 drop-shadow-[0_0_12px_rgba(34,211,238,0.45)]">
                        {ultronMessages[ultronMessages.length - 1]?.content || 'コアをタップして話しかけてください、あきさん！'}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-col gap-3 lg:col-span-4">
                  {hudVisual ? (
                    <div key={hudVisual.title + hudVisual.mode + (hudVisual.externalUrl || '')} className="animate-hud-reveal max-h-[70vh] overflow-y-auto rounded-2xl border border-cyan-300/75 bg-slate-950/92 p-4 font-mono shadow-[0_0_45px_rgba(34,211,238,0.32)]">
                      <div className="mb-3 flex items-start justify-between border-b border-cyan-400/30 pb-2.5">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="rounded bg-cyan-400/20 px-1.5 py-0.5 text-[9px] font-bold tracking-widest text-cyan-300">
                              {hudVisual.badge || hudVisual.mode.toUpperCase()}
                            </span>
                            <span className="text-[10px] text-cyan-400/80">{hudVisual.subtitle}</span>
                          </div>
                          <h3 className="mt-1 text-base font-black tracking-tight text-cyan-50">{hudVisual.title}</h3>
                        </div>
                        <button
                          type="button"
                          onClick={() => setHudVisual(null)}
                          className="rounded border border-cyan-500/40 px-2 py-0.5 text-[10px] text-cyan-300 hover:bg-cyan-900/50"
                        >
                          CLEAR
                        </button>
                      </div>

                      {/* 外部サイト起動＆ライブWebプレビュー（iframe対応サイトはHUD内に直接表示） */}
                      {hudVisual.externalUrl && (
                        <div className="mb-3 overflow-hidden rounded-xl border border-emerald-400/60 bg-slate-900/90 shadow-[0_0_20px_rgba(52,211,153,0.2)]">
                          <div className="flex items-center justify-between gap-2 bg-gradient-to-r from-emerald-950/80 via-cyan-950/80 to-emerald-950/80 px-3 py-2">
                            <div className="min-w-0">
                              <div className="text-[10px] font-bold text-emerald-300">
                                {hudVisual.autoOpened ? '✓ EXTERNAL PORTAL LAUNCHED' : 'EXTERNAL PORTAL READY'}
                              </div>
                              <div className="truncate text-xs font-bold text-white">{hudVisual.externalLabel}</div>
                            </div>
                            <a
                              href={hudVisual.externalUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="shrink-0 rounded-lg bg-emerald-400 px-3 py-1.5 text-xs font-black text-slate-950 shadow-[0_0_12px_rgba(52,211,153,0.6)] transition hover:bg-emerald-300"
                            >
                              別タブで開く ↗
                            </a>
                          </div>
                          {!/amazon\.co\.jp|youtube\.com|google\.com/i.test(hudVisual.externalUrl) && (
                            <div className="relative h-56 w-full border-t border-emerald-400/30 bg-white">
                              <iframe
                                src={hudVisual.externalUrl}
                                title={hudVisual.externalLabel || 'External Preview'}
                                className="h-full w-full border-0"
                                sandbox="allow-same-origin allow-scripts allow-popups"
                              />
                            </div>
                          )}
                        </div>
                      )}

                      {/* FORMULA MODE: ホログラム数式ボード */}
                      {hudVisual.highlightFormula && (
                        <div className={`mb-3 rounded-xl border px-3 py-2.5 text-center font-bold shadow-[inset_0_0_18px_rgba(34,211,238,0.18)] ${
                          hudVisual.mode === 'formula'
                            ? 'border-cyan-300 bg-cyan-500/15 text-sm text-cyan-100'
                            : 'border-amber-400/50 bg-amber-500/10 text-xs text-amber-200'
                        }`}>
                          {hudVisual.mode === 'formula' ? `[ EQUATION ] ${hudVisual.highlightFormula}` : `⚡ ${hudVisual.highlightFormula}`}
                        </div>
                      )}

                      {/* COMPARISON MODE: 左右2カラム比較カード */}
                      {hudVisual.mode === 'comparison' ? (
                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                          {hudVisual.items.map((item, i) => (
                            <div
                              key={i}
                              style={{ animationDelay: `${i * 90}ms` }}
                              className={`animate-hud-item flex flex-col justify-between rounded-xl border p-3 text-xs ${
                                i % 2 === 0
                                  ? 'border-cyan-400/45 bg-cyan-950/40'
                                  : 'border-amber-400/45 bg-amber-950/25'
                              }`}
                            >
                              <div>
                                <div className="text-[10px] font-bold tracking-wider text-cyan-300">{item.label}</div>
                                <div className="mt-1 text-sm font-black text-white">{item.value}</div>
                              </div>
                              {item.note && (
                                <p className="mt-2 border-t border-white/10 pt-1.5 text-[11px] leading-snug text-cyan-100/80">
                                  {item.note}
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      ) : (
                        /* ROADMAP / WEB_PORTAL / FORMULA: ステップノード＋ビジュアル図 */
                        <div className="relative space-y-2.5 pl-4 before:absolute before:top-2 before:bottom-2 before:left-1.5 before:w-0.5 before:bg-gradient-to-b before:from-cyan-400 before:via-amber-400 before:to-emerald-400">
                          {hudVisual.items.map((item, i) => (
                            <div
                              key={i}
                              style={{ animationDelay: `${i * 90}ms` }}
                              className="animate-hud-item relative rounded-xl border border-cyan-500/25 bg-cyan-950/35 p-2.5 text-xs"
                            >
                              <span className="absolute top-3.5 -left-[13px] h-2.5 w-2.5 rounded-full border-2 border-slate-950 bg-cyan-300 shadow-[0_0_8px_#22d3ee]" />
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[10px] font-bold tracking-wider text-cyan-400">
                                  0{i + 1} // {item.label}
                                </span>
                                <span className="rounded bg-slate-900/90 px-2 py-0.5 font-bold text-amber-300">{item.value}</span>
                              </div>
                              {item.note && (
                                <p className="mt-1.5 text-[11px] leading-snug text-cyan-100/80">{item.note}</p>
                              )}
                            </div>
                          ))}
                        </div>
                      )}

                      {hudVisual.followUpPrompts && hudVisual.followUpPrompts.length > 0 && (
                        <div className="mt-3 border-t border-cyan-500/25 pt-2.5">
                          <div className="mb-1.5 text-[10px] font-bold tracking-wider text-cyan-400">NEXT TACTICAL QUERIES</div>
                          <div className="flex flex-wrap gap-1.5">
                            {hudVisual.followUpPrompts.map((fp, idx) => (
                              <button
                                key={idx}
                                type="button"
                                onClick={() => askUltron(fp, undefined, true)}
                                className="rounded-lg border border-cyan-400/40 bg-cyan-500/10 px-2.5 py-1 text-left text-[11px] text-cyan-100 transition hover:border-cyan-300 hover:bg-cyan-500/25"
                              >
                                ▶ {fp}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {hudVisual.matchedPosts && hudVisual.matchedPosts.length > 0 && (
                        <div className="mt-3 border-t border-cyan-500/25 pt-2.5">
                          <div className="mb-1.5 text-[10px] font-bold text-emerald-300">LINKED ARCHIVES</div>
                          <div className="space-y-1.5">
                            {hudVisual.matchedPosts.map((mp) => (
                              <button
                                key={mp.id}
                                type="button"
                                onClick={() => {
                                  applyJarvisAction({ type: 'search_posts', query: mp.title });
                                  setHudFullscreen(false);
                                }}
                                className="flex w-full items-center justify-between rounded-lg border border-emerald-400/35 bg-emerald-950/30 px-2.5 py-1.5 text-left text-[11px] text-emerald-100 transition hover:bg-emerald-900/50"
                              >
                                <span className="truncate pr-2">[{mp.category}] {mp.title}</span>
                                <span className="shrink-0 text-[10px] text-emerald-300">{mp.pdf ? 'PDF' : 'OPEN'}</span>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-cyan-400/40 bg-slate-950/85 p-4 font-mono shadow-[0_0_25px_rgba(6,182,212,0.18)]">
                      <div className="mb-3 flex items-center justify-between border-b border-cyan-500/20 pb-2 text-xs text-cyan-300">
                        <span>OPERATOR TELEMETRY</span>
                        <span className="text-emerald-400">ONLINE</span>
                      </div>
                      <div className="space-y-3 text-xs">
                        <div className="flex justify-between">
                          <span className="text-cyan-400/70">USER</span>
                          <span className="font-bold text-cyan-100">{session?.nickname || 'MAIZURU STUDENT'}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-cyan-400/70">DEPARTMENT</span>
                          <span className="text-cyan-100">{editDept || '5S / ENGINEERING'}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-cyan-400/70">TARGET UNIV</span>
                          <span className="font-bold text-amber-300">{editTarget || 'TOHOKU UNIV.'}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-cyan-400/70">DATABASE</span>
                          <span className="text-cyan-200">1,650+ ARCHIVES</span>
                        </div>
                      </div>

                      <div className="mt-4 border-t border-cyan-500/20 pt-3">
                        <div className="mb-1.5 flex justify-between text-[10px] text-cyan-300/80">
                          <span>NEURAL LINK ACTIVITY</span>
                          <span>{isListening || isSpeaking ? 'ACTIVE' : 'STANDBY'}</span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-cyan-950">
                          <div className={`h-full rounded-full bg-cyan-400 transition-all duration-500 ${isListening || isSpeaking || ultronLoading ? 'w-11/12 animate-pulse' : 'w-2/3'}`} />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="relative z-10 flex items-center justify-between border-t border-cyan-500/25 pt-2.5 font-mono text-[11px] text-cyan-400/80">
                <span>MAIZURU KOSEN // HENNYU TACTICAL INTERFACE</span>
                <span>TAP CORE TO SPEAK OR INTERRUPT</span>
              </div>
            </div>
          ) : (
            <div className={`flex flex-col overflow-hidden transition-all duration-300 ${hudFullscreen ? 'h-screen w-screen rounded-none bg-slate-950 text-slate-100' : `h-[85vh] w-full rounded-t-2xl sm:h-[660px] sm:max-w-md sm:rounded-2xl ${isDark ? 'bg-slate-900 text-slate-100 ring-1 ring-slate-700' : 'bg-white text-slate-900 ring-1 ring-slate-200'} shadow-2xl`}>`}>
            <div className="flex items-center justify-between bg-gradient-to-r from-slate-950 via-indigo-950 to-cyan-950 px-4 py-3 text-white">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-cyan-500/20 ring-1 ring-cyan-400/40">
                  <Bot size={18} className="text-cyan-300" />
                </div>
                <div>
                  <p className="text-sm font-bold tracking-wide">OPEN ULTRON</p>
                  <p className="text-[11px] text-cyan-200/80">
                    {isListening ? '● 音声を聴取中...' : isSpeaking ? '● 音声応答中...' : voiceMode ? '● 音声対話スタンバイ' : '高専編入パーソナルAIエージェント'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setKeyDraft(geminiApiKey);
                    setKeyPanelOpen(!keyPanelOpen);
                  }}
                  className={`inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-bold transition ${
                    geminiApiKey
                      ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/40'
                      : 'bg-amber-500/20 text-amber-200 ring-1 ring-amber-400/40'
                  }`}
                  title="hennyu-v2 共通 AI APIキー設定"
                >
                  <KeyRound size={13} />
                  <span>{geminiApiKey ? 'API有効' : 'キー設定'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => toggleJarvisCamera()}
                  className={`inline-flex shrink-0 whitespace-nowrap items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-bold transition ${
                    cameraActive
                      ? 'bg-cyan-500 text-slate-950 shadow-lg shadow-cyan-500/40'
                      : 'bg-white/10 text-cyan-200 hover:bg-white/20'
                  }`}
                  title="カメラ視覚認識ON/OFF"
                >
                  <Camera size={13} />
                  <span>{cameraActive ? '視覚ON' : 'カメラ'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const nextFull = !hudFullscreen;
                    setHudFullscreen(nextFull);
                    if (nextFull && !voiceMode) {
                      setVoiceMode(true);
                      playJarvisChime();
                      startJarvisListening();
                    }
                  }}
                  className={`inline-flex shrink-0 whitespace-nowrap items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-bold transition ${
                    hudFullscreen ? 'bg-indigo-500 text-white' : 'bg-white/10 text-cyan-200 hover:bg-white/20'
                  }`}
                  title="全画面JARVIS HUD切替"
                >
                  {hudFullscreen ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
                  <span>HUD</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const next = !voiceMode;
                    setVoiceMode(next);
                    if (next) startJarvisListening();
                  }}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
                    voiceMode
                      ? 'bg-cyan-500 text-slate-950 shadow-lg shadow-cyan-500/40'
                      : 'bg-white/10 text-cyan-200 hover:bg-white/20'
                  }`}
                  title="音声対話モード切替"
                >
                  <Radio size={14} className={voiceMode ? 'animate-pulse' : ''} />
                  <span>{voiceMode ? '対話ON' : '音声対話'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!voiceMuted && typeof window !== 'undefined' && 'speechSynthesis' in window) {
                      window.speechSynthesis.cancel();
                    }
                    setVoiceMuted(!voiceMuted);
                  }}
                  className="rounded-lg p-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white"
                  title={voiceMuted ? '音声ミュート解除' : '音声ミュート'}
                >
                  {voiceMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setVoiceMode(false);
                    setHudFullscreen(false);
                    toggleJarvisCamera(false);
                    setUltronOpen(false);
                  }}
                className="rounded-lg p-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white"
              >
                <X size={18} />
                </button>
              </div>
            </div>

            {keyPanelOpen && (
              <div className="border-b border-emerald-500/30 bg-slate-950/95 px-4 py-3 text-xs text-slate-200">
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="font-bold text-emerald-300">🔑 AI APIキー同期設定（hennyu-v2 共通）</span>
                  <span className="text-[11px] text-emerald-400">{geminiApiKey ? '設定済み・有効' : '未設定'}</span>
                </div>
                <p className="mb-2 text-[11px] text-slate-400">
                  編入ナビ（hennyu-v2）マイページと同じキー（AIza...）を共有します。
                </p>
                <div className="flex gap-1.5">
                  <input
                    type="password"
                    value={keyDraft}
                    onChange={(e) => setKeyDraft(e.target.value)}
                    placeholder="AIzaSy..."
                    className="flex-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      saveSyncedApiKey(keyDraft);
                      setKeyPanelOpen(false);
                    }}
                    className="rounded-lg bg-emerald-600 px-3 py-1.5 font-bold text-white hover:bg-emerald-500"
                  >
                    保存
                  </button>
                </div>
                {keyStatusMsg && <p className="mt-1 text-[11px] text-emerald-300">{keyStatusMsg}</p>}
              </div>
            )}

            {ultronContext && (
              <div className={`flex items-center justify-between border-b px-3.5 py-2 text-xs ${isDark ? 'border-slate-800 bg-slate-800/70 text-cyan-300' : 'border-slate-200 bg-cyan-50 text-cyan-800'}`}>
                <span className="truncate">参照中: {ultronContext.split('\n')[0]}</span>
                <button type="button" onClick={() => setUltronContext('')} className="ml-2 shrink-0 underline">解除</button>
              </div>
            )}

            {voiceMode && (
              <div className="flex flex-col items-center justify-center border-b border-cyan-500/20 bg-gradient-to-b from-slate-950 via-slate-900 to-indigo-950/90 px-4 py-5 text-center text-white">
                <button
                  type="button"
                  onClick={() => {
                    if (isListening) {
                      try { recognitionRef.current?.stop(); } catch {}
                    } else {
                      startJarvisListening();
                    }
                  }}
                  className="group relative flex h-24 w-24 items-center justify-center rounded-full focus:outline-none"
                >
                  <span
                    className={`absolute inset-0 rounded-full border-2 border-cyan-400/50 transition-all duration-500 ${
                      isListening
                        ? 'scale-125 animate-ping border-rose-400/70'
                        : isSpeaking
                          ? 'scale-110 animate-pulse border-cyan-300'
                          : 'scale-100 group-hover:scale-105'
                    }`}
                  />
                  <span
                    className={`absolute inset-2 rounded-full border border-indigo-400/60 ${
                      isSpeaking ? 'animate-spin' : ''
                    }`}
                    style={{ animationDuration: '6s' }}
                  />
                  <span
                    className={`relative flex h-16 w-16 items-center justify-center rounded-full shadow-inner transition ${
                      isListening
                        ? 'bg-rose-500/30 text-rose-200 ring-2 ring-rose-400'
                        : isSpeaking
                          ? 'bg-cyan-400/30 text-cyan-100 ring-2 ring-cyan-300'
                          : 'bg-cyan-500/20 text-cyan-300 ring-1 ring-cyan-400/50'
                    }`}
                  >
                    {isListening ? <Mic size={26} className="animate-pulse" /> : <Bot size={26} />}
                  </span>
                </button>
                {cameraActive && (
                  <div className="relative mb-3 w-full max-w-xs overflow-hidden rounded-xl border border-cyan-400/50 bg-black shadow-lg shadow-cyan-500/20">
                    <video ref={videoRef} playsInline muted className="h-36 w-full object-cover" />
                    <canvas ref={canvasRef} className="hidden" />
                    <div className="pointer-events-none absolute inset-0 border-2 border-cyan-400/30">
                      <div className="absolute top-2 left-2 flex items-center gap-1 rounded bg-slate-950/80 px-2 py-0.5 text-[10px] font-mono text-cyan-300">
                        <Scan size={11} className="animate-pulse" />
                        <span>{scanResultLabel}</span>
                      </div>
                      <div className="absolute inset-x-6 top-1/2 h-px -translate-y-1/2 bg-cyan-400/60 shadow-[0_0_8px_#22d3ee]" />
                    </div>
                  </div>
                )}

                <p className="mt-3 text-xs font-bold tracking-widest text-cyan-300 uppercase">
                  {isListening ? 'LISTENING — 話しかけてください' : isSpeaking ? 'JARVIS SPEAKING...' : 'TAP CORE TO SPEAK'}
                </p>
                {liveTranscript && (
                  <p className="mt-1.5 max-w-xs rounded-lg bg-white/10 px-3 py-1 text-xs text-cyan-100">
                    「{liveTranscript}」
                  </p>
                )}
                <div className="mt-3 flex flex-wrap justify-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => askUltron('志望校の模擬面接を1問ずつ口頭試問形式で始めてください。最初の質問をお願いします。', undefined, true)}
                    className="rounded-full bg-cyan-500/20 px-3 py-1 text-[11px] font-semibold text-cyan-200 ring-1 ring-cyan-400/40 hover:bg-cyan-500/30"
                  >
                    🎤 口頭試問・模擬面接を開始
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const reply = executeVoiceCommand('PDFだけ見せて')!;
                      speakJarvis(reply);
                    }}
                    className="rounded-full bg-white/10 px-3 py-1 text-[11px] text-slate-200 hover:bg-white/20"
                  >
                    📄 「PDFだけ見せて」を試す
                  </button>
                </div>
              </div>
            )}

            <div className="flex-1 space-y-3 overflow-y-auto p-4 text-sm">
              {ultronMessages.map((m, idx) => (
                <div key={idx} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[88%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 leading-relaxed ${
                      m.role === 'user'
                        ? 'bg-indigo-600 text-white'
                        : isDark
                          ? 'bg-slate-800 text-slate-100 ring-1 ring-slate-700'
                          : 'bg-slate-100 text-slate-800'
                    }`}
                  >
                    {m.role === 'assistant' ? renderJarvisText(m.content) : m.content}
                  </div>
                </div>
              ))}
              {ultronLoading && (
                <div className="flex items-center gap-2 text-xs text-cyan-400">
                  <LoaderCircle size={14} className="animate-spin" />
                  <span>OPEN ULTRON が解析中...</span>
                </div>
              )}
            </div>

            <div className={`border-t px-3 py-2 ${isDark ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-slate-50'}`}>
              <div className="mb-2 flex flex-wrap gap-1.5">
                {[
                  '今週の編入対策プランを作って',
                  'TOEIC730点超えの勉強法',
                  '先輩への質問文を添削して',
                ].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => askUltron(preset)}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                      isDark
                        ? 'bg-slate-800 text-cyan-300 ring-1 ring-slate-700 hover:bg-slate-700'
                        : 'bg-white text-indigo-700 ring-1 ring-slate-200 hover:bg-indigo-50'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  askUltron();
                }}
                className="flex gap-2"
              >
                <input
                  value={ultronInput}
                  onChange={(e) => setUltronInput(e.target.value)}
                  placeholder="志望校・過去問・勉強法を相談..."
                  className={`flex-1 rounded-xl border px-3 py-2 text-sm ${
                    isDark ? 'border-slate-700 bg-slate-800 text-slate-100' : 'border-slate-300 bg-white text-slate-900'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => {
                    setVoiceMode(true);
                    startJarvisListening();
                  }}
                  className={`inline-flex items-center justify-center rounded-xl px-3 py-2 transition ${
                    isListening
                      ? 'bg-rose-600 text-white animate-pulse'
                      : isDark
                        ? 'bg-slate-800 text-cyan-300 ring-1 ring-slate-700 hover:bg-slate-700'
                        : 'bg-cyan-50 text-cyan-700 ring-1 ring-cyan-200 hover:bg-cyan-100'
                  }`}
                  title="音声で話す"
                >
                  {isListening ? <MicOff size={16} /> : <Mic size={16} />}
                </button>
                <button
                  type="submit"
                  disabled={ultronLoading || !ultronInput.trim()}
                  className="inline-flex items-center justify-center rounded-xl bg-indigo-600 px-3.5 py-2 text-white transition hover:bg-indigo-500 disabled:opacity-50"
                >
                  <Send size={16} />
                </button>
              </form>
            </div>
          </div>
          )}
        </div>
      )}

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

function CategoryButton({ active, label, count, onClick, icon, isDark = false }: { active: boolean; label: string; count: number; onClick: () => void; icon?: ReactNode; isDark?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition ${
        active
          ? 'bg-gradient-to-r from-indigo-950 via-indigo-900 to-blue-900 text-white shadow-sm ring-1 ring-indigo-500/40'
          : isDark
            ? 'text-slate-200 hover:bg-slate-800/90'
            : 'text-slate-700 hover:bg-slate-100'
      }`}
    >
      <span className="flex items-center gap-2">
        {icon}
        {label}
      </span>
      <span
        className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
          active
            ? 'bg-white/20 text-cyan-200'
            : isDark
              ? 'bg-slate-800 text-slate-300 ring-1 ring-slate-700'
              : 'bg-slate-100 text-slate-500'
        }`}
      >
        {count}
      </span>
    </button>
  );
}

function SortButton({ active, onClick, icon, label, isDark = false }: { active: boolean; onClick: () => void; icon: ReactNode; label: string; isDark?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
        active
          ? isDark
            ? 'bg-slate-700 text-white shadow-sm'
            : 'bg-white text-indigo-700 shadow-sm ring-1 ring-slate-200'
          : isDark
            ? 'text-slate-400 hover:text-slate-200'
            : 'text-slate-500 hover:text-slate-700'
      }`}
    >
      {icon}
      {label}
    </button>
  );
}

function Field({ label, value, onChange, isDark = false }: { label: string; value: string; onChange: (value: string) => void; isDark?: boolean }) {
  return (
    <label className={`block text-xs font-semibold ${isDark ? 'text-slate-300' : 'text-slate-500'}`}>
      {label}
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={`mt-1 w-full rounded-xl border px-3.5 py-2.5 text-base sm:text-sm ${
          isDark ? 'border-slate-700 bg-slate-800 text-slate-100' : 'border-slate-200 bg-white text-slate-900'
        } ${focusRing}`}
      />
    </label>
  );
}
