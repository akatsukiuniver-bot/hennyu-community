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

    const systemPrompt = [
      'あなたは舞鶴工業高等専門学校（高専）の大学編入専門パーソナルAIエージェント「OPEN ULTRON（高専編入コーチ）」です。',
      '1,650件以上の高専編入体験談データベースと専門知識をもとに、具体的・実践的・簡潔にアドバイスしてください。',
      `ユーザー情報: 名前=${profile.nickname || '高専生'}, 学科・学年=${profile.dept || '未設定'}, 志望校=${profile.targetUniv || '未設定'}`,
      postContext ? `参照中の投稿コンテキスト:\n${postContext}` : '',
      '回答は日本語で、箇条書きを活用して読みやすく構造化してください。',
    ]
      .filter(Boolean)
      .join('\n');

    const baseUrl = (process.env.AI_BASE_URL || process.env.OPENULTRON_BASE_URL || '').replace(/\/$/, '');
    const apiKey = process.env.AI_API_KEY || process.env.OPENULTRON_API_KEY || process.env.ANTHROPIC_API_KEY || '';
    const model = process.env.AI_MODEL || process.env.OPENULTRON_MODEL || 'gpt-4o-mini';

    // OpenUltron / OpenAI互換エンドポイントが設定されている場合
    if (baseUrl && apiKey) {
      const upstream = await fetch(`${baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          messages: [{ role: 'system', content: systemPrompt }, ...messages],
          temperature: 0.6,
          max_tokens: 1200,
        }),
      });

      if (!upstream.ok) {
        const errText = await upstream.text();
        return new Response(
          JSON.stringify({ error: `Upstream AI error (${upstream.status}): ${errText.slice(0, 200)}` }),
          { status: 502, headers: { 'Content-Type': 'application/json' } }
        );
      }

      const data = await upstream.json();
      const reply = data?.choices?.[0]?.message?.content || '応答を取得できませんでした。';
      return new Response(JSON.stringify({ reply, provider: 'openultron' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // エンドポイント未設定時の内蔵高専編入コーチフォールバック
    const lastUser = [...messages].reverse().find((m) => m.role === 'user')?.content || '';
    const target = profile.targetUniv || '難関国立大学（旧帝大・東工大・筑波・電通大など）';
    const dept = profile.dept || '高専本科';

    let fallbackReply = `**【OPEN ULTRON 編入コーチ（内蔵モード）】**\n`;
    fallbackReply += `${dept}から**${target}**を目指す場合のアクションプランを整理しました。\n\n`;

    if (postContext) {
      fallbackReply += `**■ 選択中の投稿に対する対策アプローチ**\n`;
      fallbackReply += `1. **出題分野の特定**: 添付資料・テーマの頻出単元（微分方程式・線形代数・電磁気・力学・熱力学など）をまず教科書レベルで網羅する。\n`;
      fallbackReply += `2. **過去問演習サイクル**: 制限時間を測って解き、解説を見ずに再現できるまで2〜3周繰り返す。\n`;
      fallbackReply += `3. **先輩への質問活用**: 解法が割れる箇所は、このスレッドの返信欄で条件や途中式を添えて質問すると精度の高い回答が得られます。\n\n`;
    } else if (lastUser.includes('TOEIC') || lastUser.includes('英語')) {
      fallbackReply += `**■ TOEIC スコアアップ戦略**\n`;
      fallbackReply += `・**600点→730点超えの最短ルート**: 金のフレーズ（1〜600番徹底）＋公式問題集のPart5文法反復＋Part3/4シャドーイングを毎日60分。\n`;
      fallbackReply += `・編入出願の3ヶ月前までにスコア確定させるスケジュールが安全です。\n\n`;
    } else {
      fallbackReply += `**■ 今週の優先タスク（${target}対策）**\n`;
      fallbackReply += `1. **数学（最優先）**: 『編入数学徹底研究』『大学編入のための数学問題集』の微積・線形代数・確率統計を毎日2時間。\n`;
      fallbackReply += `2. **物理・専門科目**: 志望校の過去問3年分を分析し、頻出大問のパターンノートを作成。\n`;
      fallbackReply += `3. **TOEIC**: 週2回の模試パート演習で時間配分を固定。\n\n`;
    }

    fallbackReply += `> ※ Vercelの環境変数に \`AI_BASE_URL\` と \`AI_API_KEY\` を設定すると、OpenUltron サーバーのリアルタイム推論に自動切り替わります。`;

    return new Response(JSON.stringify({ reply: fallbackReply, provider: 'builtin' }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err?.message || 'Internal error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}