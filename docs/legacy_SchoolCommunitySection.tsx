import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { Ionicons } from '@expo/vector-icons';
import {
  COMMUNITY_CATEGORIES,
  CommunityCategory,
  CommunityPost,
  createSchoolPost,
  deleteSchoolPost,
  fetchSchoolMemberCount,
  fetchSchoolPosts,
  getSavedSchoolSession,
  isSupabaseConfigured,
  saveSchoolSession,
  SchoolSession,
  sendSchoolOtpCode,
  refreshSchoolSession,
  updateSchoolPostsLocalOrRemote,
  uploadSchoolAttachmentPdf,
  validateAcademicEmail,
  verifySchoolOtpCode,
} from '../lib/supabaseSchoolClient';

interface Props {
  isDarkTheme?: boolean;
  currentToeicScore?: number;
  targetUniversities?: string[];
}

function formatRelativeTime(isoString?: string): string {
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
  const d = new Date(ts);
  return `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}`;
}

export default function SchoolCommunitySection({
  isDarkTheme = false,
  targetUniversities = [],
}: Props) {
  const [session, setSession] = useState<SchoolSession | null>(null);
  const [loadingSession, setLoadingSession] = useState(true);

  // 認証フォーム状態
  const [emailInput, setEmailInput] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpInput, setOtpInput] = useState('');
  const [nicknameInput, setNicknameInput] = useState('');
  const [deptInput, setDeptInput] = useState('4年・本科');
  const [authLoading, setAuthLoading] = useState(false);
  const [authMessage, setAuthMessage] = useState('');

  // 表示名編集状態
  const [editingProfile, setEditingProfile] = useState(false);
  const [editNickname, setEditNickname] = useState('');
  const [editDept, setEditDept] = useState('');

  // コミュニティ画面状態
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [memberCount, setMemberCount] = useState<number>(1);
  const [loadingPosts, setLoadingPosts] = useState(false);
  const [composerOpen, setComposerOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<'all' | CommunityCategory>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'popular'>('newest');
  const [searchQuery, setSearchQuery] = useState('');
  const [refreshingPosts, setRefreshingPosts] = useState(false);
  const [postCategory, setPostCategory] = useState<CommunityCategory>('past_exam');
  const [postTitle, setPostTitle] = useState('');
  const [postBody, setPostBody] = useState('');
  const [postUrl, setPostUrl] = useState('');
  const [pickedPdf, setPickedPdf] = useState<{ uri: string; name: string; mimeType?: string; webFile?: any } | null>(null);
  const [submittingPost, setSubmittingPost] = useState(false);

  // 返信入力状態
  const [openReplyPostId, setOpenReplyPostId] = useState<string | null>(null);
  const [replyTextMap, setReplyTextMap] = useState<Record<string, string>>({});

  const previewDomainInfo = useMemo(() => validateAcademicEmail(emailInput), [emailInput]);

  useEffect(() => {
    (async () => {
      const saved = await getSavedSchoolSession();
      if (saved) {
        setSession(saved);
        setEditNickname(saved.nickname);
        setEditDept(saved.department);
        setLoadingPosts(true);
        const [list, count] = await Promise.all([fetchSchoolPosts(saved), fetchSchoolMemberCount(saved)]);
        setPosts(list);
        setMemberCount(count);
        setLoadingPosts(false);
      }
      setLoadingSession(false);
    })();
  }, []);

  const handleSendOtp = async () => {
    setAuthLoading(true);
    setAuthMessage('');
    const res = await sendSchoolOtpCode(emailInput);
    setAuthLoading(false);
    setAuthMessage(res.message);
    if (res.ok) {
      setOtpSent(true);
      if (res.isDemoMode) {
        setOtpInput('123456');
      }
    }
  };

  const handleVerifyOtp = async () => {
    setAuthLoading(true);
    const primaryTarget = targetUniversities.find((u) => u && u.trim()) || '国公立大学志望';
    const res = await verifySchoolOtpCode({
      email: emailInput,
      token: otpInput,
      nickname: nicknameInput || '匿名高専生',
      department: deptInput || '4年・本科',
      targetUniversity: primaryTarget,
    });
    setAuthLoading(false);
    if (!res.ok || !res.session) {
      Alert.alert('認証エラー', res.message);
      return;
    }
    setSession(res.session);
    setEditNickname(res.session.nickname);
    setEditDept(res.session.department);
    setLoadingPosts(true);
    const [list, count] = await Promise.all([fetchSchoolPosts(res.session), fetchSchoolMemberCount(res.session)]);
    setPosts(list);
    setMemberCount(count);
    setLoadingPosts(false);
  };

  const handleDemoQuickStart = () => {
    const demoEmail = 's23001@tokyo.kosen-ac.jp';
    setEmailInput(demoEmail);
    setOtpSent(true);
    setOtpInput('123456');
    setAuthMessage('【プレビューモード】東京工業高等専門学校 のデモ学生として入室できます。「認証して学内ルームへ入る」を押してください。');
  };

  const handleSaveProfile = async () => {
    if (!session) return;
    const updated: SchoolSession = {
      ...session,
      nickname: editNickname.trim() || '匿名高専生',
      department: editDept.trim() || '4年・本科',
    };
    await saveSchoolSession(updated);
    setSession(updated);
    setEditingProfile(false);
  };

  const handleRefreshPosts = async () => {
    if (!session || refreshingPosts) return;
    setRefreshingPosts(true);
    const [list, count] = await Promise.all([fetchSchoolPosts(session), fetchSchoolMemberCount(session)]);
    setPosts(list);
    setMemberCount(count);
    setRefreshingPosts(false);
  };

  const handleLogout = async () => {
    await saveSchoolSession(null);
    setSession(null);
    setPosts([]);
    setOtpSent(false);
    setOtpInput('');
    setAuthMessage('');
    setEditingProfile(false);
  };

  const handlePickPdf = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'application/pdf',
        copyToCacheDirectory: true,
        multiple: false,
      });
      if (result.canceled || !result.assets || result.assets.length === 0) return;
      const asset = result.assets[0];
      setPickedPdf({
        uri: asset.uri,
        name: asset.name || 'document.pdf',
        mimeType: asset.mimeType || 'application/pdf',
        webFile: (asset as any).file,
      });
    } catch (e: any) {
      Alert.alert('ファイル選択エラー', e?.message || 'PDFの選択に失敗しました。');
    }
  };

  const handleOpenExternalLink = async (url?: string) => {
    if (!url) return;
    try {
      if (typeof window !== 'undefined' && typeof window.open === 'function') {
        window.open(url, '_blank', 'noopener,noreferrer');
        return;
      }
      await Linking.openURL(url);
    } catch {
      Alert.alert('リンクを開けませんでした', url);
    }
  };

  const handleCreatePost = async () => {
    if (!session) return;
    if (!postTitle.trim() || !postBody.trim()) {
      Alert.alert('入力不足', 'タイトルと本文を入力してください。');
      return;
    }
    setSubmittingPost(true);

    let uploadedPdfUrl: string | undefined;
    let uploadedPdfName: string | undefined;
    if (pickedPdf) {
      const up = await uploadSchoolAttachmentPdf(session, pickedPdf);
      if (!up.ok || !up.publicUrl) {
        setSubmittingPost(false);
        const msg = up.error || 'PDFのアップロードに失敗しました。';
        if (typeof window !== 'undefined' && typeof window.alert === 'function') {
          window.alert(msg);
        } else {
          Alert.alert('アップロードエラー', msg);
        }
        return;
      }
      uploadedPdfUrl = up.publicUrl;
      uploadedPdfName = up.fileName;
    }

    const res = await createSchoolPost(session, {
      title: postTitle,
      body: postBody,
      category: postCategory,
      attachmentUrl: postUrl,
      attachmentPdfUrl: uploadedPdfUrl,
      attachmentPdfName: uploadedPdfName,
    });
    setSubmittingPost(false);
    if (res.error) {
      if (typeof window !== 'undefined' && typeof window.alert === 'function') {
        window.alert(res.error);
      } else {
        Alert.alert('投稿エラー', res.error);
      }
      return;
    }
    setPosts(res.posts);
    setPostTitle('');
    setPostBody('');
    setPostUrl('');
    setPickedPdf(null);
    setComposerOpen(false);
  };
  const toggleLike = async (postId: string) => {
    if (!session) return;
    let changedTarget: CommunityPost | undefined;
    const next = posts.map((p) => {
      if (p.id !== postId) return p;
      const active = !p.likedByMe;
      changedTarget = { ...p, likedByMe: active, likes: Math.max(0, p.likes + (active ? 1 : -1)) };
      return changedTarget;
    });
    setPosts(next);
    await updateSchoolPostsLocalOrRemote(session, next, changedTarget);
  };

  const handleAddReply = async (postId: string) => {
    if (!session) return;
    const text = (replyTextMap[postId] || '').trim();
    if (!text) return;
    let changedTarget: CommunityPost | undefined;
    const next = posts.map((p) => {
      if (p.id !== postId) return p;
      changedTarget = {
        ...p,
        replies: [
          ...p.replies,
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
      return changedTarget;
    });
    setPosts(next);
    setReplyTextMap((prev) => ({ ...prev, [postId]: '' }));
    await updateSchoolPostsLocalOrRemote(session, next, changedTarget);
  };

  const handleDeletePost = (postId: string) => {
    if (!session) return;
    const runDelete = async () => {
      const next = await deleteSchoolPost(session, postId, posts);
      setPosts(next);
    };
    if (typeof window !== 'undefined' && typeof window.confirm === 'function') {
      if (window.confirm('この投稿を削除しますか？')) {
        void runDelete();
      }
      return;
    }
    Alert.alert('投稿の削除', 'この投稿を削除しますか？', [
      { text: 'キャンセル', style: 'cancel' },
      { text: '削除する', style: 'destructive', onPress: () => void runDelete() },
    ]);
  };

  const handleDeleteReply = (postId: string, replyId: string) => {
    if (!session) return;
    const runDeleteReply = async () => {
      let changedTarget: CommunityPost | undefined;
      const next = posts.map((p) => {
        if (p.id !== postId) return p;
        changedTarget = {
          ...p,
          replies: p.replies.filter((r) => r.id !== replyId),
        };
        return changedTarget;
      });
      setPosts(next);
      await updateSchoolPostsLocalOrRemote(session, next, changedTarget);
    };
    if (typeof window !== 'undefined' && typeof window.confirm === 'function') {
      if (window.confirm('この返信を削除しますか？')) {
        void runDeleteReply();
      }
      return;
    }
    Alert.alert('返信の削除', 'この返信を削除しますか？', [
      { text: 'キャンセル', style: 'cancel' },
      { text: '削除する', style: 'destructive', onPress: () => void runDeleteReply() },
    ]);
  };

  const cardBg = isDarkTheme ? '#111827' : '#FFFFFF';
  const subCardBg = isDarkTheme ? '#162032' : '#F8FAFC';
  const borderCol = isDarkTheme ? '#263348' : '#E2E8F0';
  const textMain = isDarkTheme ? '#F8FAFC' : '#0F172A';
  const textSub = isDarkTheme ? '#94A3B8' : '#475569';
  const textMuted = isDarkTheme ? '#64748B' : '#94A3B8';

  const cleanLabel = (label: string) => label.replace(/^[^\p{L}\p{N}]+/u, '').trim();

  if (loadingSession) {
    return (
      <View style={styles.plainWrapper}>
        <ActivityIndicator color="#0D9488" style={{ marginVertical: 24 }} />
      </View>
    );
  }

  // 未認証：学内メールアドレス認証ゲート
  if (!session) {
    return (
      <View style={[styles.authCard, { backgroundColor: cardBg, borderColor: borderCol }]}>
        <View style={styles.headerRow}>
          <View style={styles.lockBadge}>
            <Ionicons name="shield-checkmark-outline" size={13} color="#0D9488" />
            <Text style={styles.lockBadgeText}>学内限定コミュニティ（ドメイン自動認証）</Text>
          </View>
        </View>
        <Text style={[styles.sectionTitle, { color: textMain }]}>
          同じ高専・大学の仲間と編入情報を共有
        </Text>
        <Text style={[styles.sectionDesc, { color: textSub }]}>
          学内専用メールアドレス（*.kosen-ac.jp / *.ac.jp）で認証すると、同じ学校の学生だけが閲覧・投稿できる専用ルームに入室します。
        </Text>

        <View style={[styles.authBox, { backgroundColor: subCardBg, borderColor: borderCol }]}>
          <Text style={[styles.label, { color: textMain }]}>1. 学内メールアドレス</Text>
          <TextInput
            value={emailInput}
            onChangeText={setEmailInput}
            placeholder="例: s23001@tokyo.kosen-ac.jp"
            placeholderTextColor="#64748B"
            autoCapitalize="none"
            keyboardType="email-address"
            style={[styles.input, { color: textMain, borderColor: borderCol, backgroundColor: cardBg }]}
          />

          {previewDomainInfo.valid && (
            <View style={styles.detectedBanner}>
              <Ionicons name="checkmark-circle" size={14} color="#0D9488" />
              <Text style={styles.detectedText}>
                自動判定：{previewDomainInfo.schoolName}（@{previewDomainInfo.schoolDomain}）
              </Text>
            </View>
          )}

          {!otpSent ? (
            <View style={{ gap: 8, marginTop: 10 }}>
              <TouchableOpacity
                onPress={handleSendOtp}
                disabled={authLoading}
                style={styles.primaryBtn}
              >
                <Ionicons name="mail-outline" size={15} color="#FFFFFF" />
                <Text style={styles.primaryBtnText}>
                  {authLoading ? '送信中...' : '学内メールに確認コードを送信'}
                </Text>
              </TouchableOpacity>
              {!isSupabaseConfigured() && (
                <TouchableOpacity
                  onPress={handleDemoQuickStart}
                  style={[styles.secondaryBtn, { borderColor: borderCol }]}
                >
                  <Ionicons name="flask-outline" size={14} color={textSub} />
                  <Text style={[styles.secondaryBtnText, { color: textSub }]}>
                    Supabase未接続のためデモ学内メールで即体験する
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          ) : (
            <View style={{ gap: 8, marginTop: 10 }}>
              <Text style={[styles.label, { color: textMain }]}>2. メールに届いた確認コード</Text>
              <TextInput
                value={otpInput}
                onChangeText={setOtpInput}
                placeholder="123456"
                placeholderTextColor="#64748B"
                keyboardType="number-pad"
                maxLength={8}
                style={[styles.input, { color: textMain, borderColor: borderCol, backgroundColor: cardBg, letterSpacing: 4, fontWeight: '700' }]}
              />
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.label, { color: textMain }]}>匿名ニックネーム</Text>
                  <TextInput
                    value={nicknameInput}
                    onChangeText={setNicknameInput}
                    placeholder="例: 機械4年A"
                    placeholderTextColor="#64748B"
                    style={[styles.input, { color: textMain, borderColor: borderCol, backgroundColor: cardBg }]}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.label, { color: textMain }]}>学科・学年</Text>
                  <TextInput
                    value={deptInput}
                    onChangeText={setDeptInput}
                    placeholder="例: 情報工学科 4年"
                    placeholderTextColor="#64748B"
                    style={[styles.input, { color: textMain, borderColor: borderCol, backgroundColor: cardBg }]}
                  />
                </View>
              </View>
              <TouchableOpacity
                onPress={handleVerifyOtp}
                disabled={authLoading}
                style={styles.primaryBtn}
              >
                <Ionicons name="lock-open-outline" size={15} color="#FFFFFF" />
                <Text style={styles.primaryBtnText}>
                  {authLoading ? '認証中...' : '認証して学内ルームへ入る'}
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {Boolean(authMessage) && (
            <Text style={styles.authInfoText}>{authMessage}</Text>
          )}
        </View>
      </View>
    );
  }

  // 認証済み：外枠なしのフラットで洗練された学内フィード
  return (
    <View style={styles.plainWrapper}>
      {/* ルームヘッダー */}
      <View style={styles.roomTopBar}>
        <View style={{ flex: 1 }}>
          <View style={styles.roomBadgeRow}>
            <View style={styles.verifiedPill}>
              <Ionicons name="school-outline" size={13} color="#FFFFFF" />
              <Text style={styles.verifiedPillText}>
                {session.schoolName} 限定ルーム
              </Text>
            </View>
            <View style={styles.memberCountPill}>
              <Ionicons name="people-outline" size={12} color="#0D9488" />
              <Text style={styles.memberCountText}>参加 {memberCount}人</Text>
            </View>
            {session.isDemo && (
              <View style={styles.demoPill}>
                <Text style={styles.demoPillText}>ローカル試用中</Text>
              </View>
            )}
          </View>
          <Text style={[styles.roomSubText, { color: textSub }]}>
            表示名: {session.nickname}（{session.department}） ・ @{session.schoolDomain}
          </Text>
        </View>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          <TouchableOpacity
            onPress={() => {
              setEditNickname(session.nickname);
              setEditDept(session.department);
              setEditingProfile((v) => !v);
            }}
            style={[styles.iconActionBtn, { borderColor: borderCol, backgroundColor: subCardBg }]}
          >
            <Ionicons name="person-outline" size={12} color={textSub} />
            <Text style={{ fontSize: 11, color: textSub, fontWeight: '600' }}>表示名</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={handleLogout}
            style={[styles.iconActionBtn, { borderColor: borderCol, backgroundColor: subCardBg }]}
          >
            <Ionicons name="log-out-outline" size={12} color={textSub} />
            <Text style={{ fontSize: 11, color: textSub, fontWeight: '600' }}>退出</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* 表示名インライン編集パネル */}
      {editingProfile && (
        <View style={[styles.composerBox, { backgroundColor: subCardBg, borderColor: borderCol }]}>
          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.label, { color: textMain }]}>匿名ニックネーム</Text>
              <TextInput
                value={editNickname}
                onChangeText={setEditNickname}
                placeholder="例: 機械4年A"
                placeholderTextColor="#64748B"
                style={[styles.input, { color: textMain, borderColor: borderCol, backgroundColor: cardBg }]}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.label, { color: textMain }]}>学科・学年</Text>
              <TextInput
                value={editDept}
                onChangeText={setEditDept}
                placeholder="例: 情報工学科 4年"
                placeholderTextColor="#64748B"
                style={[styles.input, { color: textMain, borderColor: borderCol, backgroundColor: cardBg }]}
              />
            </View>
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <TouchableOpacity onPress={handleSaveProfile} style={[styles.primaryBtn, { flex: 1, paddingVertical: 8 }]}>
              <Text style={styles.primaryBtnText}>保存する</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setEditingProfile(false)}
              style={[styles.secondaryBtn, { borderColor: borderCol, paddingVertical: 8 }]}
            >
              <Text style={[styles.secondaryBtnText, { color: textSub }]}>キャンセル</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* スリム入力バー風トリガー ＋ 更新ボタン */}
      <View style={{ flexDirection: 'row', gap: 8, marginBottom: 10 }}>
        <TouchableOpacity
          onPress={() => setComposerOpen((v) => !v)}
          activeOpacity={0.8}
          style={[
            styles.composeTriggerBar,
            {
              backgroundColor: composerOpen ? '#0D94881A' : subCardBg,
              borderColor: composerOpen ? '#0D9488' : borderCol,
            },
          ]}
        >
          <Ionicons
            name={composerOpen ? 'close-circle-outline' : 'create-outline'}
            size={16}
            color={composerOpen ? '#0D9488' : textSub}
          />
          <Text
            style={{
              flex: 1,
              fontSize: 12.5,
              fontWeight: '600',
              color: composerOpen ? '#0D9488' : textSub,
            }}
            numberOfLines={1}
          >
            {composerOpen ? '投稿フォームを閉じる' : '学内の仲間に質問・情報を共有する...'}
          </Text>
          {!composerOpen && (
            <View style={styles.composeBadge}>
              <Text style={styles.composeBadgeText}>投稿</Text>
            </View>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          onPress={handleRefreshPosts}
          disabled={refreshingPosts}
          style={[styles.refreshIconBtn, { borderColor: borderCol, backgroundColor: subCardBg }]}
        >
          <Ionicons
            name="refresh-outline"
            size={16}
            color={refreshingPosts ? '#0D9488' : textMain}
          />
        </TouchableOpacity>
      </View>

      {/* 新規投稿フォーム */}
      {composerOpen && (
        <View style={[styles.composerBox, { backgroundColor: subCardBg, borderColor: '#0D948866' }]}>
          <Text style={[styles.label, { color: textMain }]}>カテゴリを選択</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 6, paddingBottom: 8 }}
          >
            {COMMUNITY_CATEGORIES.map((cat) => {
              const active = postCategory === cat.id;
              return (
                <TouchableOpacity
                  key={cat.id}
                  onPress={() => setPostCategory(cat.id)}
                  style={[
                    styles.catChip,
                    {
                      borderColor: active ? '#0D9488' : borderCol,
                      backgroundColor: active ? '#0D9488' : cardBg,
                    },
                  ]}
                >
                  <Text style={{ fontSize: 11.5, fontWeight: '700', color: active ? '#FFFFFF' : textSub }}>
                    {cleanLabel(cat.label)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
          <TextInput
            value={postTitle}
            onChangeText={setPostTitle}
            placeholder="タイトル（例：〇〇大学の専門試問の傾向について）"
            placeholderTextColor="#64748B"
            style={[styles.input, { color: textMain, borderColor: borderCol, backgroundColor: cardBg, marginBottom: 8 }]}
          />
          <TextInput
            value={postBody}
            onChangeText={setPostBody}
            placeholder="同じ学校の先輩・同期に共有したい情報や質問を書いてください..."
            placeholderTextColor="#64748B"
            multiline
            numberOfLines={3}
            style={[styles.input, { color: textMain, borderColor: borderCol, backgroundColor: cardBg, minHeight: 74, textAlignVertical: 'top', marginBottom: 8 }]}
          />

          {/* URL添付入力 */}
          <View style={[styles.attachInputRow, { borderColor: borderCol, backgroundColor: cardBg }]}>
            <Ionicons name="link-outline" size={15} color="#0D9488" />
            <TextInput
              value={postUrl}
              onChangeText={setPostUrl}
              placeholder="参考URLを添付（任意：例 https://...）"
              placeholderTextColor="#64748B"
              autoCapitalize="none"
              keyboardType="url"
              style={[styles.attachTextInput, { color: textMain }]}
            />
            {postUrl.trim().length > 0 && (
              <TouchableOpacity onPress={() => setPostUrl('')}>
                <Ionicons name="close-circle" size={15} color={textMuted} />
              </TouchableOpacity>
            )}
          </View>

          {/* PDF添付ボタン・選択済み表示 */}
          <View style={{ marginBottom: 10 }}>
            {!pickedPdf ? (
              <TouchableOpacity
                onPress={handlePickPdf}
                style={[styles.pdfPickBtn, { borderColor: borderCol, backgroundColor: cardBg }]}
              >
                <Ionicons name="document-attach-outline" size={15} color="#0D9488" />
                <Text style={{ fontSize: 12, fontWeight: '600', color: textSub }}>
                  PDF資料・過去問を添付する（15MBまで・任意）
                </Text>
              </TouchableOpacity>
            ) : (
              <View style={[styles.pickedPdfChip, { borderColor: '#0D948866', backgroundColor: '#0D948814' }]}>
                <Ionicons name="document-text" size={16} color="#0D9488" />
                <Text style={{ flex: 1, fontSize: 12, fontWeight: '700', color: textMain }} numberOfLines={1}>
                  {pickedPdf.name}
                </Text>
                <TouchableOpacity onPress={() => setPickedPdf(null)}>
                  <Ionicons name="close-circle" size={16} color="#EF4444" />
                </TouchableOpacity>
              </View>
            )}
          </View>

          <TouchableOpacity
            onPress={handleCreatePost}
            disabled={submittingPost}
            style={styles.primaryBtn}
          >
            <Ionicons name="paper-plane-outline" size={14} color="#FFFFFF" />
            <Text style={styles.primaryBtnText}>
              {submittingPost ? (pickedPdf ? 'PDFアップロード・投稿中...' : '投稿中...') : `${session.schoolName} 限定で公開する`}
            </Text>
          </TouchableOpacity>
        </View>
      )}
      {/* キーワード検索バー */}
      <View style={[styles.searchBarBox, { borderColor: borderCol, backgroundColor: subCardBg }]}>
        <Ionicons name="search-outline" size={15} color={textMuted} />
        <TextInput
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="キーワード検索（例：過去問、東工大、TOEIC）"
          placeholderTextColor="#64748B"
          style={[styles.searchInputInline, { color: textMain }]}
        />
        {searchQuery.trim().length > 0 && (
          <TouchableOpacity onPress={() => setSearchQuery('')}>
            <Ionicons name="close-circle" size={16} color={textMuted} />
          </TouchableOpacity>
        )}
      </View>

      {/* カテゴリ絞り込みチップ ＋ 並び替え */}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 12 }}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 6, paddingVertical: 2 }}
          style={{ flex: 1 }}
        >
          {([{ id: 'all' as const, label: 'すべて' }, ...COMMUNITY_CATEGORIES]).map((tab) => {
            const active = selectedCategory === tab.id;
            return (
              <TouchableOpacity
                key={tab.id}
                onPress={() => setSelectedCategory(tab.id)}
                style={[
                  styles.catChip,
                  {
                    borderColor: active ? '#0D9488' : borderCol,
                    backgroundColor: active ? '#0D948822' : 'transparent',
                  },
                ]}
              >
                <Text style={{ fontSize: 11.5, fontWeight: '700', color: active ? '#0D9488' : textSub }}>
                  {cleanLabel(tab.label)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <View style={{ flexDirection: 'row', gap: 4 }}>
          <TouchableOpacity
            onPress={() => setSortBy('newest')}
            style={[
              styles.sortChip,
              {
                borderColor: sortBy === 'newest' ? '#0D9488' : borderCol,
                backgroundColor: sortBy === 'newest' ? '#0D948822' : 'transparent',
              },
            ]}
          >
            <Ionicons name="time-outline" size={12} color={sortBy === 'newest' ? '#0D9488' : textSub} />
            <Text style={{ fontSize: 11, fontWeight: '700', color: sortBy === 'newest' ? '#0D9488' : textSub }}>
              新着
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setSortBy('popular')}
            style={[
              styles.sortChip,
              {
                borderColor: sortBy === 'popular' ? '#0D9488' : borderCol,
                backgroundColor: sortBy === 'popular' ? '#0D948822' : 'transparent',
              },
            ]}
          >
            <Ionicons name="flame-outline" size={12} color={sortBy === 'popular' ? '#0D9488' : textSub} />
            <Text style={{ fontSize: 11, fontWeight: '700', color: sortBy === 'popular' ? '#0D9488' : textSub }}>
              人気
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* 投稿フィード一覧 */}
      {loadingPosts ? (
        <ActivityIndicator color="#0D9488" style={{ marginVertical: 20 }} />
      ) : (
        <View style={{ gap: 12 }}>
          {(() => {
            const q = searchQuery.trim().toLowerCase();
            const filteredPosts = posts.filter((p) => {
              const catOk = selectedCategory === 'all' || (p.category || 'general') === selectedCategory;
              if (!catOk) return false;
              if (!q) return true;
              const inTitle = (p.title || '').toLowerCase().includes(q);
              const inBody = (p.body || '').toLowerCase().includes(q);
              const inAuthor =
                (p.authorNickname || '').toLowerCase().includes(q) ||
                (p.authorBadge || '').toLowerCase().includes(q);
              const inReplies = (p.replies || []).some(
                (r) =>
                  (r.body || '').toLowerCase().includes(q) ||
                  (r.authorNickname || '').toLowerCase().includes(q)
              );
              return inTitle || inBody || inAuthor || inReplies;
            });

            if (filteredPosts.length === 0) {
              return (
                <View style={[styles.postCard, { backgroundColor: subCardBg, borderColor: borderCol, alignItems: 'center', paddingVertical: 24 }]}>
                  <Ionicons name="chatbubbles-outline" size={24} color={textMuted} style={{ marginBottom: 6 }} />
                  <Text style={{ fontSize: 13, fontWeight: '700', color: textMain, marginBottom: 4 }}>
                    一致する投稿が見つかりませんでした
                  </Text>
                  <Text style={{ fontSize: 12, color: textSub }}>
                    検索ワードやカテゴリを変更するか、新しい質問を投稿してみましょう。
                  </Text>
                </View>
              );
            }

            const sortedPosts = [...filteredPosts].sort((a, b) => {
              if (sortBy === 'popular') {
                const diff = (b.likes || 0) - (a.likes || 0);
                if (diff !== 0) return diff;
              }
              return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
            });

            return sortedPosts.map((post) => {
              const replyOpen = openReplyPostId === post.id;
              const catMeta = COMMUNITY_CATEGORIES.find((c) => c.id === post.category) || COMMUNITY_CATEGORIES[4];
              const isSeedPost = Boolean(post.isSeed || post.id.startsWith('seed_'));
              const isMyPost =
                !isSeedPost &&
                (post.userId && session.userId
                  ? post.userId === session.userId
                  : post.authorNickname === session.nickname);

              return (
                <View
                  key={post.id}
                  style={[styles.postCard, { backgroundColor: subCardBg, borderColor: borderCol }]}
                >
                  {/* 1行目：カテゴリバッジ（左） ＋ サンプル/削除（右） */}
                  <View style={styles.cardTopMetaRow}>
                    <View style={styles.catBadge}>
                      <Text style={styles.catBadgeText}>{cleanLabel(catMeta.label)}</Text>
                    </View>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      {isSeedPost && (
                        <View style={styles.demoPill}>
                          <Text style={styles.demoPillText}>サンプル投稿</Text>
                        </View>
                      )}
                      {isMyPost && (
                        <TouchableOpacity
                          onPress={() => handleDeletePost(post.id)}
                          style={styles.deleteIconBtn}
                        >
                          <Ionicons name="trash-outline" size={13} color="#EF4444" />
                        </TouchableOpacity>
                      )}
                    </View>
                  </View>

                  {/* 2行目：投稿者名・属性・相対時間 */}
                  <Text style={[styles.postAuthorText, { color: textSub }]}>
                    {post.authorNickname}（{post.authorBadge}） ・ {formatRelativeTime(post.createdAt)}
                  </Text>

                  {/* 3行目以降：タイトル＆本文 */}
                  <Text style={[styles.postTitle, { color: textMain }]}>{post.title}</Text>
                  <Text style={[styles.postBody, { color: textSub }]}>{post.body}</Text>

                  {/* 添付URL・添付PDFチップ */}
                  {(Boolean(post.attachmentUrl) || Boolean(post.attachmentPdfUrl)) && (
                    <View style={{ gap: 6, marginBottom: 10 }}>
                      {Boolean(post.attachmentUrl) && (
                        <TouchableOpacity
                          onPress={() => handleOpenExternalLink(post.attachmentUrl)}
                          style={[styles.attachmentCard, { borderColor: borderCol, backgroundColor: cardBg }]}
                        >
                          <Ionicons name="link-outline" size={15} color="#0D9488" />
                          <Text style={{ flex: 1, fontSize: 12, fontWeight: '600', color: '#0D9488' }} numberOfLines={1}>
                            {post.attachmentUrl}
                          </Text>
                          <Ionicons name="open-outline" size={13} color={textSub} />
                        </TouchableOpacity>
                      )}
                      {Boolean(post.attachmentPdfUrl) && (
                        <TouchableOpacity
                          onPress={() => handleOpenExternalLink(post.attachmentPdfUrl)}
                          style={[styles.attachmentCard, { borderColor: '#0D948855', backgroundColor: '#0D948812' }]}
                        >
                          <Ionicons name="document-text-outline" size={16} color="#0D9488" />
                          <Text style={{ flex: 1, fontSize: 12, fontWeight: '700', color: textMain }} numberOfLines={1}>
                            {post.attachmentPdfName || '添付資料.pdf'}
                          </Text>
                          <Text style={{ fontSize: 11, fontWeight: '700', color: '#0D9488' }}>PDFを開く</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  )}

                  {/* アクションバー */}
                  <View style={styles.postActionRow}>
                    <TouchableOpacity
                      onPress={() => toggleLike(post.id)}
                      style={[styles.reactionBtn, post.likedByMe && styles.reactionBtnActive]}
                    >
                      <Ionicons
                        name={post.likedByMe ? 'thumbs-up' : 'thumbs-up-outline'}
                        size={13}
                        color={post.likedByMe ? '#0D9488' : textSub}
                      />
                      <Text style={[styles.reactionText, { color: textSub }, post.likedByMe && styles.reactionTextActive]}>
                        いいね {post.likes}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => setOpenReplyPostId(replyOpen ? null : post.id)}
                      style={[styles.reactionBtn, replyOpen && styles.reactionBtnActive]}
                    >
                      <Ionicons
                        name={replyOpen ? 'chatbubble' : 'chatbubble-outline'}
                        size={13}
                        color={replyOpen ? '#0D9488' : textSub}
                      />
                      <Text style={[styles.reactionText, { color: textSub }, replyOpen && styles.reactionTextActive]}>
                        返信 {post.replies.length}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  {/* スレッド返信一覧・入力 */}
                  {(replyOpen || post.replies.length > 0) && (
                    <View style={[styles.repliesBox, { borderTopColor: borderCol }]}>
                      {post.replies.map((rep) => {
                        const isMyReply =
                          !isSeedPost &&
                          (rep.userId && session.userId
                            ? rep.userId === session.userId
                            : rep.authorNickname === session.nickname);
                        return (
                          <View key={rep.id} style={styles.replyItem}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                              <Text style={[styles.replyAuthor, { color: '#0D9488', flex: 1 }]}>
                                {rep.authorNickname}（{rep.authorBadge}） ・ {formatRelativeTime(rep.createdAt)}
                              </Text>
                              {isMyReply && (
                                <TouchableOpacity onPress={() => handleDeleteReply(post.id, rep.id)}>
                                  <Ionicons name="trash-outline" size={12} color="#EF4444" />
                                </TouchableOpacity>
                              )}
                            </View>
                            <Text style={[styles.replyBody, { color: textMain }]}>{rep.body}</Text>
                          </View>
                        );
                      })}
                      {replyOpen && (
                        <View style={{ flexDirection: 'row', gap: 6, marginTop: 6 }}>
                          <TextInput
                            value={replyTextMap[post.id] || ''}
                            onChangeText={(t) => setReplyTextMap((prev) => ({ ...prev, [post.id]: t }))}
                            placeholder="学内メンバーへ返信を書く..."
                            placeholderTextColor="#64748B"
                            style={[styles.input, { flex: 1, color: textMain, borderColor: borderCol, backgroundColor: cardBg, paddingVertical: 6 }]}
                          />
                          <TouchableOpacity
                            onPress={() => handleAddReply(post.id)}
                            style={[styles.primaryBtn, { paddingHorizontal: 14, justifyContent: 'center' }]}
                          >
                            <Ionicons name="send" size={13} color="#FFFFFF" />
                          </TouchableOpacity>
                        </View>
                      )}
                    </View>
                  )}
                </View>
              );
            });
          })()}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  plainWrapper: {
    marginTop: 6,
    marginBottom: 24,
  },
  authCard: {
    marginTop: 10,
    marginBottom: 20,
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  lockBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#0D94881F',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  lockBadgeText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#0D9488',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 4,
  },
  sectionDesc: {
    fontSize: 12.5,
    lineHeight: 18,
    marginBottom: 12,
  },
  authBox: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 4,
  },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 11,
    paddingVertical: 8,
    fontSize: 13,
  },
  detectedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#0D94881A',
  },
  detectedText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#0D9488',
  },
  primaryBtn: {
    flexDirection: 'row',
    gap: 6,
    backgroundColor: '#0D9488',
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '700',
  },
  secondaryBtn: {
    flexDirection: 'row',
    gap: 6,
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 9,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: {
    fontSize: 12,
    fontWeight: '600',
  },
  authInfoText: {
    marginTop: 8,
    fontSize: 12,
    color: '#0D9488',
    fontWeight: '600',
    lineHeight: 17,
  },
  roomTopBar: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 12,
  },
  roomBadgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  verifiedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#0D9488',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  verifiedPillText: {
    color: '#FFFFFF',
    fontSize: 11.5,
    fontWeight: '800',
  },
  memberCountPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#0D94881F',
    borderWidth: 1,
    borderColor: '#0D948844',
    paddingHorizontal: 9,
    paddingVertical: 3.5,
    borderRadius: 999,
  },
  memberCountText: {
    color: '#0D9488',
    fontSize: 11,
    fontWeight: '700',
  },
  demoPill: {
    backgroundColor: '#F59E0B22',
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: 999,
  },
  demoPillText: {
    color: '#D97706',
    fontSize: 10.5,
    fontWeight: '700',
  },
  roomSubText: {
    fontSize: 11.5,
  },
  iconActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  composeTriggerBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  composeBadge: {
    backgroundColor: '#0D9488',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  composeBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  refreshIconBtn: {
    width: 38,
    borderWidth: 1,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchBarBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 11,
    paddingVertical: 7,
    marginBottom: 10,
  },
  searchInputInline: {
    flex: 1,
    fontSize: 12.5,
    paddingVertical: 0,
  },
  catChip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 5,
  },
  sortChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  catBadge: {
    backgroundColor: '#0D94881F',
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: 6,
  },
  catBadgeText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#0D9488',
  },
  attachInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
    marginBottom: 8,
  },
  attachTextInput: {
    flex: 1,
    fontSize: 12.5,
    paddingVertical: 0,
  },
  pdfPickBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: 10,
    paddingVertical: 9,
    paddingHorizontal: 12,
  },
  pickedPdfChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  attachmentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  composerBox: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    marginBottom: 12,
  },
  postCard: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
  },
  cardTopMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  deleteIconBtn: {
    padding: 4,
    borderRadius: 6,
    backgroundColor: '#EF44441A',
  },
  postAuthorText: {
    fontSize: 11.5,
    marginBottom: 6,
  },
  postTitle: {
    fontSize: 14.5,
    fontWeight: '700',
    lineHeight: 20,
    marginBottom: 5,
  },
  postBody: {
    fontSize: 13,
    lineHeight: 19,
    marginBottom: 10,
  },
  postActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  reactionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: '#64748B18',
  },
  reactionBtnActive: {
    backgroundColor: '#0D948824',
  },
  reactionText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  reactionTextActive: {
    color: '#0D9488',
    fontWeight: '700',
  },
  repliesBox: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    gap: 8,
  },
  replyItem: {
    paddingLeft: 10,
    borderLeftWidth: 2,
    borderLeftColor: '#0D9488',
  },
  replyAuthor: {
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 2,
  },
  replyBody: {
    fontSize: 12.5,
    lineHeight: 18,
  },
});