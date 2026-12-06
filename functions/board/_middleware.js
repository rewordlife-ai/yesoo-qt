// /board/* 접근 보호: Cloudflare Pages 비밀 값 BOARD_CODE 와 같은 코드를 입력해야 열림.
// 코드가 설정돼 있지 않으면 전부 잠김(안전한 쪽으로 실패).
const enc = new TextEncoder();
async function tok(secret) {
  const k = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const s = await crypto.subtle.sign("HMAC", k, enc.encode("rw-board-v1"));
  return [...new Uint8Array(s)].map(b => b.toString(16).padStart(2, "0")).join("");
}
function eq(a, b) { if (a.length !== b.length) return false; let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; }
const H = { "content-type": "text/html;charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex, nofollow" };
function page(msg, locked) {
  const form = locked ? "" : `<form method="post"><input name="code" type="password" autocomplete="current-password" placeholder="접속 코드" autofocus required><button>열기</button></form>`;
  return new Response(`<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>RewordLife 현황판</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#14212b;font:15px/1.6 system-ui,"Noto Sans KR",sans-serif;color:#17212b}
.c{background:#fff;border-radius:14px;padding:28px;width:min(360px,92vw)}h1{font-size:18px;margin:0 0 6px}p{margin:0 0 14px;color:#667487;font-size:13.5px}
input{width:100%;padding:10px 12px;border:1px solid #dde3ea;border-radius:8px;font:inherit;margin-bottom:10px;box-sizing:border-box}
button{width:100%;padding:10px;border:0;border-radius:8px;background:#1f6f78;color:#fff;font:inherit;font-weight:600;cursor:pointer}.e{color:#c0392b}</style>
<div class="c"><h1>RewordLife 종합현황판</h1><p class="${locked ? "e" : ""}">${msg}</p>${form}</div></html>`, { status: 401, headers: H });
}
export async function onRequest({ request, env, next }) {
  const secret = env.BOARD_CODE;
  if (!secret) return page("접속 코드가 아직 설정되지 않아 잠겨 있습니다. Cloudflare Pages 설정에서 BOARD_CODE를 넣어 주세요.", true);
  const t = await tok(secret);
  const m = (request.headers.get("cookie") || "").match(/(?:^|;\s*)rwb=([0-9a-f]+)/);
  if (m && eq(m[1], t)) {
    const r = await next(); const n = new Response(r.body, r);
    n.headers.set("cache-control", "no-store"); n.headers.set("x-robots-tag", "noindex, nofollow"); return n;
  }
  if (request.method === "POST") {
    const f = await request.formData(); const code = String(f.get("code") || "");
    if (eq(await tok(code), t)) {
      return new Response(null, { status: 303, headers: { location: new URL(request.url).pathname, "set-cookie": "rwb=" + t + "; Path=/board; Max-Age=2592000; HttpOnly; Secure; SameSite=Lax", "cache-control": "no-store" } });
    }
    await new Promise(r => setTimeout(r, 1200));
    return page("코드가 맞지 않습니다.", false);
  }
  return page("접속 코드를 입력하세요.", false);
}
