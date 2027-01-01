// The same self-declaration as the catalog. No profile resources before confirmation.
(() => {
  const box=document.getElementById('age-check');
  const content=document.getElementById('profile');
  function show(){
    box.replaceWith(content.content.cloneNode(true));
    const title=document.querySelector('main h1');
    title.tabIndex=-1;
    title.focus({preventScroll:true});
  }
  try { if(localStorage.getItem('ishikano_age_ok')==='1'){show();return;} } catch {}
  box.querySelector('#adult').onclick=()=>{
    try{localStorage.setItem('ishikano_age_ok','1')}catch{}
    show();
  };
  box.querySelector('#minor').onclick=()=>{
    box.textContent='18歳未満の方はご覧いただけません。';
  };
})();
