// 현황판 서버 상태 (Cloudflare KV: BOARD_KV, 키 "state")
const J=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}});
const D="(mon|tue|wed|thu|fri|sat)",W="\\d{4}-\\d\\d-\\d\\d";
const RULES=[
 [new RegExp(`^${W}\\/${D}\\/(yt|ytd|ig|th)$`),v=>["done","wait","pub"].includes(v),"post"],
 [new RegExp(`^link:${W}\\/${D}\\/(yt|ig|th)$`),v=>v===""||(typeof v==="string"&&v.length<=300&&/^https:\/\//.test(v))],
 [new RegExp(`^text:${W}\\/${D}\\/(yt|ytd|ig|th)$`),v=>typeof v==="string"&&v.length<=6000],
 [new RegExp(`^ok:${W}\\/${D}$`),v=>["done","wait","fix"].includes(v)],
 [new RegExp(`^memo:${W}\\/${D}$`),v=>typeof v==="string"&&v.length<=500],
 [new RegExp(`^step:${W}\\/(find|dl|stt|split|qt|shorts|copy)$`),v=>v===""||(v&&["done","run","wait","bad"].includes(v.s)&&String(v.note||"").length<=200)],
 [/^now$/,v=>v===""||(v&&String(v.msg||"").length<=200&&String(v.who||"").length<=20)],
 [/^acc:[a-z0-9_-]{1,20}$/,v=>v===""||(v&&typeof v==="object"&&JSON.stringify(v).length<=3000)],
 [/^cfg$/,v=>v===""||v&&typeof v==="object"&&!Array.isArray(v)&&JSON.stringify(v).length<=5000],
 [new RegExp(`^vid:${W}$`),v=>v===""||(v&&typeof v==="object"&&JSON.stringify(v).length<=3000)]
];
export async function onRequest({request,env}){
  const kv=env.BOARD_KV; if(!kv)return J({error:"저장소(KV) 연결이 없습니다"},503);
  let st={};try{st=JSON.parse(await kv.get("state")||"{}")}catch(e){}
  st.post=st.post||{};st.kv=st.kv||{};st.log=st.log||[];
  if(request.method==="GET")return J(st);
  if(request.method!=="POST")return J({error:"method"},405);
  const o=request.headers.get("origin"),h=new URL(request.url).host;
  if(!o||new URL(o).host!==h)return J({error:"origin"},403);
  let b;try{b=await request.json()}catch(e){return J({error:"json"},400)}
  const set=b&&b.set?b.set:(b&&b.k?{[b.k]:b.v}:null);
  if(!set||typeof set!=="object")return J({error:"값 형식"},400);
  const ents=Object.entries(set);if(!ents.length||ents.length>20)return J({error:"값 개수"},400);
  for(const [k,v] of ents){const r=RULES.find(x=>x[0].test(k));if(!r||!r[1](v))return J({error:"값 형식: "+k},400)}
  const t=new Date().toISOString(),who=String(b.by||"사용자").slice(0,10);
  for(const [k,v] of ents){
    const r=RULES.find(x=>x[0].test(k));
    if(r[2]==="post")st.post[k]=v;
    else if(v===""||v===null)delete st.kv[k];
    else st.kv[k]=(k.startsWith("now")&&typeof v==="object")?Object.assign({since:t},v):v;
    st.log.unshift({t,k,v:typeof v==="string"?v.slice(0,80):(v&&v.s)||(v&&v.msg?String(v.msg).slice(0,80):""),by:who});
  }
  st.log=st.log.slice(0,300);st.updated=t;
  await kv.put("state",JSON.stringify(st));return J(st);
}
