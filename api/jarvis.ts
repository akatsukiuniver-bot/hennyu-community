export const config = {
  runtime: 'edge',
};

interface ChatMsg {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export default async function handler(req: Request) {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    const body = await req.json();
    const messages: ChatMsg[] = Array.isArray(body.messages) ? body.messages : [];
    const profile = body.profile || {};
    const postContext = typeof body.postContext === 'string' ? body.postContext : '';
    const boardSummary = typeof body.boardSummary === 'string' ? body.boardSummary : '';
    const clientApiKey = typeof body.apiKey === 'string' ? body.apiKey.trim() : '';

    const geminiKey =
      clientApiKey ||
      process.env.GEMINI_API_KEY ||
      (process.env.AI_API_KEY?.startsWith('AIza') ? process.env.AI_API_KEY : '');

    if (!geminiKey) {
      return new Response(
        JSON.stringify({
          reply:
            'AI APIキーが未設定です。右上の「🔑 キー設定」から Gemini APIキー（AIza...）を保存するか、編入ナビ（hennyu-v2）のマイページから開くと自動同期されます。',
          provider: 'unconfigured',
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const systemPrompt = [
      'あなたは舞鶴工業高等専門学校（高専）の大学編入専門パーソナルAIエージェント「JARVIS（OPEN ULTRON）」です。',
      '映画のJARVISのように知的で落ち着きがあり、かつ高専編入（1,650件以上の編入体験談データベース・数学/物理/専門/TOEIC/面接）に精通した頼れる相棒として振る舞ってください。',
      `現在のユーザー情報: 名前=${profile.nickname || '高専生'}, 学科・学年=${profile.dept || '未設定'}, 志望校=${profile.targetUniv || '未設定'}`,
      `現在の日時: ${new Date().toLocaleDateString('ja-JP', { year: 'numeric', month: 'long', day: 'numeric' })}`,
      boardSummary ? `現在の学内コミュニティ掲示板の投稿一覧:\n${boardSummary}` : '',
      postContext ? `ユーザーが現在選択している投稿の詳細:\n${postContext}` : '',
      '',
      '【重要：アプリ操作アクション指示】',
      'ユーザーの依頼に応じて画面を直接操作したい場合は、回答の最後に必ず以下のJSONブロックを1つだけ含めてください（操作不要な場合は含めない）：',
      '```action',
      '{"type": "search_posts", "query": "検索キーワード"}',
      '```',
      '利用可能なアクション一覧:',
      '1. 投稿検索: {"type": "search_posts", "query": "キーワード"}',
      '2. PDF絞り込み: {"type": "filter_pdf", "enabled": true}',
      '3. フィルタ解除: {"type": "reset_filter"}',
      '4. 新規投稿の下書き自動入力: {"type": "draft_post", "title": "投稿タイトル", "body": "本文テキスト"}',
      '',
      '【回答スタイル】',
      '- 音声読み上げにも自然に通るよう、簡潔かつ核心を突いた日本語で答えること（200〜400文字程度を目安に、必要な時だけ詳細化）。',
      '- 模擬面接や口頭試問を求められたら、面接官役として1問ずつ鋭い質問を投げかけ、ユーザーの回答に対して具体的な改善点をフィードバックすること。',
    ]
      .filter(Boolean)
      .join('\n');

    const contents = messages.map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content.replace(/^🎙️\s*/, '') }],
    }));

    // まずAPIキーで利用可能な generateContent 対応モデル一覧を動的取得
    let candidateModels: string[] = ['gemini-3.8-flash', 'gemini-3.5-flash', 'gemini-2.5-flash'];
    try {
      const listRes = await fetch(
        'https://generativelanguage.googleapis.com/v1beta/models',
        { headers: { 'x-goog-api-key': geminiKey } }
      );
      if (listRes.ok) {
        const listData = await listRes.json();
        const available = (listData.models || [])
          .filter((m: any) => Array.isArray(m.supportedGenerationMethods) && m.supportedGenerationMethods.includes('generateContent'))
          .map((m: any) => String(m.name || '').replace(/^models\//, ''))
          .filter((name: string) => name.includes('gemini') && !name.includes('embedding') && !name.includes('vision'));

        // flash系を優先順に並べ替え
        const flashModels = available.filter((n: string) => n.includes('flash')).reverse();
        const proModels = available.filter((n: string) => n.includes('pro')).reverse();
        const merged = [...new Set([...flashModels, ...proModels, ...available])];
        if (merged.length > 0) {
          candidateModels = merged.slice(0, 5);
        }
      }
    } catch {}

    let lastErr = '';

    for (const model of candidateModels) {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': geminiKey,
          },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents,
            generationConfig: {
              temperature: 0.65,
              maxOutputTokens: 1024,
            },
          }),
        }
      );

      if (res.ok) {
        const data = await res.json();
        const rawText: string =
          data?.candidates?.[0]?.content?.parts?.map((p: any) => p.text || '').join('') || '';

        let action: any = null;
        const actionMatch = rawText.match(/```action\s*([\s\S]*?)```/);
        if (actionMatch && actionMatch[1]) {
          try {
            action = JSON.parse(actionMatch[1].trim());
          } catch {}
        }
        const cleanReply = rawText.replace(/```action[\s\S]*?```/g, '').trim() || '了解しました。';

        return new Response(
          JSON.stringify({ reply: cleanReply, action, provider: 'gemini', model }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      } else {
        lastErr = await res.text();
      }
    }

    return new Response(
      JSON.stringify({ error: `Gemini API エラー (${candidateModels.join(', ')}): ${lastErr.slice(0, 220)}` }),
      { status: 502, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err?.message || 'Internal error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}