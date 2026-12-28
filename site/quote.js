(() => {
 const params=new URLSearchParams(location.search);
 if(location.hash==='#webinar'){location.replace('/customer/#apply');return;}
 if(location.pathname==='/' && ['#portfolio','#apply','#biorna-antiscar','#biorna-c','#science'].includes(location.hash) && params.get('intent')!=='provider'){location.replace('/customer/'+location.search+location.hash);return;}
 if(location.pathname==='/' && params.get('intent')==='provider'){location.replace('/provider/'+location.search+'#apply');return;}
 const form=document.querySelector('[data-quote-form]'); if(!form)return;
 const product=form.elements.product;
 const requested=params.get('product');if(requested==='daily'||requested==='antiscar'||requested==='BioRNA Antiscar'||requested==='BioRNA Daily (Antiscar)')product.value='BioRNA AntiScar';if(requested==='c'||requested==='BioRNA-C')product.value='BioRNA-C';
 const requestedSize=params.get('size');if(form.elements.size&&(requestedSize==='24'||requestedSize==='8'||requestedSize==='2'))form.elements.size.value=requestedSize;
 const requestedQuantity=Number(params.get('quantity'));if(form.elements.quantity&&Number.isInteger(requestedQuantity)&&requestedQuantity>=1&&requestedQuantity<=4)form.elements.quantity.value=String(requestedQuantity);
 const formName=form.getAttribute('name');
 let inFlight=false,reference;
 window.addEventListener('pageshow',event=>{if(event.persisted){inFlight=false;const button=form.querySelector('button[type="submit"]');if(button){button.disabled=false;button.classList?.remove('is-sending');button.textContent=button.dataset?.idleLabel||button.textContent;}}});
 form.addEventListener('submit',async event=>{
  event.preventDefault();if(inFlight||!form.reportValidity())return;
  inFlight=true;
  const button=form.querySelector('button[type="submit"]'),label=button.textContent,error=document.querySelector('#form-error');if(button.dataset)button.dataset.idleLabel=label;button.disabled=true;button.classList?.add('is-sending');button.textContent='Sending your request…';error.textContent='';
  const controller=new AbortController();
  const timeout=setTimeout(()=>controller.abort(),15000);
  const inbox=formName==='provider-access'?'providers@smoothscar.com':'contact@smoothscar.com';
  try{const data=new URLSearchParams(new FormData(form));if(typeof crypto?.randomUUID==='function'){reference??='BIO-'+crypto.randomUUID().replace(/-/g,'').slice(0,8).toUpperCase();data.set('reference',reference);}
   const response=await fetch('/',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:data,signal:controller.signal});if(!response.ok)throw Error('Form submit failed');window.smoothscarTrack?.('form_post_ok');if(formName==='customer-quotes'){try{for(const key of ['smoothscar-contact-submitted','smoothscar-quote-context','smoothscar-bundle-confirmed'])sessionStorage.removeItem(key);}catch{}}reference=undefined;location.assign(form.getAttribute('action'));}
  catch(err){window.smoothscarTrack?.('form_post_error');inFlight=false;error.textContent=controller.signal.aborted?'We couldn’t confirm your request. Email '+inbox+' and we can check it for you.':'We couldn’t send your request. Try again or email '+inbox+'.';button.disabled=false;button.classList?.remove('is-sending');button.textContent=label;}
  finally{clearTimeout(timeout);}
 });
})();

// Reflect selection without adding or changing any form field.
(() => {
 const form=document.querySelector('[data-quote-form]');
 const summary=document.querySelector('#quote-product-summary');
 if(!form||!summary)return;
 const bundles={'BioRNA AntiScar':{2:{single:165,packs:{1:165}},8:{single:660,packs:{1:660,2:1320,3:1980,4:2640}},24:{single:1980,packs:{1:1980,2:3960,3:5940}}},'BioRNA-C':{2:{single:165,packs:{1:165}},8:{single:660,packs:{1:660,2:1320,3:1980,4:2640}},24:{single:1980,packs:{1:1980,2:3960,3:5940}}}};
 const money=n=>'$'+n.toLocaleString('en-US');
 const line=(product,size)=>'<p><strong>'+product+' — $'+bundles[product][size].single.toLocaleString('en-US')+'/box, '+size+' patches'+(product==='BioRNA-C'?', twice weekly 8–12 hours.':'. Follow the instructions supplied in your pack.')+'</strong></p>';
 const update=()=>{
  const value=form.elements.product.value;
  const size=form.elements.size&&form.elements.size.value||'8';
  const base=value==='BioRNA-C'?line(value,size):value==='BioRNA AntiScar'?line(value,size):line('BioRNA AntiScar','8')+line('BioRNA-C','8');
  const qty=Math.floor(Number(form.elements.quantity&&form.elements.quantity.value));
  const ladder=bundles[value]&&bundles[value][size];
  if(!ladder||!Number.isInteger(qty)||qty<1){summary.innerHTML=base;summary.classList?.remove('swap-in');void summary.offsetWidth;summary.classList?.add('swap-in');return;}
  const maxPacks=size==='24'?3:size==='2'?1:4;
  const total=qty<=maxPacks?ladder.packs[qty]:ladder.packs[maxPacks]+(qty-maxPacks)*ladder.single;
  const save=qty*ladder.single-total;
  const boxes=qty===1?'1 box':qty+' boxes';
  summary.innerHTML=base+'<p><strong>'+boxes+': '+money(total)+' total'+(save>0?' · Save '+money(save)+' vs individual boxes':'')+'.</strong></p>';summary.classList?.remove('swap-in');void summary.offsetWidth;summary.classList?.add('swap-in');
 };
 form.elements.product.addEventListener('change',update);
 if(form.elements.quantity)form.elements.quantity.addEventListener('input',update);
 if(form.elements.size)form.elements.size.addEventListener('change',update);
 update();
})();

// Keep the floating shortcut out of the way while the quote section is visible.
(() => {
 const dock=document.querySelector('.quote-dock'),apply=document.querySelector('#apply');
 if(!dock||!apply||typeof IntersectionObserver==='undefined')return;
 const observer=new IntersectionObserver(entries=>{dock.hidden=entries[0].isIntersecting;});
 observer.observe(apply);
})();
