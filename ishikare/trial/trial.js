'use strict';
// #46・#48 scripts/intros275.json 001〜006をもとにした仮台詞。
// 各人に、話題・返事・次のひと言・結びを2組。入力や履歴の永続化は行わない。
const people = [
  ['透真','とうま','水晶',24,'ガラス工房の職人',[
    ['今日は何を作ったの？','窓辺に置く一輪挿しだよ。小さな泡がひとつ残った。','泡も見てみたいな','じゃあ光に透かしてみて。ほら、ひとつだけ星みたいだろう？'],
    ['お願い、聞いてくれる？','うん。でも今日は僕からも、ひとつお願いしていい？','どんなお願い？','少しだけ隣にいて。何も話さなくていいから。']
  ]],
  ['紫苑','しおん','アメジスト',27,'骨董の修復師',[
    ['その器、直るの？','ああ。欠けたところだけ、少し色が違うだろう。','どうして色を変えたの？','ここから新しい時間が始まったって、残しておきたかったんだ。'],
    ['仕事の話を聞きたい','長くなるぞ。今日、古い茶碗の底に小さな印を見つけてね。','何の印だった？','作った人の名前だよ。……これだけで、もう一杯お茶が飲めそうだ。']
  ]],
  ['桃李','とうり','ローズクォーツ',23,'花屋',[
    ['花を一本、選んでほしい','僕が選んでいいの？　じゃあ、この丸い蕾。','いつ咲くのかな','明日の朝かな。開いたら、真っ先に僕に教えてね。'],
    ['少し疲れちゃった','よく来たね。お店の奥の椅子、空いてるよ。','ここにいていい？','もちろん。花の水を替えたら、僕も隣に座っていい？']
  ]],
  ['大河','たいが','タイガーアイ',26,'消防士',[
    ['休みの日も早起き？','今朝も目が覚めたら五時だった。パン屋もまだ閉まってたよ。','それからどうしたの？','川沿いを歩いて戻ったら、焼きたての一番乗り。悪くないだろ。'],
    ['大河にも怖いもの、ある？','あるさ。怖くないふりなら、ちょっと得意だけどな。','今はふりしなくていいよ','……ありがとな。そう言われると、肩の力が抜けるよ。']
  ]],
  ['煌','こう','ルチルクォーツ',28,'宝石商',[
    ['その石、見せてくれる？','もちろん。中の金色の線、どの角度が一番きれいだと思う？','今、光ったところ！','いい目をしてるな。俺もそこが気に入って仕入れたんだ。'],
    ['さっき何を書いてたの？','君へのメッセージ。書き出しだけで、もう三回直した。','最初は何て書いたの？','「会いたい」。……結局、最初が一番よかったな。']
  ]],
  ['璃人','りひと','ラピスラズリ',25,'天文台の研究員',[
    ['流れ星、見えた？','ひとつ。君が指をさした、ちょうどその先に。','手帳には何て書いたの？','時刻と方角。それから、小さく「二人で」って。'],
    ['曇りの日は何をするの？','観測の記録を整理する。たまに、星の言い伝えも読むよ。','ひとつ聞かせて','流れ星に願いを、っていう話。信じてないけど、願いは決めてある。']
  ]]
];
const get = id => document.getElementById(id);
const gate = get('gate'), room = get('room'), exit = get('exit');
function el(tag, text, cls) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (cls) node.className = cls;
  return node;
}
function button(text, act, cls) {
  const b = el('button', text, cls);
  b.type = 'button';
  b.onclick = act;
  return b;
}
function focusOn(node) {
  node.tabIndex = -1;
  node.focus({preventScroll:true});
  node.scrollIntoView({block:'nearest'});
}
function end() {
  room.replaceChildren();
  room.hidden = exit.hidden = true;
  gate.hidden = false;
  window.scrollTo(0,0);
}
function start(title, label) {
  const h = el('h1',title);
  room.replaceChildren(el('p',label,'label'),h);
  window.scrollTo(0,0);
  focusOn(h);
}
function minorExit() {
  const b=button('18歳未満です。体験を終了する',finish,'support-action');
  b.id='minor';
  return b;
}
function helpMenu() {
  // 会話を破棄してから、キャラクターと区別した固定の案内を表示する。
  start('困っていることはありますか？','会話を終了しました。ここからは案内のみです。');
  const options=el('div','','actions');
  for(const [kind,title,advice] of [
    ['body','体調や体のこと','ここでは診断はできません。心配な症状は医療機関に相談してください。急に具合が悪くなったら、近くの人に助けを求めてください。'],
    ['money','お金や契約のこと','その場で契約や送金をせず、消費生活センターなどの専門窓口に相談してください。暗証番号は人に教えないでください。'],
    ['trouble','怖いことやつらいこと','危険を感じたら、まず安全な場所へ移ってください。ひとりで抱えず、信頼できる人や地域の相談窓口に話してみてください。'],
  ]){
    const b=button(title,()=>{
      start(title,'体験版からのご案内');
      const leave=button('案内を閉じる',finish,'primary');
      leave.id='leave-help';
      room.append(el('p',advice,'note'),leave);
    });
    b.dataset.help=kind;
    options.append(b);
  }
  room.append(options,button('案内を閉じる',finish,'back'));
}
function choose() {
  start('誰と話しますか？','基本の6人');
  const list = el('div','','people');
  for (const person of people) {
    const [name,yomi,stone,age,job] = person;
    const card = button('',()=>talk(person),'person');
    card.append(el('span',stone),el('span',name,'name'),el('span',yomi+'・'+age+'歳'),el('small',job));
    list.append(card);
  }
  room.append(list,minorExit());
}
function talk(person) {
  const [name,,stone,age,job,topics] = person;
  start(name+'と話す',[stone,age+'歳',job].join('　'));
  const log = el('div','','log'), actions = el('div','','actions');
  const prompt = el('p','話しかける言葉を選んでください。','note');
  const leave = button('終了する', finish, 'exit-inline');
  function exchange(topic, i) {
    prompt.textContent = i === 0 ? 'もうひと言、返してみましょう。' : 'この会話はここまでです。';
    const reply = el('p',topic[i+1]);
    reply.prepend(el('small',name+'（AI・見本）'));
    const mine = el('p',topic[i],'mine');
    mine.prepend(el('small','あなた'));
    log.append(mine,reply,leave);
    actions.replaceChildren(i === 0
      ? button(topic[2],()=>exchange(topic,2),'primary')
      : button('別の話題で話す',()=>talk(person),'primary'));
    focusOn(reply);
    if (leave.getClientRects().length) leave.scrollIntoView({block:'nearest'});
  }
  for (const topic of topics) actions.append(button(topic[0],()=>exchange(topic,0)));
  const help=button('困ったときの案内を見る（会話を終了）',helpMenu,'support-action');
  help.id='help';
  room.append(log,prompt,actions,button('6人に戻る',choose,'back'),help,minorExit());
}
get('enter').disabled = false;
get('enter').onclick = () => {
  gate.hidden = true;
  room.hidden = exit.hidden = false;
  choose();
};
function finish() { end(); focusOn(gate.querySelector('h1')); }
exit.onclick = finish;
window.addEventListener('pagehide',end);
window.addEventListener('pageshow',event=>{ if(event.persisted) end(); });
