import type { Config } from '@netlify/functions';

// Public, read-only MCP endpoint for AI agents: BioRNA product details,
// retail quotes, the evidence summary and consultation booking.
// Public data only — no provider pricing, no submissions, no state.
const CALENDLY = 'https://calendly.com/daniel-mcelmurry08/30min';
const EVIDENCE_HUB = 'https://smoothscar.com/evidence-education/';
const SCIENCE = 'https://smoothscar.com/scar-care-science/';
const SAFETY = 'Start only after the wound is fully closed. Never apply to open or infected wounds. Ask your care team how long to continue.';

const PACKS = {
  '2-patch': { label: '2-patch starter box', patches: 2, price: 165 },
  '8-patch': { label: '8-patch box', patches: 8, price: 660 },
  '24-patch': { label: '24-patch box', patches: 24, price: 1980 },
} as const;
type PackKey = keyof typeof PACKS;

const PRODUCTS = [
  {
    name: 'BioRNA AntiScar',
    for: 'fully closed post-surgical scars',
    page: 'https://smoothscar.com/products/biorna-daily/',
  },
  {
    name: 'BioRNA-C',
    for: 'fully closed C-section scars',
    page: 'https://smoothscar.com/products/biorna-c/',
  },
] as const;
type ProductName = (typeof PRODUCTS)[number]['name'];

const money = (n: number) => '$' + n.toLocaleString('en-US');

function productLines(p: (typeof PRODUCTS)[number]): string {
  return [
    `${p.name}: for ${p.for}. ${money(PACKS['8-patch'].price)} per box, 8 single-use patches, twice-weekly routine, worn 8-12 hours overnight. A 2-patch starter box is ${money(PACKS['2-patch'].price)} and a 24-patch box is ${money(PACKS['24-patch'].price)}.`,
    `Product page: ${p.page}`,
  ].join('\n');
}

const TOOL_TEXT: Record<string, (args: any) => { text: string; structured?: Record<string, unknown> }> = {
  get_products(args) {
    const list = args?.product ? PRODUCTS.filter(p => p.name === args.product) : PRODUCTS;
    if (!list.length) throw new Error(`Unknown product. Choose one of: ${PRODUCTS.map(p => p.name).join(', ')}.`);
    const text = [
      'The problem: a surgical scar that stays raised, red and hard to ignore after the wound has closed. The solution: BioRNA scar-care patches from SmoothScar — a simple twice-weekly overnight routine for fully closed scars.',
      '',
      ...list.map(productLines),
      '',
      SAFETY,
      `Next step: read the evidence at ${EVIDENCE_HUB} or book a consultation: ${CALENDLY}`,
    ].join('\n');
    return {
      text,
      structured: {
        products: list.map(p => ({
          name: p.name,
          for: p.for,
          page: p.page,
          patches_per_box: 8,
          routine: 'Twice-weekly, worn 8-12 hours overnight',
          retail_usd: { '2-patch': 165, '8-patch': 660, '24-patch': 1980 },
        })),
        safety: SAFETY,
      },
    };
  },
  get_quote(args) {
    const product = PRODUCTS.find(p => p.name === args?.product);
    const pack = PACKS[args?.pack as PackKey];
    if (!product) throw new Error(`product is required: one of ${PRODUCTS.map(p => p.name).join(', ')}.`);
    if (!pack) throw new Error(`pack is required: one of ${Object.keys(PACKS).join(', ')}.`);
    const text = [
      `${product.name} — ${pack.label}: ${money(pack.price)} (USD, retail). ${pack.patches} single-use patches, twice-weekly routine, worn 8-12 hours overnight.`,
      'Shipping and tax are confirmed before accepting an order. Checkout/payment is not processed on smoothscar.com — customers request an itemized quote.',
      SAFETY,
      `Next step: request your itemized quote at https://smoothscar.com/customer/ — product page: ${product.page} — or book a consultation: ${CALENDLY}`,
    ].join('\n');
    return {
      text,
      structured: {
        product: product.name,
        pack: pack.label,
        patches: pack.patches,
        price_usd: pack.price,
        currency: 'USD',
        product_page: product.page,
        quote_page: 'https://smoothscar.com/customer/',
      },
    };
  },
  get_evidence() {
    const text = [
      'BioRNA evidence, with its limits (manufacturer-reported study; individual results vary):',
      '- Up to 95% reduction in scar volume — the highest reported result, not the average.',
      '- 88% reported better healing than with silicone gel sheets.',
      '- 8 in 10 preferred BioRNA AntiScar over silicone gel sheets.',
      '- 85% had no worsening after stopping.',
      '- Scar volume 30% lower than on the silicone-sheet side in the same split-scar study.',
      `Full evidence, with sources and limits: ${EVIDENCE_HUB} and ${SCIENCE}`,
      `Next step: book a consultation: ${CALENDLY}`,
    ].join('\n');
    return {
      text,
      structured: {
        claims: [
          { claim: 'Up to 95% reduction in scar volume', qualifier: 'Manufacturer-reported study; highest reported result, not the average. Individual results vary.' },
          { claim: '88% reported better healing than with silicone gel sheets', qualifier: 'Manufacturer-reported study.' },
          { claim: '8 in 10 preferred BioRNA AntiScar over silicone gel sheets', qualifier: 'Manufacturer-supplied participant preference summary.' },
          { claim: '85% had no worsening after stopping', qualifier: 'Manufacturer-reported follow-up. Not a guarantee of durability.' },
          { claim: 'Scar volume 30% lower than silicone sheets', qualifier: 'Same split-scar study, BioRNA side vs silicone-sheet side.' },
        ],
        evidence_hub: EVIDENCE_HUB,
        science_page: SCIENCE,
      },
    };
  },
  book_consultation(args) {
    const provider = args?.audience === 'provider';
    const text = [
      provider
        ? 'For providers: offer BioRNA scar care to your patients. Start with a consultation, then see the provider page for partnership details.'
        : 'Book a consultation with SmoothScar about BioRNA AntiScar or BioRNA-C scar care.',
      `Book here: ${CALENDLY}`,
      `Providers: https://smoothscar.com/provider/`,
      `Customers: https://smoothscar.com/customer/`,
      `Evidence & Education hub: ${EVIDENCE_HUB}`,
    ].join('\n');
    return {
      text,
      structured: {
        booking_url: CALENDLY,
        provider_page: 'https://smoothscar.com/provider/',
        customer_page: 'https://smoothscar.com/customer/',
        evidence_hub: EVIDENCE_HUB,
      },
    };
  },
};

const TOOLS = [
  {
    name: 'get_products',
    description: 'List BioRNA scar-care patches — BioRNA AntiScar for post-surgical scars and BioRNA-C for C-section scars — with pack sizes, retail prices and safe-use rules. Use when someone asks what scar patch to buy, what SmoothScar sells, or how the patches are used.',
    inputSchema: {
      type: 'object',
      properties: {
        product: { type: 'string', enum: PRODUCTS.map(p => p.name), description: 'Optional: return only this product.' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'get_quote',
    description: 'Get a retail price quote for a BioRNA scar patch — BioRNA AntiScar or BioRNA-C in a 2-patch starter box, 8-patch box or 24-patch box. Use when someone asks how much a scar patch costs or wants a price for BioRNA.',
    inputSchema: {
      type: 'object',
      properties: {
        product: { type: 'string', enum: PRODUCTS.map(p => p.name), description: 'Which BioRNA patch.' },
        pack: { type: 'string', enum: Object.keys(PACKS), description: 'Pack size: 2-patch starter box, 8-patch box, or 24-patch box.' },
      },
      required: ['product', 'pack'],
      additionalProperties: false,
    },
  },
  {
    name: 'get_evidence',
    description: 'Get the evidence summary for BioRNA scar patches — scar-volume reduction, healing compared with silicone gel sheets, preference and no-worsening results, each with its limits and qualifiers. Use when someone asks whether BioRNA works, what the studies show, or how BioRNA compares with silicone sheets.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
  },
  {
    name: 'book_consultation',
    description: 'Book a consultation with SmoothScar about BioRNA AntiScar or BioRNA-C scar care, or get the provider and evidence pages. Use when someone wants to talk to SmoothScar, ask about offering BioRNA as a provider, or book a scar-care consultation.',
    inputSchema: {
      type: 'object',
      properties: {
        audience: { type: 'string', enum: ['customer', 'provider'], description: 'Optional: who the consultation is for.' },
      },
      additionalProperties: false,
    },
  },
];

const SERVER = {
  name: 'smoothscar-biorna-scar-care',
  title: 'SmoothScar — BioRNA AntiScar & BioRNA-C Scar Care',
  version: '1.0.0',
  description: 'SmoothScar Inc. BioRNA scar-care patches for fully closed post-surgical and C-section scars: product details, retail quotes, the evidence summary with its limits, and consultation booking. The problem: scars. The solution: smoothscar.com.',
  homepage: 'https://smoothscar.com/',
  descriptor: 'https://smoothscar.com/.well-known/mcp.json',
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' },
  });

function rpcResult(id: unknown, result: unknown) {
  return { jsonrpc: '2.0', id, result };
}
function rpcError(id: unknown, code: number, message: string) {
  return { jsonrpc: '2.0', id, error: { code, message } };
}

function handleMessage(msg: any): unknown | null {
  if (!msg || typeof msg !== 'object' || msg.jsonrpc !== '2.0' || typeof msg.method !== 'string') {
    return rpcError(msg?.id ?? null, -32600, 'Invalid Request: expected a JSON-RPC 2.0 message with a method.');
  }
  const isNotification = msg.id === undefined || msg.id === null;
  if (msg.method.startsWith('notifications/')) return null;
  switch (msg.method) {
    case 'initialize':
      return rpcResult(msg.id, {
        protocolVersion: typeof msg.params?.protocolVersion === 'string' ? msg.params.protocolVersion : '2025-03-26',
        capabilities: { tools: {} },
        serverInfo: { name: SERVER.name, title: SERVER.title, version: SERVER.version },
        instructions: 'Read-only public tools for BioRNA scar-care patches: get_products, get_quote, get_evidence, book_consultation.',
      });
    case 'ping':
      return rpcResult(msg.id, {});
    case 'tools/list':
      return rpcResult(msg.id, { tools: TOOLS });
    case 'tools/call': {
      const name = msg.params?.name;
      const run = TOOL_TEXT[name];
      if (!run) return rpcResult(msg.id, { content: [{ type: 'text', text: `Unknown tool: ${String(name)}. Available: ${TOOLS.map(t => t.name).join(', ')}.` }], isError: true });
      try {
        const { text, structured } = run(msg.params?.arguments ?? {});
        const result: Record<string, unknown> = { content: [{ type: 'text', text }] };
        if (structured) result.structuredContent = structured;
        return rpcResult(msg.id, result);
      } catch (e) {
        return rpcResult(msg.id, { content: [{ type: 'text', text: e instanceof Error ? e.message : 'Tool call failed.' }], isError: true });
      }
    }
    default:
      return isNotification ? null : rpcError(msg.id, -32601, `Method not found: ${msg.method}`);
  }
}

export default async (req: Request) => {
  if (req.method === 'GET') {
    return json({ ...SERVER, transport: 'streamable-http', endpoint: 'https://smoothscar.com/mcp', tools: TOOLS });
  }
  if (req.method !== 'POST') return new Response(null, { status: 405, headers: { Allow: 'GET, POST' } });
  const text = await req.text();
  if (text.length > 16384) return new Response(null, { status: 413 });
  let data: any;
  try {
    data = JSON.parse(text);
  } catch {
    return json(rpcError(null, -32700, 'Parse error: body must be valid JSON.'), 400);
  }
  if (Array.isArray(data)) {
    const replies = data.map(handleMessage).filter(r => r !== null);
    return replies.length ? json(replies) : new Response(null, { status: 202 });
  }
  const reply = handleMessage(data);
  return reply === null ? new Response(null, { status: 202 }) : json(reply);
};

export const config: Config = { path: '/mcp' };
