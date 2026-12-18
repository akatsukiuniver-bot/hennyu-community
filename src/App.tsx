import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  BookOpen,
  Clock3,
  FileText,
  Flame,
  GraduationCap,
  Languages,
  Link2,
  LoaderCircle,
  LogOut,
  MessageCircle,
  Paperclip,
  RefreshCw,
  School,
  Search,
  Send,
  ShieldCheck,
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

const CATEGORY_ICONS = {
  past_exam: BookOpen,
  recommendation: GraduationCap,
  english: Languages,
  target_univ: School,
  general: MessageCircle,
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
      <div className="grid min-h-screen place-items-center text-teal-800">
        <div className="flex items-center gap-3 rounded-full bg-white/80 px-5 py-3 shadow-sm ring-1 ring-teal-900/10">
          <LoaderCircle className="animate-spin" size={18} />
          <span className="text-sm font-medium">ログイン状態を確認しています</span>
        </div>
      </div>
    );
  }

  if (!session) {
    return <AuthGate onAuthenticated={setSession} />;
  }

  return (
    <CommunityBoard
      session={session}
      onSessionChange={setSession}
      onLogout={() => {
        saveSchoolSession(null);
        setSession(null);
      }}
    />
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
    setEmailInput('s23001@tokyo.kosen-ac.jp');
    setOtpSent(true);
    setOtpInput('123456');
    setNicknameInput('デモ学生');
    setAuthError('');
    setAuthMessage('プレビューモードです。確認コード 123456 で東京高専のデモルームに入れます。');
  };

  return (
    <main className="mx-auto grid min-h-screen max-w-6xl items-center gap-8 px-4 py-8 lg:grid-cols-[1.1fr_0.9fr] lg:px-8">
      <section className="relative overflow-hidden rounded-[28px] bg-teal-900 px-6 py-10 text-white shadow-xl sm:px-10">
        <div className="absolute -right-16 -top-16 size-56 rounded-full bg-amber-300/20" />
        <div className="absolute -bottom-20 left-10 size-48 rounded-full bg-teal-300/10" />
        <div className="relative">
          <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold tracking-wide">
            <ShieldCheck size={14} />
            学内ドメイン自動認証
          </p>
          <h1 className="mt-5 max-w-xl text-3xl font-bold leading-tight sm:text-4xl">
            同じ学校の仲間と、編入の情報を静かに共有する。
          </h1>
          <p className="mt-4 max-w-lg text-sm leading-7 text-teal-50/90 sm:text-base">
            .ac.jp / .ed.jp の学内メールで入室すると、学校ドメインごとに分かれたルームだけが見えます。過去問、推薦、TOEIC、志望校の話を、外に出さずに残せます。
          </p>
          <ul className="mt-8 grid gap-3 text-sm sm:grid-cols-2">
            {[
              '6〜8桁のワンタイムコードでログイン',
              'ログアウトするまでログインを維持',
              'URLと15MB以下のPDFを添付',
              'カテゴリ・検索・新着/人気',
            ].map((item) => (
              <li key={item} className="rounded-2xl bg-white/10 px-4 py-3">
                {item}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="rounded-[28px] bg-white p-6 shadow-xl ring-1 ring-slate-900/5 sm:p-8">
        <h2 className="text-xl font-bold">学内ルームに入る</h2>
        <p className="mt-1 text-sm leading-6 text-slate-500">メールアドレスから学校名を自動判定します。</p>

        <form
          className="mt-6 space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (!otpSent) void handleSendOtp();
            else void handleVerify();
          }}
        >
          <label className="block text-sm font-semibold">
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
              placeholder="s23001@tokyo.kosen-ac.jp"
              className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none ring-teal-700/30 focus:bg-white focus:ring-4"
            />
          </label>

          {emailInput.trim() && preview.valid && (
            <p className="flex items-start gap-2 rounded-2xl bg-teal-50 px-4 py-3 text-sm text-teal-900">
              <School size={16} className="mt-0.5 shrink-0" />
              <span>
                自動判定: <strong>{preview.schoolName}</strong>
                <span className="block text-xs text-teal-700">@{preview.schoolDomain}</span>
              </span>
            </p>
          )}
          {emailInput.trim() && !preview.valid && preview.error && (
            <p className="rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{preview.error}</p>
          )}

          {otpSent && (
            <div className="space-y-4 rounded-3xl bg-slate-50 p-4">
              <label className="block text-sm font-semibold">
                確認コード（6〜8桁）
                <input
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={8}
                  value={otpInput}
                  onChange={(event) => setOtpInput(event.target.value)}
                  placeholder="123456"
                  className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-lg font-semibold tracking-[0.3em] outline-none ring-teal-700/30 focus:ring-4"
                />
              </label>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block text-sm font-semibold">
                  表示名
                  <input
                    value={nicknameInput}
                    onChange={(event) => setNicknameInput(event.target.value)}
                    placeholder="機械4年A"
                    className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none ring-teal-700/30 focus:ring-4"
                  />
                </label>
                <label className="block text-sm font-semibold">
                  学科・学年
                  <input
                    value={deptInput}
                    onChange={(event) => setDeptInput(event.target.value)}
                    placeholder="情報工学科 4年"
                    className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none ring-teal-700/30 focus:ring-4"
                  />
                </label>
              </div>
              <label className="block text-sm font-semibold">
                志望校（任意）
                <input
                  value={targetInput}
                  onChange={(event) => setTargetInput(event.target.value)}
                  placeholder="国公立大学志望"
                  className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none ring-teal-700/30 focus:ring-4"
                />
              </label>
            </div>
          )}

          {authMessage && <p className="rounded-2xl bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900">{authMessage}</p>}
          {authError && <p className="rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{authError}</p>}

          <button
            type="submit"
            disabled={authLoading}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-teal-800 px-4 py-3 text-sm font-semibold text-white transition hover:bg-teal-900 disabled:opacity-60"
          >
            {authLoading ? <LoaderCircle className="animate-spin" size={16} /> : otpSent ? <ShieldCheck size={16} /> : <Send size={16} />}
            {authLoading ? '処理中...' : otpSent ? '認証して学内ルームへ入る' : '学内メールに確認コードを送る'}
          </button>
        </form>

        {!configured && (
          <button
            type="button"
            onClick={startDemo}
            className="mt-3 w-full rounded-2xl border border-dashed border-slate-300 px-4 py-3 text-sm font-medium text-slate-600 hover:bg-slate-50"
          >
            Supabase未接続のため、デモ学内メールで試す
          </button>
        )}
      </section>
    </main>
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

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-20 border-b border-white/60 bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 lg:px-6">
          <div className="grid size-10 shrink-0 place-items-center rounded-2xl bg-teal-800 text-white">
            <School size={18} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold sm:text-base">{session.schoolName}</p>
            <p className="truncate text-xs text-slate-500">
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
            className="grid size-10 place-items-center rounded-2xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            aria-label="投稿を更新"
          >
            <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
          >
            <LogOut size={14} />
            <span className="hidden sm:inline">退出</span>
          </button>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-5 px-4 py-5 lg:grid-cols-[260px_minmax(0,1fr)] lg:px-6 xl:grid-cols-[260px_minmax(0,1fr)_260px]">
        <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
          <section className="rounded-3xl bg-white p-4 shadow-sm ring-1 ring-slate-900/5">
            <p className="text-xs font-semibold tracking-wide text-teal-800">参加メンバー</p>
            <p className="mt-1 flex items-end gap-1">
              <Users size={18} className="mb-1 text-teal-700" />
              <span className="text-3xl font-bold">{memberCount}</span>
              <span className="mb-1 text-sm text-slate-500">人</span>
            </p>
            <p className="mt-2 text-xs leading-5 text-slate-500">同じ学校ドメインの登録者だけがこのルームを閲覧できます。</p>
          </section>

          <section className="rounded-3xl bg-white p-3 shadow-sm ring-1 ring-slate-900/5">
            <p className="px-2 pb-2 text-xs font-semibold tracking-wide text-slate-500">カテゴリ</p>
            <div className="flex gap-2 overflow-x-auto pb-1 lg:block lg:space-y-1 lg:overflow-visible">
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

          <section className="rounded-3xl bg-teal-900 p-4 text-white shadow-sm">
            <p className="text-xs text-teal-100">あなたの表示</p>
            <p className="mt-1 font-bold">{session.nickname}</p>
            <p className="mt-1 text-xs leading-5 text-teal-50/80">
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
              className="mt-3 rounded-xl bg-white/15 px-3 py-1.5 text-xs font-semibold hover:bg-white/25"
            >
              表示名を編集
            </button>
          </section>
        </aside>

        <main className="min-w-0 space-y-4">
          {editingProfile && (
            <section className="rounded-3xl bg-white p-4 shadow-sm ring-1 ring-teal-800/20">
              <div className="grid gap-3 sm:grid-cols-3">
                <Field label="表示名" value={editNickname} onChange={setEditNickname} />
                <Field label="学科・学年" value={editDept} onChange={setEditDept} />
                <Field label="志望校" value={editTarget} onChange={setEditTarget} />
              </div>
              <div className="mt-3 flex gap-2">
                <button type="button" onClick={saveProfile} className="rounded-xl bg-teal-800 px-4 py-2 text-sm font-semibold text-white">
                  保存する
                </button>
                <button type="button" onClick={() => setEditingProfile(false)} className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-500">
                  キャンセル
                </button>
              </div>
            </section>
          )}

          <section className="rounded-3xl bg-white p-4 shadow-sm ring-1 ring-slate-900/5">
            <div className="flex flex-col gap-3 sm:flex-row">
              <label className="flex min-w-0 flex-1 items-center gap-2 rounded-2xl bg-slate-50 px-3 py-2.5 ring-1 ring-slate-200">
                <Search size={16} className="text-slate-400" />
                <input
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="キーワード（過去問、東工大、TOEIC）"
                  className="min-w-0 flex-1 bg-transparent text-sm outline-none"
                />
                {searchQuery && (
                  <button type="button" onClick={() => setSearchQuery('')} aria-label="検索をクリア">
                    <X size={15} className="text-slate-400" />
                  </button>
                )}
              </label>
              <div className="flex rounded-2xl bg-slate-50 p-1 ring-1 ring-slate-200">
                <SortButton active={sortBy === 'newest'} onClick={() => setSortBy('newest')} icon={<Clock3 size={14} />} label="新着" />
                <SortButton active={sortBy === 'popular'} onClick={() => setSortBy('popular')} icon={<Flame size={14} />} label="人気" />
              </div>
            </div>
          </section>

          <section className="rounded-3xl bg-white shadow-sm ring-1 ring-slate-900/5">
            <button
              type="button"
              onClick={() => setComposerOpen((open) => !open)}
              className="flex w-full items-center justify-between px-4 py-3 text-left md:hidden"
            >
              <span className="text-sm font-semibold">{composerOpen ? '投稿フォームを閉じる' : '学内に投稿する'}</span>
              <span className="rounded-full bg-teal-800 px-3 py-1 text-xs font-semibold text-white">投稿</span>
            </button>
            <form
              className={`${composerOpen ? 'block' : 'hidden'} space-y-3 border-t border-slate-100 p-4 md:block md:border-t-0`}
              onSubmit={(event) => {
                event.preventDefault();
                void submitPost();
              }}
            >
              <p className="hidden text-sm font-bold md:block">学内の仲間に共有する</p>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {COMMUNITY_CATEGORIES.map((category) => (
                  <button
                    key={category.id}
                    type="button"
                    onClick={() => setPostCategory(category.id)}
                    className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold ${
                      postCategory === category.id ? 'bg-teal-800 text-white' : 'bg-slate-100 text-slate-600'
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
                className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm outline-none ring-teal-700/20 focus:ring-4"
              />
              <textarea
                value={postBody}
                onChange={(event) => setPostBody(event.target.value)}
                rows={4}
                placeholder="同じ学校の先輩・同期に聞きたいこと、共有したいことを書いてください"
                className="w-full resize-y rounded-2xl border border-slate-200 px-4 py-3 text-sm leading-6 outline-none ring-teal-700/20 focus:ring-4"
              />
              <label className="flex items-center gap-2 rounded-2xl border border-slate-200 px-3 py-2.5">
                <Link2 size={16} className="text-teal-700" />
                <input
                  value={postUrl}
                  onChange={(event) => setPostUrl(event.target.value)}
                  placeholder="参考URL（任意）"
                  className="min-w-0 flex-1 bg-transparent text-sm outline-none"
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
                  <div className="flex items-center gap-2 rounded-2xl bg-teal-50 px-3 py-2 text-sm text-teal-900">
                    <FileText size={16} />
                    <span className="min-w-0 flex-1 truncate">{pickedPdf.name}</span>
                    <button type="button" onClick={() => setPickedPdf(null)} aria-label="PDFを外す">
                      <X size={16} />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-slate-300 px-3 py-3 text-sm text-slate-600 hover:bg-slate-50"
                  >
                    <Paperclip size={16} />
                    PDFを添付（15MB以下・任意）
                  </button>
                )}
              </div>
              {banner && <p className="rounded-2xl bg-rose-50 px-3 py-2 text-sm text-rose-700">{banner}</p>}
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-2xl bg-teal-800 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
              >
                {submitting ? <LoaderCircle className="animate-spin" size={16} /> : <Send size={16} />}
                {submitting ? '投稿中...' : '学内限定で公開'}
              </button>
            </form>
          </section>

          {loadingPosts ? (
            <div className="grid place-items-center rounded-3xl bg-white py-16 text-teal-800">
              <LoaderCircle className="animate-spin" />
            </div>
          ) : visiblePosts.length === 0 ? (
            <div className="rounded-3xl bg-white px-6 py-14 text-center shadow-sm ring-1 ring-slate-900/5">
              <MessageCircle className="mx-auto text-slate-300" />
              <p className="mt-3 font-bold">一致する投稿がありません</p>
              <p className="mt-1 text-sm text-slate-500">検索ワードやカテゴリを変えるか、最初の質問を投稿してみてください。</p>
            </div>
          ) : (
            visiblePosts.map((post) => {
              const meta = COMMUNITY_CATEGORIES.find((category) => category.id === post.category) || COMMUNITY_CATEGORIES[4];
              const Icon = CATEGORY_ICONS[meta.id];
              const mine = isMyContent(post.userId, post.authorNickname, session, Boolean(post.isSeed || post.id.startsWith('seed_')));
              return (
                <article key={post.id} className="rounded-3xl bg-white p-4 shadow-sm ring-1 ring-slate-900/5 sm:p-5">
                  <div className="flex items-start justify-between gap-3">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-800">
                      <Icon size={13} />
                      {meta.label}
                    </span>
                    <div className="flex items-center gap-2">
                      {(post.isSeed || post.id.startsWith('seed_')) && (
                        <span className="rounded-full bg-amber-50 px-2 py-1 text-[11px] font-semibold text-amber-800">サンプル</span>
                      )}
                      {mine && (
                        <button
                          type="button"
                          onClick={() => setConfirmState({ kind: 'post', postId: post.id, label: 'この投稿を削除しますか？' })}
                          className="rounded-full p-1.5 text-rose-500 hover:bg-rose-50"
                          aria-label="投稿を削除"
                        >
                          <Trash2 size={15} />
                        </button>
                      )}
                    </div>
                  </div>
                  <h3 className="mt-3 text-base font-bold leading-7 sm:text-lg">{post.title}</h3>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-slate-700">{post.body}</p>
                  {(post.attachmentUrl || post.attachmentPdfUrl) && (
                    <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                      {post.attachmentUrl && (
                        <a
                          href={post.attachmentUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex min-w-0 items-center gap-2 rounded-2xl bg-slate-50 px-3 py-2 text-sm text-teal-800 ring-1 ring-slate-200"
                        >
                          <Link2 size={14} />
                          <span className="truncate">参考リンク</span>
                        </a>
                      )}
                      {post.attachmentPdfUrl && (
                        <a
                          href={post.attachmentPdfUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex min-w-0 items-center gap-2 rounded-2xl bg-slate-50 px-3 py-2 text-sm text-teal-800 ring-1 ring-slate-200"
                        >
                          <FileText size={14} />
                          <span className="truncate">{post.attachmentPdfName || '添付PDF'}</span>
                        </a>
                      )}
                    </div>
                  )}
                  <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                    <span className="font-semibold text-slate-700">{post.authorNickname}</span>
                    <span className="truncate">{post.authorBadge}</span>
                    <span>{formatRelativeTime(post.createdAt)}</span>
                  </div>
                  <div className="mt-3 flex gap-2">
                    <button
                      type="button"
                      onClick={() => void toggleLike(post.id)}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${
                        post.likedByMe ? 'bg-teal-800 text-white' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      <ThumbsUp size={13} />
                      {post.likes}
                    </button>
                    <button
                      type="button"
                      onClick={() => setOpenReplyId((current) => (current === post.id ? null : post.id))}
                      className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600"
                    >
                      <MessageCircle size={13} />
                      返信 {post.replies.length}
                    </button>
                  </div>

                  {(post.replies.length > 0 || openReplyId === post.id) && (
                    <div className="mt-4 space-y-3 border-t border-slate-100 pt-4">
                      {post.replies.map((reply) => {
                        const ownReply = isMyContent(reply.userId, reply.authorNickname, session);
                        return (
                          <div key={reply.id} className="rounded-2xl bg-slate-50 px-3 py-3">
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-xs text-slate-500">
                                <span className="font-semibold text-slate-800">{reply.authorNickname}</span>
                                <span className="mx-1">·</span>
                                {reply.authorBadge}
                                <span className="mx-1">·</span>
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
                                  className="text-rose-500"
                                >
                                  <Trash2 size={13} />
                                </button>
                              )}
                            </div>
                            <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-700">{reply.body}</p>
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
                            className="min-w-0 flex-1 rounded-2xl border border-slate-200 px-3 py-2.5 text-sm outline-none ring-teal-700/20 focus:ring-4"
                          />
                          <button type="submit" className="rounded-2xl bg-teal-800 px-4 py-2.5 text-sm font-semibold text-white">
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

        <aside className="hidden space-y-4 xl:block xl:sticky xl:top-20 xl:self-start">
          <section className="rounded-3xl bg-white p-4 shadow-sm ring-1 ring-slate-900/5">
            <p className="text-sm font-bold">このルームの使い方</p>
            <ul className="mt-3 space-y-3 text-sm leading-6 text-slate-600">
              <li>投稿は同じ学校ドメインのメンバーにだけ届きます。</li>
              <li>過去問PDFは15MBまで。参考URLも一緒に付けられます。</li>
              <li>人気順はいいね数、同数なら新しい投稿が上です。</li>
              <li>自分の投稿と返信だけ削除できます。</li>
            </ul>
          </section>
          <section className="rounded-3xl bg-amber-50 p-4 text-sm leading-6 text-amber-950 ring-1 ring-amber-200">
            個人情報や未公開の入試問題の無断転載は避け、出典が分かる形で共有してください。
          </section>
        </aside>
      </div>

      {confirmState && (
        <div className="fixed inset-0 z-30 grid place-items-end bg-slate-950/40 p-4 sm:place-items-center">
          <div className="w-full max-w-sm rounded-3xl bg-white p-5 shadow-2xl">
            <p className="font-bold">{confirmState.label}</p>
            <p className="mt-1 text-sm text-slate-500">削除すると元に戻せません。</p>
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" onClick={() => setConfirmState(null)} className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-500">
                キャンセル
              </button>
              <button type="button" onClick={() => void runConfirm()} className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white">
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
      className={`flex shrink-0 items-center justify-between gap-3 rounded-2xl px-3 py-2 text-left text-sm lg:w-full ${
        active ? 'bg-teal-800 text-white' : 'text-slate-700 hover:bg-slate-50'
      }`}
    >
      <span className="inline-flex items-center gap-2 font-medium">
        {icon}
        {label}
      </span>
      <span className={`text-xs ${active ? 'text-teal-100' : 'text-slate-400'}`}>{count}</span>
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
      className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold ${
        active ? 'bg-white text-teal-800 shadow-sm' : 'text-slate-500'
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
        className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none ring-teal-700/20 focus:ring-4"
      />
    </label>
  );
}
