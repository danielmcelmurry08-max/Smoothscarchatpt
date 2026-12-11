import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
import endpoint from '../netlify/functions/conversion-event.mts';
import quotes from '../netlify/functions/quote-verified.mts';
const code=await readFile('site/conversion-events.js','utf8');
const root='https://smoothscar.com';
const mount=(privacy=false)=>{
 const payloads=[],stored=new Map(),fields=Object.fromEntries(['measurement_allowed','conversion_channel','conversion_device','product','size'].map(x=>[x,{value:x==='product'?'BioRNA-C':x==='size'?'8':'',addEventListener(){}}]));
 const listeners={};const form={elements:fields,addEventListener:(n,f)=>listeners[n]=f};
 const window={};
 runInNewContext(code,{URL,URLSearchParams,location:new URL(root+'/customer/?utm_medium=cpc&utm_source=private-attribution&email=private@example.com'),navigator:{globalPrivacyControl:privacy},window,matchMedia:()=>({matches:true}),document:{querySelector:()=>form,addEventListener(){},referrer:''},sessionStorage:{getItem:k=>stored.get(k),setItem:(k,v)=>stored.set(k,v)},fetch:async(_,x)=>payloads.push(JSON.parse(x.body))});
 return {fields,payloads,window,listeners};
};
let m=mount();m.listeners.input();m.listeners.input();m.window.smoothscarTrack('form_post_ok');m.window.smoothscarTrack('form_post_ok');
assert.deepEqual(m.payloads.map(x=>x.event),['page_view','inquiry_start','form_post_ok']);
assert.equal(m.fields.measurement_allowed.value,'1');
assert.equal(m.payloads[1].source,'paid');assert.equal(m.payloads[1].device,'mobile');
assert.equal(m.payloads[1].sku,'biorna-c');assert.equal(m.payloads[1].pack,'8');
assert.doesNotMatch(JSON.stringify(m.payloads),/example|private-attribution|email=/);
m=mount(true);assert.equal(m.payloads.length,0);assert.equal(m.fields.measurement_allowed.value,'0');
const records=[];const log=console.log;console.log=(x)=>records.push(JSON.parse(x));
try {
 const valid={event:'page_view',audience:'entry',page:'home',sku:'unspecified',pack:'unspecified',source:'direct',device:'desktop'};
 const call=(data,origin=root,headers={})=>endpoint(new Request(root+'/.netlify/functions/conversion-event',{method:'POST',headers:{origin,'content-type':'application/json',...headers},body:JSON.stringify(data)}));
 assert.equal((await call({...valid, event:'inquiry_success'})).status,400);
 assert.equal((await call({...valid, source:'private@example.com'})).status,400);
 assert.equal((await call({...valid, email:'private@example.com'})).status,400);
 assert.equal((await call(valid,'https://elsewhere.example')).status,403);
 assert.equal((await call(valid,root,{'sec-gpc':'1'})).status,204);
 assert.equal(records.length,0);
 assert.equal((await call(valid)).status,204);assert.equal(records[0].event,'page_view');
 quotes.formSubmitted({data:{'form-name':'provider-access',measurement_allowed:'0'}});
 quotes.formSubmitted({data:{'form-name':'unrelated',measurement_allowed:'1'}});
 assert.equal(records.length,1);
 quotes.formSubmitted({data:{provider_workflow:'customer-quotes', measurement_allowed:'1',product:'BioRNA-C',size:'8',conversion_channel:'private@example.com',conversion_device:'mobile',email:'private@example.com',comments:'do not log'}});
 assert.deepEqual(records[1],{type:'smoothscar_conversion',event:'inquiry_success',audience:'customer',sku:'biorna-c',pack:'8',source:'unspecified',device:'mobile'});
} finally {console.log=log;}
for(const name of ['customer','provider']){
 const html=await readFile('site/'+name+'/index.html','utf8');
 const form=html.match(/<form\b[^>]*data-quote-form[^>]*>[\s\S]*?<\/form>/)?.[0];
 assert.ok(form);
 for(const field of ['form-name','measurement_allowed','conversion_channel','conversion_device','reference','website'])assert.equal([...form.matchAll(new RegExp('name="'+field+'"','g'))].length,1);
 assert.equal([...form.matchAll(/type="submit"/g)].length,1);
}
console.log('Verified anonymous conversion events, privacy opt-outs, server-confirmed inquiry logic and both static forms.');
