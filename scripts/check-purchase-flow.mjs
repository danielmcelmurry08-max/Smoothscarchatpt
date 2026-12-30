import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
const customer = await readFile('site/customer/index.html', 'utf8');
const product = await readFile('site/products/biorna-c/index.html', 'utf8');
const confirmation = await readFile('site/customer-confirmation.html', 'utf8');
const code = await readFile('site/quote.js', 'utf8');
for (const html of [customer, product]) {
 const bundles = html.split('id="bundles"')[1].split('</section>')[0];
 for (const [quantity, total, unit] of [[1,'660','660'], [2,'1,320','660'], [3,'1,980','660'], [4,'2,640','660']]) {
  assert.ok(bundles.includes('$' + total + '<span'));
  assert.ok(bundles.includes('$' + unit + ' per box'));
  assert.ok(bundles.includes('quantity=' + quantity + '#apply'));
 }
}
const quote = customer.split('id="apply"')[1].split('id="silicone-comparison"')[0];
assert.deepEqual([...new Set([...quote.matchAll(/\$([\d,]+)/g)].map(match => match[1]))].sort(), ['18','25','660']);
assert.ok(!quote.includes('data-review-subtotal'));
assert.ok(!confirmation.includes('submitted-offer') && !confirmation.includes('Choose your supply'));
assert.doesNotMatch(customer,/id="inquiry-review"|src="\/purchase-flow.js"/);
assert.match(customer,/type="submit" data-direct-submit/);
function mount(product, quantity, size='8') {
 const fields=Object.fromEntries(Object.entries({product,quantity,size}).map(([name,value])=>[name,{value,addEventListener(){}}]));
 const summary={innerHTML:''};
 const form={elements:fields,addEventListener(){},getAttribute:()=> 'customer-quotes'};
 const document={querySelector:s=>({'[data-quote-form]':form,'#quote-product-summary':summary}[s]??null)};
 runInNewContext(code,{URLSearchParams,location:{pathname:'/customer/',search:'',hash:''},document,window:{addEventListener(){}}});
 return summary.innerHTML;
}
for(const [product, quantity, size, total] of [['BioRNA-C','1','2','$175'],['BioRNA-C','4','8','$2,640'],['BioRNA-C','3','24','$5,940'],['BioRNA AntiScar','2','8','$1,320'],['BioRNA AntiScar','1','24','$1,980']]) {
 const text=mount(product,quantity,size);
 assert.ok(text.includes(total+' total'));
 assert.ok(text.includes(size+' patches'));
 assert.equal(text.includes('twice weekly'),product==='BioRNA-C');
}
console.log('Verified public bundle totals, live quote preselection, and a direct submission flow.');
