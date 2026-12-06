// 현황판 상태 저장소(게시 여부 등). /board/_middleware.js 의 접속 코드 확인을 먼저 통과해야 도달합니다.
const J=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}});
export async function onRequest({request,env}){
  const kv=env.BOARD_KV;
  if(!kv)return J({error:"저장소(KV) 연결이 없습니다"},503);
  let st={};try{st=JSON.parse(await kv.get("state")||"{}")}catch(e){}
  if(!st.post)st.post={};
  if(request.method==="GET")return J(st);
  if(request.method!=="POST")return J({error:"method"},405);
  const o=request.headers.get("origin"),h=new URL(request.url).host;
  if(!o||new URL(o).host!==h)return J({error:"origin"},403);
  let b;try{b=await request.json()}catch(e){return J({error:"json"},400)}
  const k=String(b.k||""),v=b.v;
  if(!/^\d{4}-\d\d-\d\d\/(mon|tue|wed|thu|fri|sat)\/(yt|ytd|ig|th)$/.test(k)||!["done","wait","ready"].includes(v))return J({error:"값 형식"},400);
  st.post[k]=v;st.updated=new Date().toISOString();
  (st.log=st.log||[]).unshift({t:st.updated,k,v});st.log=st.log.slice(0,200);
  await kv.put("state",JSON.stringify(st));
  return J(st);
}
