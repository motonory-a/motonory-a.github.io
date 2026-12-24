// Never copy location, document.title, referrer, form values or share data.
// Only the public path hard-coded in the page is passed to the empty frame.
(() => {
  const tag = document.currentScript;
  if (!tag || document.getElementById('ga-view')) return;
  const config = JSON.parse(document.getElementById('ga-page').textContent);
  if (config.measurement !== 'G-CX2WH9VGQ5') return;
  const frame = document.createElement('iframe');
  frame.id = 'ga-view';
  frame.hidden = true;
  frame.title = 'Google Analytics';
  frame.referrerPolicy = 'no-referrer';
  frame.src = new URL('page-view.html#'+config.page, tag.src).href;
  document.body.append(frame);
})();
