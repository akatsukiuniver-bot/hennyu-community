export interface SchoolSession {
  email: string;
  schoolDomain: string;
  schoolName: string;
  nickname: string;
  department: string;
  targetUniversity: string;
  accessToken?: string;
  refreshToken?: string;
  userId?: string;
  isDemo?: boolean;
  verifiedAt: string;
}

export type CommunityCategory = 'past_exam' | 'recommendation' | 'english' | 'target_univ' | 'general';

export const COMMUNITY_CATEGORIES: { id: CommunityCategory; label: string }[] = [
  { id: 'past_exam', label: '過去問・授業' },
  { id: 'recommendation', label: '研究室・推薦' },
  { id: 'english', label: 'TOEIC・英語' },
  { id: 'target_univ', label: '志望校別' },
  { id: 'general', label: '雑談・募集' },
];

export interface CommunityReply {
  id: string;
  userId?: string;
  authorNickname: string;
  authorBadge: string;
  body: string;
  createdAt: string;
}

export interface CommunityPost {
  id: string;
  userId?: string;
  isSeed?: boolean;
  schoolDomain: string;
  category: CommunityCategory;
  authorNickname: string;
  authorBadge: string;
  title: string;
  body: string;
  attachmentUrl?: string;
  attachmentPdfUrl?: string;
  attachmentPdfName?: string;
  likes: number;
  likedByMe?: boolean;
  replies: CommunityReply[];
  createdAt: string;
}

export interface PdfAttachment {
  name: string;
  mimeType?: string;
  file: File;
}

const SESSION_KEY = 'hennyu_school_community_session_v1';
const LOCAL_POSTS_KEY = 'hennyu_school_community_local_posts_v2';
const LIKED_POSTS_KEY = 'hennyu_school_community_liked_posts_v1';
export const SESSION_REFRESH_MS = 40 * 60 * 1000;
export const PDF_MAX_BYTES = 15 * 1024 * 1024;

const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL || '').replace(/\/$/, '');
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

export const isSupabaseConfigured = (): boolean =>
  Boolean(SUPABASE_URL && SUPABASE_ANON_KEY && SUPABASE_URL.startsWith('https://'));

const KOSEN_NAME_MAP: Record<string, string> = {
  'hakodate-ct.ac.jp': '函館工業高等専門学校',
  'tomakomai-ct.ac.jp': '苫小牧工業高等専門学校',
  'kushiro-ct.ac.jp': '釧路工業高等専門学校',
  'asahikawa-ct.ac.jp': '旭川工業高等専門学校',
  'hachinohe-ct.ac.jp': '八戸工業高等専門学校',
  'ichinoseki.ac.jp': '一関工業高等専門学校',
  'sendai-nct.ac.jp': '仙台高等専門学校',
  'akita-nct.ac.jp': '秋田工業高等専門学校',
  'tsuruoka-nct.ac.jp': '鶴岡工業高等専門学校',
  'fukushima-nct.ac.jp': '福島工業高等専門学校',
  'ibaraki-ct.ac.jp': '茨城工業高等専門学校',
  'oyama-ct.ac.jp': '小山工業高等専門学校',
  'gunma-ct.ac.jp': '群馬工業高等専門学校',
  'kisarazu.ac.jp': '木更津工業高等専門学校',
  'tokyo-ct.ac.jp': '東京工業高等専門学校',
  'tokyo.kosen-ac.jp': '東京工業高等専門学校',
  'nagaoka-ct.ac.jp': '長岡工業高等専門学校',
  'nc-toyama.ac.jp': '富山高等専門学校',
  'ishikawa-nct.ac.jp': '石川工業高等専門学校',
  'fukui-nct.ac.jp': '福井工業高等専門学校',
  'nagano-nct.ac.jp': '長野工業高等専門学校',
  'gifu-nct.ac.jp': '岐阜工業高等専門学校',
  'numazu-ct.ac.jp': '沼津工業高等専門学校',
  'toyota-ct.ac.jp': '豊田工業高等専門学校',
  'suzuka-ct.ac.jp': '鈴鹿工業高等専門学校',
  'maizuru-ct.ac.jp': '舞鶴工業高等専門学校',
  'akashi.ac.jp': '明石工業高等専門学校',
  'nara-k.ac.jp': '奈良工業高等専門学校',
  'wakayama-nct.ac.jp': '和歌山工業高等専門学校',
  'yonago-k.ac.jp': '米子工業高等専門学校',
  'matsue-ct.ac.jp': '松江工業高等専門学校',
  'tsuyama-ct.ac.jp': '津山工業高等専門学校',
  'hiroshima-cmt.ac.jp': '広島商船高等専門学校',
  'kure-nct.ac.jp': '呉工業高等専門学校',
  'tokuyama.ac.jp': '徳山工業高等専門学校',
  'ube-k.ac.jp': '宇部工業高等専門学校',
  'oshima-k.ac.jp': '大島商船高等専門学校',
  'anan-nct.ac.jp': '阿南工業高等専門学校',
  'kagawa-nct.ac.jp': '香川高等専門学校',
  'niihama-nct.ac.jp': '新居浜工業高等専門学校',
  'yuge.ac.jp': '弓削商船高等専門学校',
  'kochi-ct.ac.jp': '高知工業高等専門学校',
  'kurume-nct.ac.jp': '久留米工業高等専門学校',
  'ariake-nct.ac.jp': '有明工業高等専門学校',
  'kct.ac.jp': '北九州工業高等専門学校',
  'sasebo.ac.jp': '佐世保工業高等専門学校',
  'kumamoto-nct.ac.jp': '熊本高等専門学校',
  'oita-ct.ac.jp': '大分工業高等専門学校',
  'miyakonojo-nct.ac.jp': '都城工業高等専門学校',
  'kagoshima-ct.ac.jp': '鹿児島工業高等専門学校',
  'okinawa-ct.ac.jp': '沖縄工業高等専門学校',
};

export function validateAcademicEmail(rawEmail: string): {
  valid: boolean;
  schoolDomain: string;
  schoolName: string;
  error?: string;
} {
  const email = rawEmail.trim().toLowerCase();
  const match = email.match(/^[^\s@]+@([a-z0-9.-]+\.[a-z]{2,})$/);
  if (!match) {
    return { valid: false, schoolDomain: '', schoolName: '', error: '正しいメールアドレス形式で入力してください。' };
  }
  const fullHost = match[1];
  const parts = fullHost.split('.');
  let schoolDomain = fullHost;
  if ((fullHost.endsWith('.kosen-ac.jp') || fullHost.endsWith('.ac.jp') || fullHost.endsWith('.ed.jp')) && parts.length >= 3) {
    schoolDomain = parts.slice(-3).join('.');
  } else {
    return {
      valid: false,
      schoolDomain: '',
      schoolName: '',
      error: '学内専用ドメイン（*.ac.jp / *.ed.jp）のメールアドレスのみ利用できます。',
    };
  }

  const ALLOWED_SCHOOL_DOMAINS = ['maizuru-ct.ac.jp'];
  if (!ALLOWED_SCHOOL_DOMAINS.includes(schoolDomain)) {
    return {
      valid: false,
      schoolDomain: '',
      schoolName: '',
      error: 'このコミュニティは舞鶴工業高等専門学校の学生専用です。対象外のメールアドレスは利用できません。',
    };
  }

  if (KOSEN_NAME_MAP[schoolDomain]) {
    return { valid: true, schoolDomain, schoolName: KOSEN_NAME_MAP[schoolDomain] };
  }
  if (schoolDomain.endsWith('.kosen-ac.jp')) {
    const campus = schoolDomain.replace('.kosen-ac.jp', '').toUpperCase();
    return { valid: true, schoolDomain, schoolName: `${campus}高専（学内限定）` };
  }
  const shortCode = schoolDomain.replace(/\.(ac|ed)\.jp$/, '').toUpperCase();
  return { valid: true, schoolDomain, schoolName: `${shortCode} 学内限定ルーム` };
}

export function getSavedSchoolSession(): SchoolSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as SchoolSession) : null;
  } catch {
    return null;
  }
}

export function saveSchoolSession(session: SchoolSession | null): void {
  if (!session) {
    localStorage.removeItem(SESSION_KEY);
  } else {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  }
}

function likedKey(session: SchoolSession): string {
  return `${LIKED_POSTS_KEY}_${session.schoolDomain}_${session.userId || session.email}`;
}

function readLikedIds(session: SchoolSession): Set<string> {
  try {
    const raw = localStorage.getItem(likedKey(session));
    const parsed = raw ? (JSON.parse(raw) as string[]) : [];
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch {
    return new Set();
  }
}

function writeLikedIds(session: SchoolSession, ids: Set<string>): void {
  localStorage.setItem(likedKey(session), JSON.stringify([...ids]));
}

export async function sendSchoolOtpCode(email: string): Promise<{ ok: boolean; isDemoMode: boolean; message: string }> {
  const check = validateAcademicEmail(email);
  if (!check.valid) {
    return { ok: false, isDemoMode: false, message: check.error || '無効なメールアドレスです。' };
  }

  if (!isSupabaseConfigured()) {
    return {
      ok: true,
      isDemoMode: true,
      message: `【プレビューモード】${check.schoolName} 宛の認証準備が完了しました。確認コード「123456」を入力してください。`,
    };
  }

  try {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/otp`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: SUPABASE_ANON_KEY,
      },
      body: JSON.stringify({
        email: email.trim().toLowerCase(),
        create_user: true,
      }),
    });
    if (!res.ok) {
      const err = (await res.json().catch(() => ({}))) as { msg?: string; error_description?: string };
      return { ok: false, isDemoMode: false, message: err.msg || err.error_description || '確認コード送信に失敗しました。' };
    }
    return {
      ok: true,
      isDemoMode: false,
      message: `${email.trim()} 宛に確認コードを送信しました。学内メールを確認してください。`,
    };
  } catch (e) {
    const message = e instanceof Error ? e.message : '通信エラーが発生しました。';
    return { ok: false, isDemoMode: false, message };
  }
}

export async function verifySchoolOtpCode(params: {
  email: string;
  token: string;
  nickname: string;
  department: string;
  targetUniversity: string;
}): Promise<{ ok: boolean; session?: SchoolSession; message: string }> {
  const check = validateAcademicEmail(params.email);
  if (!check.valid) {
    return { ok: false, message: check.error || '無効なメールアドレスです。' };
  }
  const cleanToken = params.token.replace(/\D/g, '').trim();
  if (cleanToken.length < 6 || cleanToken.length > 8) {
    return { ok: false, message: '6〜8桁の確認コードを入力してください。' };
  }

  if (!isSupabaseConfigured()) {
    if (cleanToken !== '123456') {
      return { ok: false, message: 'プレビューモードの確認コードは「123456」です。' };
    }
    const session: SchoolSession = {
      email: params.email.trim().toLowerCase(),
      schoolDomain: check.schoolDomain,
      schoolName: check.schoolName,
      nickname: params.nickname.trim() || '匿名学生',
      department: params.department.trim() || '4年・本科',
      targetUniversity: params.targetUniversity.trim() || '国公立大学志望',
      isDemo: true,
      verifiedAt: new Date().toISOString(),
    };
    saveSchoolSession(session);
    return { ok: true, session, message: `${check.schoolName} の学内ルームに入室しました。` };
  }

  try {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/verify`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: SUPABASE_ANON_KEY,
      },
      body: JSON.stringify({
        email: params.email.trim().toLowerCase(),
        token: cleanToken,
        type: 'email',
      }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      access_token?: string;
      refresh_token?: string;
      user?: { id?: string };
      msg?: string;
      error_description?: string;
    };
    if (!res.ok || !data.access_token) {
      return { ok: false, message: data.msg || data.error_description || '確認コードが一致しないか期限切れです。' };
    }
    const session: SchoolSession = {
      email: params.email.trim().toLowerCase(),
      schoolDomain: check.schoolDomain,
      schoolName: check.schoolName,
      nickname: params.nickname.trim() || '匿名学生',
      department: params.department.trim() || '4年・本科',
      targetUniversity: params.targetUniversity.trim() || '国公立大学志望',
      accessToken: data.access_token,
      refreshToken: data.refresh_token,
      userId: data.user?.id,
      isDemo: false,
      verifiedAt: new Date().toISOString(),
    };
    saveSchoolSession(session);
    return { ok: true, session, message: `${check.schoolName} の学内認証が完了しました。` };
  } catch (e) {
    const message = e instanceof Error ? e.message : '認証中に通信エラーが発生しました。';
    return { ok: false, message };
  }
}

function buildSeedPosts(session: SchoolSession): CommunityPost[] {
  const now = Date.now();
  return [
    {
      id: `seed_${session.schoolDomain}_1`,
      isSeed: true,
      schoolDomain: session.schoolDomain,
      category: 'past_exam',
      authorNickname: '機械系5年・内定済',
      authorBadge: `${session.schoolName} / 東北大・技科大受験`,
      title: '専門科目の過去問（過去5年分）の解き方と出題傾向メモ',
      body: 'うちの学校の授業進度だと熱力学の後半と流体力学の境界層が5年夏まで終わらないので、4年春休み中に『編入数学徹底研究』と合わせて先取りしておくのがおすすめです。',
      likes: 12,
      replies: [
        {
          id: 'rep_1',
          authorNickname: '電気情報4年',
          authorBadge: '4年・本科',
          body: 'めちゃくちゃ助かります。授業進度とのギャップが一番不安だったので春休みから先取り始めます。',
          createdAt: new Date(now - 3600 * 1000 * 3).toISOString(),
        },
      ],
      createdAt: new Date(now - 3600 * 1000 * 8).toISOString(),
    },
    {
      id: `seed_${session.schoolDomain}_2`,
      isSeed: true,
      schoolDomain: session.schoolDomain,
      category: 'english',
      authorNickname: '情報系4年',
      authorBadge: '4年 / TOEIC 730点目標',
      title: '今週末の公開テスト受ける人いますか？スコア共有しましょう',
      body: '学内図書館の自習スペースで毎日17時〜18時半まで金フレと公式問題集やってます。現在680点台で、出願までに750点に乗せたいです。',
      likes: 5,
      replies: [],
      createdAt: new Date(now - 3600 * 1000 * 22).toISOString(),
    },
  ];
}

function isJwtExpired(token?: string): boolean {
  if (!token) return true;
  try {
    const parts = token.split('.');
    if (parts.length < 2) return false;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    const json = atob(padded);
    const payload = JSON.parse(json) as { exp?: number };
    if (!payload.exp) return false;
    return Date.now() >= (Number(payload.exp) - 60) * 1000;
  } catch {
    return false;
  }
}

function localPostsKey(session: SchoolSession): string {
  return `${LOCAL_POSTS_KEY}_${session.schoolDomain}`;
}

function applyLikedFlags(session: SchoolSession, posts: CommunityPost[]): CommunityPost[] {
  const liked = readLikedIds(session);
  return posts.map((post) => ({ ...post, likedByMe: liked.has(post.id) }));
}

export function toggleLikedFlag(session: SchoolSession, postId: string, liked: boolean): void {
  const ids = readLikedIds(session);
  if (liked) ids.add(postId);
  else ids.delete(postId);
  writeLikedIds(session, ids);
}

export async function refreshSchoolSession(session: SchoolSession, force = false): Promise<SchoolSession> {
  const latest = getSavedSchoolSession() ?? session;
  if (!isSupabaseConfigured() || !latest.refreshToken || latest.isDemo) {
    return latest;
  }
  if (!force && latest.accessToken && !isJwtExpired(latest.accessToken)) {
    return latest;
  }
  try {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: SUPABASE_ANON_KEY,
      },
      body: JSON.stringify({ refresh_token: latest.refreshToken }),
    });
    if (!res.ok) return latest;
    const data = (await res.json()) as { access_token?: string; refresh_token?: string; user?: { id?: string } };
    if (!data.access_token) return latest;
    const updated: SchoolSession = {
      ...latest,
      accessToken: data.access_token,
      refreshToken: data.refresh_token || latest.refreshToken,
      userId: data.user?.id || latest.userId,
    };
    saveSchoolSession(updated);
    return updated;
  } catch {
    return latest;
  }
}

export async function refreshStoredSession(force = false): Promise<SchoolSession | null> {
  const session = getSavedSchoolSession();
  if (!session) return null;
  return refreshSchoolSession(session, force);
}

async function authHeaders(session: SchoolSession): Promise<Record<string, string>> {
  const active = await refreshSchoolSession(session, false);
  return {
    apikey: SUPABASE_ANON_KEY,
    Authorization: `Bearer ${active.accessToken || ''}`,
  };
}

function mapRow(row: Record<string, unknown>, fallbackSchool: string): CommunityPost {
  const replies = Array.isArray(row.replies) ? (row.replies as CommunityReply[]) : [];
  return {
    id: String(row.id),
    userId: row.user_id ? String(row.user_id) : undefined,
    isSeed: false,
    schoolDomain: String(row.school_domain || fallbackSchool),
    category: (row.category as CommunityCategory) || 'general',
    authorNickname: String(row.author_nickname || '匿名学生'),
    authorBadge: String(row.author_badge || fallbackSchool),
    title: String(row.title || ''),
    body: String(row.body || ''),
    attachmentUrl: row.attachment_url ? String(row.attachment_url) : undefined,
    attachmentPdfUrl: row.attachment_pdf_url ? String(row.attachment_pdf_url) : undefined,
    attachmentPdfName: row.attachment_pdf_name ? String(row.attachment_pdf_name) : undefined,
    likes: Number(row.likes || 0),
    replies,
    createdAt: String(row.created_at || new Date().toISOString()),
  };
}

export async function fetchSchoolPosts(session: SchoolSession): Promise<CommunityPost[]> {
  const activeSession = await refreshSchoolSession(session, false);
  if (isSupabaseConfigured() && activeSession.accessToken) {
    try {
      const res = await fetch(
        `${SUPABASE_URL}/rest/v1/school_posts?school_domain=eq.${encodeURIComponent(activeSession.schoolDomain)}&order=created_at.desc`,
        { headers: await authHeaders(activeSession) },
      );
      if (res.ok) {
        const rows = (await res.json()) as Record<string, unknown>[];
        if (Array.isArray(rows)) {
          const posts = rows.length === 0 ? buildSeedPosts(activeSession) : rows.map((row) => mapRow(row, activeSession.schoolName));
          return applyLikedFlags(activeSession, posts);
        }
      }
    } catch {
      /* fall through to local cache */
    }
  }

  try {
    const raw = localStorage.getItem(localPostsKey(activeSession));
    if (raw) {
      const parsed = JSON.parse(raw) as CommunityPost[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return applyLikedFlags(activeSession, parsed);
      }
    }
    const seeded = buildSeedPosts(activeSession);
    localStorage.setItem(localPostsKey(activeSession), JSON.stringify(seeded));
    return applyLikedFlags(activeSession, seeded);
  } catch {
    return applyLikedFlags(activeSession, buildSeedPosts(activeSession));
  }
}

export async function uploadSchoolAttachmentPdf(
  session: SchoolSession,
  file: PdfAttachment,
): Promise<{ ok: boolean; publicUrl?: string; fileName?: string; error?: string }> {
  if (file.file.size > PDF_MAX_BYTES) {
    return { ok: false, error: 'PDFサイズは15MB以下にしてください。' };
  }
  if (file.file.type && file.file.type !== 'application/pdf') {
    return { ok: false, error: '添付できるのはPDFファイルのみです。' };
  }

  const activeSession = await refreshSchoolSession(session, false);
  const safeName = (file.name || 'document.pdf').replace(/[^a-zA-Z0-9._-]/g, '_');
  const objectPath = `${activeSession.schoolDomain}/${Date.now()}_${safeName}`;

  if (!isSupabaseConfigured() || !activeSession.accessToken) {
    return {
      ok: true,
      publicUrl: URL.createObjectURL(file.file),
      fileName: file.name || 'document.pdf',
    };
  }

  try {
    const doUpload = (token: string) =>
      fetch(`${SUPABASE_URL}/storage/v1/object/school-attachments/${objectPath}`, {
        method: 'POST',
        headers: {
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${token}`,
          'Content-Type': file.mimeType || 'application/pdf',
          'x-upsert': 'true',
        },
        body: file.file,
      });

    let uploadRes = await doUpload(activeSession.accessToken);
    if (!uploadRes.ok && (uploadRes.status === 401 || uploadRes.status === 403)) {
      const refreshed = await refreshSchoolSession(activeSession, true);
      if (refreshed.accessToken) {
        uploadRes = await doUpload(refreshed.accessToken);
      }
    }

    if (!uploadRes.ok) {
      const errText = await uploadRes.text().catch(() => '');
      return {
        ok: false,
        error: `PDFのアップロードに失敗しました (HTTP ${uploadRes.status}): ${errText || 'Storageバケット設定を確認してください'}`,
      };
    }

    const publicUrl = `${SUPABASE_URL}/storage/v1/object/public/school-attachments/${objectPath}`;
    return { ok: true, publicUrl, fileName: file.name || 'document.pdf' };
  } catch (e) {
    const message = e instanceof Error ? e.message : '不明なエラー';
    return { ok: false, error: `PDFアップロード中にエラーが発生しました: ${message}` };
  }
}

export async function createSchoolPost(
  session: SchoolSession,
  input: {
    title: string;
    body: string;
    category?: CommunityCategory;
    attachmentUrl?: string;
    attachmentPdfUrl?: string;
    attachmentPdfName?: string;
  },
): Promise<{ posts: CommunityPost[]; error?: string }> {
  const activeSession = await refreshSchoolSession(session, false);
  const authorBadge = `${activeSession.department} / ${activeSession.targetUniversity}`;
  const cleanUrl = (input.attachmentUrl || '').trim();
  const normalizedUrl = cleanUrl ? (/^https?:\/\//i.test(cleanUrl) ? cleanUrl : `https://${cleanUrl}`) : undefined;

  const newPost: CommunityPost = {
    id: `post_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    userId: activeSession.userId,
    isSeed: false,
    schoolDomain: activeSession.schoolDomain,
    category: input.category || 'general',
    authorNickname: activeSession.nickname,
    authorBadge,
    title: input.title.trim(),
    body: input.body.trim(),
    attachmentUrl: normalizedUrl,
    attachmentPdfUrl: input.attachmentPdfUrl,
    attachmentPdfName: input.attachmentPdfName,
    likes: 0,
    replies: [],
    createdAt: new Date().toISOString(),
  };

  if (isSupabaseConfigured() && activeSession.accessToken) {
    try {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/school_posts`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(await authHeaders(activeSession)),
          Prefer: 'return=minimal',
        },
        body: JSON.stringify({
          school_domain: activeSession.schoolDomain,
          user_id: activeSession.userId,
          category: newPost.category,
          author_nickname: newPost.authorNickname,
          author_badge: newPost.authorBadge,
          title: newPost.title,
          body: newPost.body,
          attachment_url: newPost.attachmentUrl || null,
          attachment_pdf_url: newPost.attachmentPdfUrl || null,
          attachment_pdf_name: newPost.attachmentPdfName || null,
          likes: 0,
          helpful_count: 0,
          replies: [],
        }),
      });
      if (!res.ok) {
        const errText = await res.text().catch(() => '');
        const current = await fetchSchoolPosts(activeSession);
        return {
          posts: current,
          error: `投稿の保存に失敗しました (HTTP ${res.status}): ${errText || '権限エラーまたはセッション期限切れ'}`,
        };
      }
      return { posts: await fetchSchoolPosts(activeSession) };
    } catch (e) {
      const current = await fetchSchoolPosts(activeSession);
      const message = e instanceof Error ? e.message : '不明なエラー';
      return { posts: current, error: `通信エラーにより投稿できませんでした: ${message}` };
    }
  }

  const current = await fetchSchoolPosts(activeSession);
  const nonSeed = current.filter((post) => !post.isSeed && !post.id.startsWith('seed_'));
  const next = [newPost, ...nonSeed];
  localStorage.setItem(localPostsKey(activeSession), JSON.stringify(next));
  return { posts: applyLikedFlags(activeSession, next) };
}

function isRemotePostId(postId: string): boolean {
  return !postId.startsWith('seed_') && !postId.startsWith('post_');
}

export async function deleteSchoolPost(
  session: SchoolSession,
  postId: string,
  currentPosts: CommunityPost[],
): Promise<CommunityPost[]> {
  const activeSession = await refreshSchoolSession(session, false);
  if (isSupabaseConfigured() && activeSession.accessToken && isRemotePostId(postId)) {
    try {
      await fetch(`${SUPABASE_URL}/rest/v1/school_posts?id=eq.${encodeURIComponent(postId)}`, {
        method: 'DELETE',
        headers: await authHeaders(activeSession),
      });
      return await fetchSchoolPosts(activeSession);
    } catch {
      /* keep local fallback */
    }
  }
  const filtered = currentPosts.filter((post) => post.id !== postId);
  const next = filtered.length > 0 ? filtered : buildSeedPosts(activeSession);
  localStorage.setItem(localPostsKey(activeSession), JSON.stringify(next));
  return applyLikedFlags(activeSession, next);
}

export async function updateSchoolPostsLocalOrRemote(
  session: SchoolSession,
  updatedPosts: CommunityPost[],
  targetPost?: CommunityPost,
): Promise<CommunityPost[]> {
  const activeSession = await refreshSchoolSession(session, false);
  if (isSupabaseConfigured() && activeSession.accessToken && targetPost && !targetPost.isSeed && isRemotePostId(targetPost.id)) {
    try {
      await fetch(`${SUPABASE_URL}/rest/v1/school_posts?id=eq.${encodeURIComponent(targetPost.id)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(await authHeaders(activeSession)),
          Prefer: 'return=minimal',
        },
        body: JSON.stringify({
          likes: targetPost.likes,
          replies: targetPost.replies,
        }),
      });
    } catch {
      /* local copy still updates */
    }
  }
  localStorage.setItem(localPostsKey(activeSession), JSON.stringify(updatedPosts));
  return updatedPosts;
}

export async function fetchSchoolMemberCount(session: SchoolSession): Promise<number> {
  const activeSession = await refreshSchoolSession(session, false);
  if (!isSupabaseConfigured() || !activeSession.accessToken) {
    return 1;
  }
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/get_school_member_count`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(await authHeaders(activeSession)),
      },
      body: JSON.stringify({ target_domain: activeSession.schoolDomain }),
    });
    if (res.ok) {
      const count = (await res.json()) as unknown;
      if (typeof count === 'number' && count >= 1) return count;
    }
  } catch {
    /* default */
  }
  return 1;
}

export function formatRelativeTime(isoString?: string): string {
  if (!isoString) return '';
  const ts = new Date(isoString).getTime();
  if (Number.isNaN(ts)) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return 'たった今';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}分前`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour}時間前`;
  const diffDay = Math.floor(diffHour / 24);
  if (diffDay < 14) return `${diffDay}日前`;
  const date = new Date(ts);
  return `${date.getFullYear()}/${date.getMonth() + 1}/${date.getDate()}`;
}
