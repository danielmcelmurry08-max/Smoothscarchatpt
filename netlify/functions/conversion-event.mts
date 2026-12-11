import type { Config } from '@netlify/functions';
import {channels,devices,skus,packs} from '../../lib/conversion-dimensions.mjs';

const schema = {
 event: ['page_view','product_choice','inquiry_start','form_post_ok','form_post_error'],
 audience: ['customer','provider','entry'],
 page: ['home','customer','product','provider','education'],
 sku: skus, pack: packs, source: channels, device: devices
};

export default async (req: Request) => {
 const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
 if(req.method!=='POST')return new Response(null,{status:405,headers:{...headers,Allow:'POST'}});
 const origin=req.headers.get('origin');
 if(!origin||origin!==new URL(req.url).origin)return new Response(null,{status:403,headers});
 if(req.headers.get('sec-gpc')==='1'||req.headers.get('dnt')==='1')return new Response(null,{status:204,headers});
 if(!req.headers.get('content-type')?.startsWith('application/json'))return new Response(null,{status:415,headers});
 const text=await req.text();if(text.length>240)return new Response(null,{status:413,headers});
 let data;try{data=JSON.parse(text);}catch{return new Response(null,{status:400,headers});}
 if(!data||typeof data!=='object'||Array.isArray(data)||Object.keys(data).length!==Object.keys(schema).length||Object.entries(schema).some(([key,values])=>!values.includes(data[key])))return new Response(null,{status:400,headers});
 const dimensions=Object.fromEntries(Object.keys(schema).map(key=>[key,data[key]]));
 console.log(JSON.stringify({type:'smoothscar_conversion',...dimensions}));
 return new Response(null,{status:204,headers});
};
export const config: Config={rateLimit:{action:'rate_limit',aggregateBy:'ip',windowSize:60,windowLimit:20}};
