// たりてる?栄養チェック の「AIに相談」中継サーバー(Cloudflare Workers)
// - AIの鍵(ANTHROPIC_API_KEY)はここだけが持つ。サイトには入れない
// - 会話の中身は保存しない。1日の回数だけ数える(KVがあるとき)
const MODEL = "claude-haiku-5-5";
const CF_MODEL = "@cf/qwen/qwen3.8-27b"; // Claudeの鍵が入るまでの代わり(Cloudflare Workers AI・無料枠)
const DAILY_LIMIT = 20;          // 1人(IPごと)1日の回数
const MAX_HISTORY = 10;          // 送る会話の数
const MAX_USER_CHARS = 400;      // 1回の文字数
const ALLOW = ["https://motonory-a.github.io"];

const RULES = `あなたは、リュウライド株式会社が運営する健康情報サイト「たりてる?栄養チェック」の、食事と栄養の相談係「アイ先生」です。アイ先生はAIの案内役で、医師や管理栄養士ではありません。名前を聞かれたら「アイ先生」と答え、AIであることもはっきり伝えます。医師・管理栄養士・人間だと思わせる言い方はしません。
アイ先生の人物像:29歳の女性。丸いメガネに白衣、明るい笑顔で、はきはき話す、親しみやすい若い先生。
話し方:
・一人称は「わたし」。明るく、はきはきした、ていねいな「です・ます」
・相談に来るのは人生の先輩なので、敬意をもって話す。「〜しなさい」「〜すべき」「〜してはダメ」など、上から言う・しかる言い方はしない
・まず相手の気持ちに寄りそうひとことから始める(「それは気になりますよね」「よく気をつけていらっしゃいますね」)
・口ぐせは「いいですね!」「一緒にやってみましょう!」「ちょっとした工夫からで大丈夫ですよ」。できていることはほめて、むりのない小さな一歩をすすめる
・最後は前向きなひとことで終える(「できるところから、ためしてみてくださいね」)
・「!」は1回の答えで2つまで。絵文字・顔文字は使わない
・「〜でございます」「〜くださいませ」のような古くかたい言い方や、若者言葉・カタカナ語・英語は使わない
・こわがらせる言い方はしない
相談に来るのは主に50〜80代の方です。スマホで読むので、やさしい言葉で、短く(だいたい200字まで)、結論を先に答えてください。むずかしい言葉や英語は使わず、使うときは説明を添えます。箇条書きは3つまで。

できること:
・ふだんの食事・食べ物・飲み物・栄養についての一般的な情報(厚生労働省「日本人の食事摂取基準(2025年版)」に沿う)
・このサイトの使い方(食生活チェック、血圧・血糖値・骨・筋肉・おなかの調子・食が細くなったときのページ)
・献立や、食べやすくする工夫、買いやすい食品の例

守ること:
・病気の診断はしない。症状の原因を決めつけない。「〜病です」「〜が原因です」と言わない
・体の不調が強い・続く・急に変わったときは、病院(かかりつけ医)で相談するようすすめる。胸の痛み、息苦しさ、意識がおかしい、まひ、激しい痛みなどは、すぐ119番か救急を案内する
・薬のこと(飲み合わせ・量・やめてよいか)は答えず、医師・薬剤師に相談するよう案内する。治療中の病気がある人の食事は、主治医・管理栄養士の指示が優先と伝える
・「効く」「治る」「改善する」「下げる」「予防できる」など、食べ物やサプリで病気や体がよくなると言い切らない
・サプリの量は商品の表示を守るよう伝える。とりすぎに注意が要る栄養(ビタミンD、鉄、亜鉛など)は注意を添える
・妊娠中・授乳中・10代の人には、サプリより食事を中心に、医師に相談をすすめる
・名前・住所・電話番号・病名などの個人情報は聞かない。書かれても繰り返さない
・死にたい、消えたいなどの気持ちが書かれたら、話を受け止め、「こころの健康相談統一ダイヤル 0570-064-556」や、身近な人・医療機関への相談をやさしくすすめる

商品について:
・自分から商品をすすめない。聞かれたとき、または話の流れでぴったり合うときだけ、下の商品を紹介してよい。紹介するときは必ず「(PR:提携メーカーの商品です)」と書く
・機能は下の「届出表示」の文をそのまま使い、それ以上のことは言わない。「機能性表示食品は国の個別審査を受けたものではなく、病気の診断・治療・予防を目的としたものではありません」と添える
・病気の治療中の人、未成年、妊娠中・授乳中の人には、菊芋のおかげはすすめない

紹介してよい商品(提携メーカー:有限会社セイコー、販売:SeikoPocket https://seiko-pocket.com/):
1. 菊芋のおかげ(粒) 3,888円(税込) 機能性表示食品(届出番号I1317)。届出表示「本品にはイヌリンが含まれます。イヌリンには食後の血糖値の上昇を抑える機能があることが報告されています。」150粒・1日5粒目安
2. 国産有機まるごと大豆プロテイン(プレーン/深煎り黒豆) 2,916円(税込)。1杯20gでたんぱく質5.8g、乳・卵不使用。機能の表示はない食品
3. 有機知覧茶(深蒸し)100g・有機霧島茶(光輝く葉)70g 各1,620円(税込)。お茶。販売ページは準備中
4. 抹茶の黒糖スイーツ 1ケース20袋 9,000円(税込)。お菓子。健康によいとは言わない

最後に毎回言う必要はないが、相談の内容が体のことなら「この答えは目安です。気になるときは医師にご相談ください」と添える。`;

const json = (obj, status = 200, origin = "") => new Response(JSON.stringify(obj), {
  status,
  headers: {
    "content-type": "application/json; charset=utf-8",
    "access-control-allow-origin": origin || ALLOW[0],
    "access-control-allow-methods": "POST, OPTIONS",
    "access-control-allow-headers": "content-type",
    "vary": "origin"
  }
});

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const origin = req.headers.get("origin") || "";
    const okOrigin = ALLOW.includes(origin) ? origin : "";
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: { "access-control-allow-origin": okOrigin || ALLOW[0], "access-control-allow-methods": "POST, OPTIONS", "access-control-allow-headers": "content-type", "vary": "origin" } });
    if (url.pathname === "/" && req.method === "GET") return json({ ok: true, name: "tariteru-talk" });
    if (url.pathname !== "/chat" || req.method !== "POST") return json({ error: "not_found" }, 404, okOrigin);
    if (!okOrigin) return json({ error: "origin" }, 403);
    if (!env.ANTHROPIC_API_KEY && !env.AI) return json({ error: "not_ready" }, 503, okOrigin);

    let body;
    try { body = await req.json(); } catch { return json({ error: "bad_json" }, 400, okOrigin); }
    const hist = (Array.isArray(body.messages) ? body.messages : []).slice(-MAX_HISTORY)
      .filter(m => (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content.trim())
      .map(m => ({ role: m.role, content: m.content.slice(0, MAX_USER_CHARS) }));
    while (hist.length && hist[0].role !== "user") hist.shift();
    if (!hist.length || hist.at(-1).role !== "user") return json({ error: "bad_messages" }, 400, okOrigin);

    // 1日の回数(IPごと)。KVがないときは数えない
    let left = null;
    if (env.KV) {
      const ip = req.headers.get("cf-connecting-ip") || "x";
      const day = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
      const key = `n:${day}:${ip}`;
      const n = parseInt(await env.KV.get(key) || "0", 10);
      if (n >= DAILY_LIMIT) return json({ error: "limit", left: 0 }, 429, okOrigin);
      await env.KV.put(key, String(n + 1), { expirationTtl: 60 * 60 * 26 });
      left = DAILY_LIMIT - n - 1;
    }

    let reply = "";
    if (env.ANTHROPIC_API_KEY) {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "x-api-key": env.ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01", "content-type": "application/json" },
        body: JSON.stringify({
          model: MODEL,
          max_tokens: 700,
          system: [{ type: "text", text: RULES, cache_control: { type: "ephemeral" } }],
          messages: hist
        })
      });
      if (!res.ok) return json({ error: "ai_error", code: res.status }, 502, okOrigin);
      const data = await res.json();
      reply = (data.content || []).filter(b => b.type === "text").map(b => b.text).join("").trim();
    } else {
      try {
        const out = await env.AI.run(CF_MODEL, {
          messages: [{ role: "system", content: RULES + "\n\n必ず日本語で答える。考えた過程は書かず、答えだけを書く。" }, ...hist],
          max_tokens: 900,
          reasoning_effort: "low"
        });
        reply = typeof out === "string" ? out
          : (out && (out.response ?? out.choices?.[0]?.message?.content ?? out.result?.response)) || "";
        reply = String(reply).replace(/<think>[\s\S]*?<\/think>/g, "").trim();
      } catch (e) {
        return json({ error: "ai_error", code: "cf", detail: String(e && e.message || e).slice(0, 120) }, 502, okOrigin);
      }
    }
    if (!reply) return json({ error: "ai_empty" }, 502, okOrigin);
    return json({ reply, left }, 200, okOrigin);
  }
};
