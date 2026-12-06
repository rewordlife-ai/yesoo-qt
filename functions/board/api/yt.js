// 유튜브 채널 공개 영상 목록 (공식 RSS, 키 필요 없음). 5분 캐시.
const CH="UCN4zm1g1XUyyn5RRHUQn0Iw";
const un=s=>s.replace(/&amp;/g,"&").replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&lt;/g,"<").replace(/&gt;/g,">");
export async function onRequest(){
  const url="https://www.youtube.com/feeds/videos.xml?channel_id="+CH;
  try{
    const r=await fetch(url,{cf:{cacheTtl:300,cacheEverything:true}});
    if(!r.ok)throw new Error("rss "+r.status);
    const x=await r.text();
    const items=[...x.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map(m=>{const e=m[1],g=re=>{const a=e.match(re);return a?un(a[1]):""};
      return {id:g(/<yt:videoId>([^<]+)/),title:g(/<title>([^<]*)/),published:g(/<published>([^<]+)/),views:+g(/views="(\d+)"/)||0,likes:+g(/count="(\d+)"/)||0,link:g(/<link rel="alternate" href="([^"]+)/)}});
    return new Response(JSON.stringify({ok:true,at:new Date().toISOString(),items}),{headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}});
  }catch(e){return new Response(JSON.stringify({ok:false,error:String(e.message||e),items:[]}),{status:200,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}})}
}
