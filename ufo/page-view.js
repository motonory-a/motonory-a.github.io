// Only indices into public marketing labels cross the frame boundary.
// 同じファイルを ishikano・enkai・kasuka・ufo の各フォルダに置く(フォルダごと別ドメインへ送っても動くように)。直すときは4つとも同じにする。
// Extend these lists with reviewed labels, never with user-provided values.
(() => {
  const source = ['google','yahoo','bing','instagram','ig','facebook','x','twitter','line','youtube','tiktok','newsletter','threads','qr','website'];
  const medium = ['social','organic','referral','email','cpc','paid_social','qr','banner','post','profile','bio','link'];
  const campaign = ['launch','spring','summer','autumn','winter','newyear','new_year','profile','bio','story','stories','reel','reels','post','app','ishikano','enkai','kasuka','ufo'];
  const hosts = ['google.com','google.co.jp','yahoo.co.jp','bing.com','instagram.com','facebook.com','t.co','x.com','twitter.com','line.me','youtube.com','tiktok.com','threads.net','motonory-a.github.io','ryuride.co.jp','nigihayahi03.com'];
  const tag = document.currentScript;
  if (tag.hasAttribute('data-collector')) {
    const [path,s,m,c,h] = location.hash.slice(1).split('|');
    const pick = (labels,i) => /^\d{1,2}$/.test(i) ? labels[Number(i)] : undefined;
    const titles = {ishikano:'いしかの図鑑',enkai:'セキワケ',kasuka:'幽かの地図',ufo:'UFOミステリーマップ'};
    if (!/^(?:ishikano\/|enkai\/(?:privacy(?:-en)?\.html|find-en\.html)?|(?:kasuka|ufo)\/(?:p\/(?:[a-z-]+\.html)?)?)$/.test(path)) return;
    const host = pick(hosts,h);
    const options = {
      page_location:location.origin+'/'+path,
      page_title:titles[path.split('/')[0]],page_referrer:host?'https://'+host+'/':'',
      allow_google_signals:false,allow_ad_personalization_signals:false
    };
    for (const [key,label] of [['campaign_source',pick(source,s)],['campaign_medium',pick(medium,m)],['campaign_name',pick(campaign,c)]]) {
      if (label) options[key] = label;
    }
    window.dataLayer = window.dataLayer || [];
    function gtag(){ window.dataLayer.push(arguments); }
    gtag('js',new Date());
    gtag('config','G-CX2WH9VGQ5',options);
    // トップの既存タグは固定ページ側から一度だけ読み込む。入力画面には計測コードを配信しない。
    {
      const tracker = document.createElement('script');
      const standard = 'https://www.googletagmanager.com/gtag/js?id=G-CX2WH9VGQ5';
      let src;
      try {
        src = parent.document.getElementById('ga-original')?.content.querySelector('script[async]')?.src;
      } catch { /* standalone frame */ }
      tracker.src = src === standard ? src : standard;
      tracker.async = true;
      document.head.appendChild(tracker);
    }
    return;
  }
  if (document.documentElement.dataset.app) return; // アプリ版(セキワケ)では計測しない
  if (document.getElementById('ga-view')) return;
  const config = JSON.parse(document.getElementById('ga-page').textContent);
  if (config.measurement !== 'G-CX2WH9VGQ5') return;
  const query = new URLSearchParams(location.search);
  const id = (labels,key) => labels.indexOf((query.get(key)||'').toLowerCase());
  let ref = -1;
  try {
    const url = new URL(document.referrer);
    if (/^https?:$/.test(url.protocol) && url.origin !== location.origin)
      ref = hosts.findIndex(host => url.hostname === host || url.hostname.endsWith('.'+host));
  } catch { /* direct visit */ }
  const labels = [config.page,id(source,'utm_source'),id(medium,'utm_medium'),id(campaign,'utm_campaign'),ref];
  const frame = document.createElement('iframe');
  frame.id = 'ga-view';
  frame.hidden = true;
  frame.title = 'Google Analytics';
  frame.referrerPolicy = 'no-referrer';
  frame.src = new URL('page-view.html#'+labels.join('|'),tag.src).href;
  document.body.append(frame);
})();
