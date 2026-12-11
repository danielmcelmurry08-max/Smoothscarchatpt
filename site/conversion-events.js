(() => {
 const path=location.pathname;
 const params=new URLSearchParams(location.search);
 const form=document.querySelector('[data-quote-form]');
 const allowed=!(navigator.globalPrivacyControl||navigator.doNotTrack==='1'||window.doNotTrack==='1');
 const audience=/^\/providers?(?:\/|$)/.test(path)?'provider':path==='/'?'entry':'customer';
 const page=path==='/'?'home':path.startsWith('/products/')?'product':path.startsWith('/provider')?'provider':path.startsWith('/customer')?'customer':'education';
 const devices=()=>navigator.userAgentData?.mobile || matchMedia('(max-width: 767px)').matches?'mobile':'desktop';
 const product=v=>['daily','antiscar','BioRNA AntiScar','BioRNA Antiscar','BioRNA Daily (Antiscar)'].includes(v)?'antiscar':['c','BioRNA-C'].includes(v)?'biorna-c':'unspecified';
 const pack=v=>['2','8','24'].includes(v)?v:'unspecified';
 const channel=()=>{
  const medium=(params.get('utm_medium')||'').toLowerCase();
  const utm=params.get('utm_source');
  if(['cpc','ppc','paid','paid_social','paid-social','cpm','display','paid_search','paid-search'].includes(medium))return 'paid';
  if(['email','newsletter'].includes(medium))return 'email';
  if(['social','organic-social','organic_social'].includes(medium))return 'social';
  if(['organic','organic-search','organic_search'].includes(medium))return 'organic_search';
  if(medium||utm)return 'campaign_other';
  try{
   const host=new URL(document.referrer).hostname.toLowerCase();
   if(/(^|\.)(google\.com|bing\.com|duckduckgo\.com|yahoo\.com)$/.test(host))return 'organic_search';
   if(/(^|\.)(instagram\.com|facebook\.com|linkedin\.com|tiktok\.com)$/.test(host))return 'social';
   if(host!==location.hostname&&!/(^|\.)smoothscar\.com$/.test(host))return 'referral';
  }catch{}
  return 'direct';
 };
 const channels=['direct','paid','email','social','organic_search','campaign_other','referral'];
 let source=channel();
 if(allowed){try{
   const prior=sessionStorage.getItem('smoothscar-channel');
   if(!params.has('utm_medium')&&!params.has('utm_source')&&channels.includes(prior))source=prior;
   sessionStorage.setItem('smoothscar-channel',source);
 }catch{}}
 const device=devices();
 if(form){
  if(form.elements.measurement_allowed)form.elements.measurement_allowed.value=allowed?'1':'0';
  if(form.elements.conversion_channel)form.elements.conversion_channel.value=allowed?source:'';
  if(form.elements.conversion_device)form.elements.conversion_device.value=allowed?device:'';
 }
 if(!allowed)return;
 const sent=new Set();
 window.smoothscarTrack=(event,selection={})=>{
  if(!['page_view','product_choice','inquiry_start','form_post_ok','form_post_error'].includes(event))return;
  const sku=product(selection.product??form?.elements.product?.value??params.get('product')??(path.includes('biorna-daily')?'daily':path.includes('biorna-c')?'c':''));
  const size=pack(selection.pack??form?.elements.size?.value??params.get('size'));
  const key=event==='product_choice'?event+':'+sku+':'+size:event;
  if(sent.has(key))return;
  sent.add(key);
  fetch('/.netlify/functions/conversion-event',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({event,audience,page,sku,pack:size,source,device}),keepalive:true}).catch(()=>{});
 };
 window.smoothscarTrack('page_view');
 document.addEventListener('click',event=>{
  const link=event.target.closest?.('a[href]');if(!link)return;
  const url=new URL(link.href,location.origin);
  if(url.origin!==location.origin)return;
  const value=url.searchParams.get('product')||(url.pathname==='/products/biorna-daily/'?'daily':url.pathname==='/products/biorna-c/'?'c':'');
  if(value&&['/customer/','/products/biorna-daily/','/products/biorna-c/'].includes(url.pathname))window.smoothscarTrack('product_choice',{product:value,pack:url.searchParams.get('size')});
 });
 form?.addEventListener('input',()=>window.smoothscarTrack('inquiry_start'),{once:true});
 form?.elements.product?.addEventListener('change',()=>window.smoothscarTrack('product_choice'));
})();
