import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronRight,
  Clock3,
  ExternalLink,
  FileText,
  Flame,
  GraduationCap,
  Languages,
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

const HERO_BG_SLIDES = [
  {
    url: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=2400&q=80',
    tag: 'CAMPUS ARCHITECTURE',
    label: '最先端の大学キャンパス・研究環境へ',
  },
  {
    url: 'https://unsplash.com/photos/xpcCJbCzuBI/download?force=true&w=2400',
    tag: 'NATIONAL UNIVERSITY',
    label: '国公立・難関大学のアカデミックなキャンパス風景',
  },
  {
    url: 'https://unsplash.com/photos/U2ufMeGsltQ/download?force=true&w=2400',
    tag: 'ROBOTICS & MECHANICS',
    label: '機械・電気・情報など工学分野の研究室・ものづくり現場',
  },
  {
    url: 'https://unsplash.com/photos/TVqIFqGFA2I/download?force=true&w=2400',
    tag: 'ELECTRONICS & AI',
    label: '電子制御・情報工学・テクノロジーの先進性',
  },
  {
    url: 'https://unsplash.com/photos/k25HyiNv51Q/download?force=true&w=2400',
    tag: 'ACADEMIC LIBRARY',
    label: '編入試験に向けた集中学習・過去問演習',
  },
] as const;

const FONT_FAMILY =
  '-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "Inter", "Noto Sans JP", "Hiragino Sans", "Hiragino Kaku Gothic ProN", "Yu Gothic UI", sans-serif';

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
    <style>{`@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Noto+Sans+JP:wght@400;500;700;800&display=swap');
html { -webkit-text-size-adjust: 100%; scroll-behavior: smooth; }
body { font-family: ${FONT_FAMILY}; font-feature-settings: "palt"; background-color: #FFFFFF; color: #0F172A; }`}</style>
  );
}

const baseTextClass = 'font-[inherit] antialiased tracking-[-0.015em] text-slate-950';
const focusRing =
  'outline-none transition focus:border-slate-900 focus:ring-4 focus:ring-slate-900/10';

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
        visible ? 'translate-y-0 opacity-100' : 'translate-y-5 opacity-0'
      } ${className}`}
    >
      {children}
    </div>
  );
}

const PRODUCT_TABS = [
  {
    id: 0,
    label: '合否判定・体験記DB',
    eyebrow: 'Prediction & Archive',
    headline: '志望校の合否判定と、毎日増える合格体験記',
    summary:
      'TOEIC・席次・平均点・学習時間から第1〜第3志望の合否判定（S/A/B判定）と試験日カウントダウンを自動算出。ZENPEN・note・オンライン編入学院から毎日自動収集される1,670件超の合格体験記と最新入試ニュースを横断検索できます。',
    bullets: [
      '第1〜第3志望の試験日カウントダウン＆出願ToDo管理',
      'TOEIC・席次・平均点からの自動スコア算出・判定',
      '毎日自動更新される合格体験記DB＆AI最新入試ニュース',
    ],
  },
  {
    id: 1,
    label: 'TOEIC・AI戦略分析',
    eyebrow: 'Score Intelligence',
    headline: '体験記データから目標TOEICと学習配分を可視化',
    summary:
      '志望大学ごとの合格者TOEIC分布とボリュームゾーンをリアルタイム集計。現在のベストスコアとの差分から安全圏到達に必要な学習時間と科目バランスをGemini AIが提案します。',
    bullets: [
      '志望校別の合格者平均TOEIC・推奨目標レンジを自動算出',
      '現在スコアからの不足点数と1日あたりの必要学習時間を提示',
      '数学・TOEIC・面接・小論文の4科目進捗を一元管理',
    ],
  },
  {
    id: 2,
    label: '音声AI模擬面接・小論文',
    eyebrow: 'Voice & Writing Studio',
    headline: '質問ノート連動の音声AI面接と、時間制限付き小論文添削',
    summary:
      '志望校ごとに登録した面接質問ノートと連動し、担当教授役のAI面接官と音声で本番形式の模擬面接（標準・圧迫・口頭試問）を実施。工学系小論文のタイマー演習とAI即時採点も備えています。',
    bullets: [
      '標準面接・圧迫面接・口頭試問を選べるリアルタイム音声対話',
      '志望校別の質問ノートから優先出題し回答の的確さをフィードバック',
      '制限時間タイマー・目標字数ゲージ付き小論文エディタ＆AI添削',
    ],
  },
  {
    id: 3,
    label: '学内限定コミュニティ',
    eyebrow: 'Maizuru Kosen Private Room',
    headline: '舞鶴高専のメンバーだけで過去問PDFと体験談を共有',
    summary:
      '学内メールアドレス（@g.maizuru-ct.ac.jp）のワンタイム認証を通過した学生・先輩だけがアクセスできる完全クローズド空間。最大15MBの過去問PDFや口頭試問メモをカテゴリ別に共有できます。',
    bullets: [
      '学内ドメイン自動判定＋ワンタイムコードによる厳格な入室管理',
      '過去問・推薦・英語・志望校・雑談の5カテゴリ＆全文検索',
      '最大15MBまでの過去問PDFや参考リンクを安全に添付・共有',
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
          className="grid min-h-screen place-items-center bg-white text-slate-950 antialiased"
        >
          <div className="flex items-center gap-3 rounded-full border border-slate-200/80 bg-white px-5 py-2.5 shadow-sm">
            <LoaderCircle className="animate-spin text-slate-900" size={16} />
            <span className="text-xs font-medium tracking-wide text-slate-600">ログイン状態を確認しています</span>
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

  // 5秒自動スライドショー
  const [heroSlide, setHeroSlide] = useState(0);
  useEffect(() => {
    const timer = window.setInterval(() => {
      setHeroSlide((prev) => (prev + 1) % HERO_BG_SLIDES.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, []);

  // プロダクトステージの選択タブ
  const [activeTab, setActiveTab] = useState(0);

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

  const inputClass = `mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-base text-slate-950 placeholder:text-slate-400 focus:bg-white sm:text-sm ${focusRing}`;

  return (
    <div style={{ fontFamily: FONT_FAMILY }} className={`min-h-screen bg-white ${baseTextClass}`}>
      {/* Apple / Linear 風 フローティング・ピルナビゲーション */}
      <div className="sticky top-0 z-40 px-4 pt-4 sm:px-6">
        <header className="mx-auto flex max-w-5xl items-center justify-between rounded-full border border-slate-200/80 bg-white/80 px-4 py-2.5 shadow-[0_8px_30px_rgb(15,23,42,0.04)] backdrop-blur-xl sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="grid size-7 place-items-center rounded-full bg-slate-950 text-white">
              <GraduationCap size={14} />
            </div>
            <span className="text-xs font-bold tracking-tight text-slate-950 sm:text-sm">
              Maizuru Transfer Hub
            </span>
          </div>

          <nav className="hidden items-center gap-7 text-xs font-medium text-slate-500 md:flex">
            <button
              type="button"
              onClick={() => scrollToSection('product-stage')}
              className="transition hover:text-slate-950"
            >
              機能プレビュー
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('campus-vision')}
              className="transition hover:text-slate-950"
            >
              目指す環境
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('workflow')}
              className="transition hover:text-slate-950"
            >
              導入ガイド
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('login-section')}
              className="transition hover:text-slate-950"
            >
              学内ルーム
            </button>
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => scrollToSection('login-section')}
              className="hidden rounded-full px-3.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-950 sm:inline-flex"
            >
              学内ログイン
            </button>
            <a
              href="https://hennyu-v2-rbvs-peach.vercel.app"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-full bg-slate-950 px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800"
            >
              アプリを開く
              <ArrowUpRight size={13} />
            </a>
          </div>
        </header>
      </div>

      {/* 1. Apple / Linear 風 ミニマル・センターヒーロー */}
      <section className="relative overflow-hidden pt-16 pb-14 sm:pt-24 sm:pb-20">
        {/* 極めて繊細なラジアルグラデーション光 */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-1/2 -z-10 h-[520px] w-[960px] -translate-x-1/2 bg-[radial-gradient(ellipse_at_top,rgba(16,185,129,0.09),rgba(99,102,241,0.05)_45%,transparent_75%)]"
        />

        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6">
          <Reveal>
            <div className="inline-flex items-center gap-2 rounded-full border border-slate-200/90 bg-slate-50/90 px-3.5 py-1 text-xs font-medium text-slate-600 shadow-2xs">
              <span className="size-1.5 rounded-full bg-emerald-500" />
              舞鶴高専生のためのAI編入対策 ＆ 学内限定アーカイブ
            </div>
          </Reveal>

          <Reveal delay={70}>
            <h1 className="mx-auto mt-7 max-w-3xl text-3xl font-extrabold leading-[1.22] tracking-[-0.03em] text-slate-950 sm:text-6xl sm:leading-[1.12]">
              大学編入のすべてを、
              <br />
              ひとつの洗練された空間に。
            </h1>
          </Reveal>

          <Reveal delay={140}>
            <p className="mx-auto mt-6 max-w-2xl text-sm leading-7 text-slate-500 sm:text-lg sm:leading-8">
              AIによる合否判定・音声模擬面接・小論文添削・合格体験記データベースと、
              <span className="font-semibold text-slate-800">@g.maizuru-ct.ac.jp</span> 認証の仲間だけで過去問PDFを共有する学内コミュニティを統合しました。
            </p>
          </Reveal>

          <Reveal delay={210}>
            <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <a
                href="https://hennyu-v2-rbvs-peach.vercel.app"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-slate-950 px-7 py-3.5 text-sm font-semibold text-white shadow-[0_10px_25px_rgba(15,23,42,0.16)] transition hover:-translate-y-0.5 hover:bg-slate-800 sm:w-auto"
              >
                編入対策アプリを起動
                <ExternalLink size={15} />
              </a>
              <button
                type="button"
                onClick={() => scrollToSection('login-section')}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-slate-200 bg-white px-7 py-3.5 text-sm font-semibold text-slate-800 transition hover:border-slate-300 hover:bg-slate-50 sm:w-auto"
              >
                学内コミュニティへ入室
                <ChevronRight size={15} className="text-slate-400" />
              </button>
            </div>
          </Reveal>
        </div>

        {/* 2. Linear 風 プロダクト・ウィンドウ・ステージ（立体フレーム＆セグメント切替） */}
        <div id="product-stage" className="mx-auto mt-14 max-w-5xl px-4 sm:mt-16 sm:px-6">
          <Reveal delay={260}>
            {/* セグメントコントロール（Apple風ピルスイッチャー） */}
            <div className="mb-5 flex justify-center">
              <div className="inline-flex flex-wrap justify-center gap-1 rounded-2xl border border-slate-200/90 bg-slate-100/80 p-1 sm:rounded-full">
                {PRODUCT_TABS.map((tab, idx) => {
                  const isActive = activeTab === idx;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(idx)}
                      className={`rounded-xl px-4 py-2 text-xs font-semibold transition sm:rounded-full ${
                        isActive
                          ? 'bg-white text-slate-950 shadow-sm ring-1 ring-slate-200/70'
                          : 'text-slate-500 hover:text-slate-900'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* フローティング・デスクトップアプリフレーム */}
            <div className="overflow-hidden rounded-[28px] border border-slate-200/90 bg-white shadow-[0_32px_80px_-20px_rgba(15,23,42,0.12)]">
              {/* macOS / Linear 風ウィンドウタイトルバー */}
              <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/70 px-5 py-3.5">
                <div className="flex items-center gap-2">
                  <span className="size-2.5 rounded-full bg-slate-300" />
                  <span className="size-2.5 rounded-full bg-slate-300" />
                  <span className="size-2.5 rounded-full bg-slate-300" />
                </div>
                <div className="flex items-center gap-2 rounded-full border border-slate-200/80 bg-white px-3.5 py-1 text-[11px] font-medium text-slate-500">
                  <span className="size-1.5 rounded-full bg-emerald-500" />
                  hennyu-v2-rbvs-peach.vercel.app
                </div>
                <span className="text-[11px] font-semibold text-slate-400">0{activeTab + 1} / 04</span>
              </div>

              {/* ウィンドウ内部：左に簡潔な説明、右に実機UIプレビュー */}
              <div className="grid items-center gap-8 p-6 sm:p-10 lg:grid-cols-[0.92fr_1.08fr] lg:gap-12">
                <div>
                  <p className="text-xs font-semibold tracking-wider text-emerald-600 uppercase">
                    {PRODUCT_TABS[activeTab].eyebrow}
                  </p>
                  <h2 className="mt-2.5 text-xl font-bold leading-snug tracking-tight text-slate-950 sm:text-2xl">
                    {PRODUCT_TABS[activeTab].headline}
                  </h2>
                  <p className="mt-3.5 text-sm leading-7 text-slate-500">
                    {PRODUCT_TABS[activeTab].summary}
                  </p>

                  <ul className="mt-6 space-y-2.5 border-t border-slate-100 pt-5">
                    {PRODUCT_TABS[activeTab].bullets.map((item) => (
                      <li key={item} className="flex items-start gap-2.5 text-xs font-medium leading-6 text-slate-700">
                        <span className="mt-1 grid size-4 shrink-0 place-items-center rounded-full bg-slate-950 text-white">
                          <Check size={10} />
                        </span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5 sm:p-4">
                  <FeatureScreenMock step={activeTab} />
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* 3. Apple 風 ワイドフォト・ショーケース（5枚の大学・工学写真をミニマルに統合） */}
      <section id="campus-vision" className="border-t border-slate-100 py-20 sm:py-28">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <Reveal className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold tracking-wider text-slate-400 uppercase">Next Stage</p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-950 sm:text-4xl">
                高専から、最先端の大学・研究環境へ。
              </h2>
            </div>
            <p className="max-w-md text-xs leading-6 text-slate-500 sm:text-sm">
              機械・電気・電子制御・情報の専門性を武器に、難関国公立大学の3年次編入へ挑むための環境を整えました。
            </p>
          </Reveal>

          <Reveal delay={100} className="mt-10">
            <div className="relative aspect-[16/9] overflow-hidden rounded-[28px] border border-slate-200/80 bg-slate-100 shadow-[0_24px_60px_-15px_rgba(15,23,42,0.12)] sm:aspect-[21/9]">
              {HERO_BG_SLIDES.map((slide, idx) => {
                const isCurrent = heroSlide === idx;
                return (
                  <div
                    key={slide.url}
                    aria-hidden="true"
                    className={`absolute inset-0 bg-cover bg-center transition-all duration-[1600ms] ease-out ${
                      isCurrent ? 'scale-105 opacity-100' : 'scale-100 opacity-0'
                    }`}
                    style={{ backgroundImage: `url("${slide.url}")` }}
                  />
                );
              })}

              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/15 to-transparent" />

              <div className="absolute inset-x-0 bottom-0 flex flex-col justify-between gap-4 p-6 text-white sm:flex-row sm:items-end sm:p-8">
                <div>
                  <span className="inline-block rounded-full bg-white/15 px-3 py-0.5 text-[10px] font-semibold tracking-widest uppercase backdrop-blur-md">
                    {HERO_BG_SLIDES[heroSlide].tag}
                  </span>
                  <p className="mt-2 text-base font-bold tracking-tight sm:text-xl">
                    {HERO_BG_SLIDES[heroSlide].label}
                  </p>
                </div>

                <div className="flex items-center gap-1.5">
                  {HERO_BG_SLIDES.map((slide, idx) => (
                    <button
                      key={slide.url}
                      type="button"
                      aria-label={slide.label}
                      onClick={() => setHeroSlide(idx)}
                      className={`h-1.5 rounded-full transition-all duration-500 ${
                        heroSlide === idx ? 'w-8 bg-white' : 'w-2 bg-white/40 hover:bg-white/75'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* 4. Linear 風 ヘアライン・グリッド（導入＆PWAホーム画面追加ガイド） */}
      <section id="workflow" className="border-t border-slate-100 bg-slate-50/40 py-20 sm:py-28">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <Reveal>
            <p className="text-xs font-semibold tracking-wider text-slate-400 uppercase">Workflow & PWA</p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-950 sm:text-4xl">
              インストール不要。30秒で使い始められます。
            </h2>
          </Reveal>

          {/* Hairline 区切りのミニマルグリッド */}
          <Reveal delay={100}>
            <div className="mt-10 grid overflow-hidden rounded-[28px] border border-slate-200/90 bg-white shadow-xs md:grid-cols-3 md:divide-x md:divide-slate-100">
              <div className="flex flex-col justify-between p-7 sm:p-8">
                <div>
                  <span className="text-xs font-semibold text-slate-400">01</span>
                  <h3 className="mt-3 text-lg font-bold text-slate-950">編入対策アプリを開く</h3>
                  <p className="mt-2.5 text-sm leading-7 text-slate-500">
                    Webアプリを起動し、舞鶴高専のメールアドレス（<code className="text-xs font-semibold text-slate-800">@g.maizuru-ct.ac.jp</code>）に届く確認コードを入力するだけで利用開始できます。
                  </p>
                </div>
                <div className="mt-6 pt-4">
                  <a
                    href="https://hennyu-v2-rbvs-peach.vercel.app"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-950 underline decoration-slate-300 underline-offset-4 transition hover:decoration-slate-950"
                  >
                    対策アプリを今すぐ開く
                    <ArrowUpRight size={14} />
                  </a>
                </div>
              </div>

              <div className="border-t border-slate-100 p-7 sm:p-8 md:border-t-0">
                <span className="text-xs font-semibold text-slate-400">02</span>
                <div className="mt-3 flex items-center gap-2">
                  <Smartphone size={17} className="text-slate-900" />
                  <h3 className="text-lg font-bold text-slate-950">ホーム画面に追加（PWA）</h3>
                </div>
                <div className="mt-3 space-y-3 text-xs leading-6 text-slate-500">
                  <p>
                    <strong className="font-semibold text-slate-800">iPhone (Safari):</strong>{' '}
                    画面下の共有ボタン（□↑）から「ホーム画面に追加」をタップ。
                  </p>
                  <p>
                    <strong className="font-semibold text-slate-800">Android (Chrome):</strong>{' '}
                    右上の「︙」メニューから「ホーム画面に追加」をタップ。
                  </p>
                </div>
              </div>

              <div className="border-t border-slate-100 p-7 sm:p-8 md:border-t-0">
                <span className="text-xs font-semibold text-slate-400">03</span>
                <div className="mt-3 flex items-center gap-2">
                  <ShieldCheck size={17} className="text-slate-900" />
                  <h3 className="text-lg font-bold text-slate-950">学内コミュニティで共有</h3>
                </div>
                <p className="mt-2.5 text-sm leading-7 text-slate-500">
                  下のフォームから学内メール認証を行うと、舞鶴高専生だけの過去問PDF・推薦面接相談ルームへ入室できます。
                </p>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* 5. 学内限定コミュニティ認証セクション（Apple 風 クリーンカード） */}
      <section id="login-section" className="border-t border-slate-100 bg-white py-20 sm:py-28">
        <main className="mx-auto grid max-w-5xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
          <Reveal>
            <p className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-700">
              <ShieldCheck size={13} className="text-emerald-600" />
              学内ドメイン認証（@g.maizuru-ct.ac.jp）
            </p>
            <h2 className="mt-5 text-2xl font-extrabold leading-tight tracking-tight text-slate-950 sm:text-4xl">
              舞鶴高専の仲間だけの
              <br />
              学内コミュニティへ入室。
            </h2>
            <p className="mt-4 text-sm leading-7 text-slate-500 sm:text-base sm:leading-8">
              6〜8桁のワンタイムコードで本人確認を行い、ログアウトするまでログイン状態が維持されます。過去問PDFの閲覧・投稿や受験相談はこちらのルームで行えます。
            </p>

            <div className="mt-8 grid grid-cols-3 gap-4 border-t border-slate-100 pt-6">
              <div>
                <p className="text-xs font-medium text-slate-400">認証方式</p>
                <p className="mt-1 text-sm font-bold text-slate-900">学内メールOTP</p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-400">PDF添付上限</p>
                <p className="mt-1 text-sm font-bold text-slate-900">最大 15MB</p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-400">公開範囲</p>
                <p className="mt-1 text-sm font-bold text-slate-900">舞鶴高専のみ</p>
              </div>
            </div>
          </Reveal>

          <Reveal delay={100}>
            <section className="rounded-[28px] border border-slate-200/90 bg-white p-6 shadow-[0_24px_60px_-15px_rgba(15,23,42,0.08)] sm:p-8">
              <div className="flex items-center gap-3">
                <div className="grid size-10 place-items-center rounded-2xl bg-slate-950 text-white">
                  <School size={18} />
                </div>
                <div>
                  <h3 className="text-base font-bold tracking-tight text-slate-950">学内ルームに入る</h3>
                  <p className="text-xs text-slate-500">メールアドレスから学校名を自動判定します</p>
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
                <label className="block text-xs font-semibold text-slate-700">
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
                  <p className="flex items-start gap-2.5 rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs text-slate-800 ring-1 ring-slate-200">
                    <School size={15} className="mt-0.5 shrink-0 text-emerald-600" />
                    <span className="leading-5">
                      自動判定: <strong className="font-bold">{preview.schoolName}</strong>
                      <span className="block text-[11px] text-slate-500">@{preview.schoolDomain}</span>
                    </span>
                  </p>
                )}
                {emailInput.trim() && !preview.valid && preview.error && (
                  <p className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs leading-5 text-rose-700 ring-1 ring-rose-200">
                    {preview.error}
                  </p>
                )}

                {otpSent && (
                  <div className="space-y-3.5 rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                    <label className="block text-xs font-semibold text-slate-700">
                      確認コード（6〜8桁）
                      <input
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        maxLength={8}
                        value={otpInput}
                        onChange={(event) => setOtpInput(event.target.value)}
                        placeholder="123456"
                        className={`mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-center text-lg font-bold tracking-[0.35em] text-slate-950 placeholder:text-slate-300 ${focusRing}`}
                      />
                    </label>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="block text-xs font-semibold text-slate-700">
                        表示名
                        <input
                          value={nicknameInput}
                          onChange={(event) => setNicknameInput(event.target.value)}
                          placeholder="機械4年A"
                          className={inputClass}
                        />
                      </label>
                      <label className="block text-xs font-semibold text-slate-700">
                        学科・学年
                        <input
                          value={deptInput}
                          onChange={(event) => setDeptInput(event.target.value)}
                          placeholder="電子制御 4年"
                          className={inputClass}
                        />
                      </label>
                    </div>
                    <label className="block text-xs font-semibold text-slate-700">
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
                  <p className="rounded-xl bg-emerald-50 px-3.5 py-2.5 text-xs leading-5 text-emerald-900 ring-1 ring-emerald-200">
                    {authMessage}
                  </p>
                )}
                {authError && (
                  <p className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs leading-5 text-rose-700 ring-1 ring-rose-200">
                    {authError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={authLoading}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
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
                  className="mt-3 w-full rounded-full border border-slate-200 px-4 py-2.5 text-xs font-medium text-slate-500 transition hover:bg-slate-50 hover:text-slate-900"
                >
                  デモ学内メールで試す
                </button>
              )}
            </section>
          </Reveal>
        </main>
      </section>

      <footer className="border-t border-slate-100 py-8 text-center text-xs text-slate-400">
        <p>Maizuru Kosen Transfer Hub — 舞鶴工業高等専門学校 学内限定（非公開）</p>
      </footer>
    </div>
  );
}

// Apple / Linear 風 ミニマル・ライトUI 実機モック
function FeatureScreenMock({ step }: { step: number }) {
  if (step === 0) {
    return (
      <div className="space-y-3 rounded-xl border border-slate-200/80 bg-white p-4 text-slate-950 shadow-2xs">
        <div className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-slate-950 px-2 py-0.5 text-[10px] font-semibold text-white">第1志望</span>
              <span className="text-sm font-bold">東北大学</span>
            </div>
            <p className="mt-1 text-[11px] text-slate-500">工学部 機械知能・航空工学科 ・ 8/20(金)</p>
          </div>
          <div className="text-right">
            <p className="text-[10px] font-medium text-slate-400">試験日まで</p>
            <p className="text-lg font-extrabold tracking-tight text-slate-950">
              245 <span className="text-xs font-medium text-slate-500">日</span>
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-slate-100 p-3.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold">合否判定シミュレーション</span>
            <span className="text-[11px] text-slate-400">TOEIC 860 ・ 席次 1/40位</span>
          </div>
          <div className="mt-2.5 grid grid-cols-2 gap-2.5">
            <div className="flex items-center gap-2.5 rounded-lg border border-slate-200/80 bg-slate-50/50 p-2.5">
              <span className="grid size-8 shrink-0 place-items-center rounded-md bg-emerald-600 text-xs font-bold text-white">
                A
              </span>
              <div>
                <p className="text-xs font-bold">東北大学</p>
                <p className="text-[10px] font-medium text-emerald-600">合格有力 (84pt)</p>
              </div>
            </div>
            <div className="flex items-center gap-2.5 rounded-lg border border-slate-200/80 bg-slate-50/50 p-2.5">
              <span className="grid size-8 shrink-0 place-items-center rounded-md bg-slate-950 text-xs font-bold text-white">
                S
              </span>
              <div>
                <p className="text-xs font-bold">岡山大学</p>
                <p className="text-[10px] font-medium text-slate-600">合格最有力 (98pt)</p>
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between rounded-xl border border-slate-100 px-3.5 py-2.5 text-xs">
          <div>
            <p className="font-bold">合格体験記データベース</p>
            <p className="text-[10px] text-slate-400">ZENPEN 638件 ・ note 760件 ・ オンライン編入学院 279件</p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold text-slate-700">
            <Newspaper size={11} /> 毎日更新
          </span>
        </div>
      </div>
    );
  }

  if (step === 1) {
    return (
      <div className="space-y-3 rounded-xl border border-slate-200/80 bg-white p-4 text-slate-950 shadow-2xs">
        <div className="grid grid-cols-4 gap-1 rounded-lg bg-slate-100 p-1 text-center text-[11px] font-semibold">
          <span className="py-1 text-slate-500">数学</span>
          <span className="rounded-md bg-white py-1 text-slate-950 shadow-2xs">TOEIC</span>
          <span className="py-1 text-slate-500">面接</span>
          <span className="py-1 text-slate-500">小論文</span>
        </div>

        <div className="rounded-xl border border-slate-100 p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold">東北大学 合格者スコア分布</span>
            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-700">
              推奨目標 820+
            </span>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-lg bg-slate-50 p-2.5">
              <p className="text-[10px] text-slate-400">合格者平均</p>
              <p className="mt-0.5 text-sm font-bold">815点</p>
            </div>
            <div className="rounded-lg bg-slate-50 p-2.5">
              <p className="text-[10px] text-slate-400">現在ベスト</p>
              <p className="mt-0.5 text-sm font-bold text-emerald-600">860点</p>
            </div>
            <div className="rounded-lg bg-slate-50 p-2.5">
              <p className="text-[10px] text-slate-400">安全圏差</p>
              <p className="mt-0.5 text-sm font-bold">+40点</p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 text-xs">
          <p className="font-bold text-slate-900">AI 学習配分レコメンド</p>
          <p className="mt-1 leading-5 text-slate-500">
            英語スコアは安全圏に達しています。今後は微分方程式・線形代数の過去問演習に重点を置く構成が最適です。
          </p>
        </div>
      </div>
    );
  }

  if (step === 2) {
    return (
      <div className="space-y-3 rounded-xl border border-slate-200/80 bg-white p-4 text-slate-950 shadow-2xs">
        <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold">
              <Mic size={13} className="text-emerald-600" /> AI教授との音声模擬面接
            </span>
            <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-semibold text-slate-600 ring-1 ring-slate-200">
              口頭試問モード
            </span>
          </div>
          <p className="mt-2.5 rounded-lg bg-white p-2.5 text-xs leading-5 text-slate-600 ring-1 ring-slate-100">
            「卒業研究の工学的意義と、大学編入後に取り組みたい研究テーマの接点を1分で述べてください。」
          </p>
        </div>

        <div className="rounded-xl border border-slate-100 p-3.5">
          <div className="flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 font-bold">
              <PenTool size={13} className="text-slate-900" /> 工学系 小論文演習
            </span>
            <span className="inline-flex items-center gap-1 font-semibold text-slate-500">
              <Clock3 size={12} /> 42:15
            </span>
          </div>
          <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-slate-100">
            <div className="h-full w-4/5 rounded-full bg-slate-950" />
          </div>
          <div className="mt-1.5 flex justify-between text-[10px] text-slate-400">
            <span>640 / 800 字</span>
            <span className="font-semibold text-slate-700">AI即時添削対応</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3 rounded-xl border border-slate-200/80 bg-white p-4 text-slate-950 shadow-2xs">
      <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5 ring-1 ring-slate-100">
        <div>
          <p className="text-xs font-bold">舞鶴工業高等専門学校 学内限定ルーム</p>
          <p className="text-[10px] text-slate-500">@g.maizuru-ct.ac.jp 認証済みメンバー専用</p>
        </div>
        <span className="rounded-full bg-slate-950 px-2.5 py-0.5 text-[10px] font-semibold text-white">非公開</span>
      </div>

      <div className="space-y-2">
        <div className="rounded-xl border border-slate-100 p-3">
          <div className="flex items-center gap-2">
            <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700">過去問PDF</span>
            <span className="text-xs font-bold">令和7年度 編入試験 数学・専門科目 解答メモ</span>
          </div>
          <p className="mt-1.5 inline-flex items-center gap-1 rounded bg-slate-50 px-2 py-1 text-[10px] font-medium text-slate-600 ring-1 ring-slate-200/70">
            <FileText size={11} className="text-slate-500" /> maizuru_transfer_math_2025.pdf (4.2MB)
          </p>
        </div>

        <div className="rounded-xl border border-slate-100 p-3">
          <div className="flex items-center gap-2">
            <span className="rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">推薦・面接</span>
            <span className="text-xs font-bold">口頭試問で聞かれた微分方程式と制御工学の質問まとめ</span>
          </div>
          <p className="mt-1 text-[10px] text-slate-400">機械工学科 5年 ・ いいね 14 ・ 返信 5件</p>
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