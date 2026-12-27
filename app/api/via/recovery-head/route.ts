import { NextResponse } from "next/server"
import { recoveryRole, recoveryRequestAllowed } from "../../../recovery-access"
import { recoveryPublicationAllows } from "../../../recovery-publication"
export const dynamic = "force-dynamic"
const headers = {"Cache-Control":"no-store"}
let active=0, blockedUntil=0
const sessions=new Map<string,number>()
const reply=(status:number,bytes:number|null=null,mime:string|null=null,retry?:string)=>NextResponse.json({status,bytes,mime},{status:status>=200&&status<300?200:status,headers:{...headers,...(retry?{"Retry-After":retry}:{})}})
export async function POST(request:Request){
 const key=request.headers.get("x-via-public-key")||""
 if(!recoveryRequestAllowed(request,key))return reply(403)
 const jwt=request.headers.get("authorization")?.match(/^Bearer (.+)$/)?.[1]||""
 if(!/^BC1[1-9A-HJ-NP-Za-km-z]{40,60}$/.test(key)||!jwt||jwt.length>8192)return reply(403)
 const origin=request.headers.get("origin"); const host=request.headers.get("host"); if(!origin||!host||origin!==new URL(request.url).protocol+"//"+host)return reply(403)
 let url:string, postHash:string
 try{const raw=await request.text();if(raw.length>2048)return reply(400);const body=JSON.parse(raw);url=body.url;postHash=body.postHash}catch{return reply(400)}
 if(typeof url!=="string"||!/^https:\/\/images\.deso\.org\/[a-f0-9]{64}\.(webp|png|jpg|jpeg|gif|avif)$/i.test(url)||!url.startsWith("https://images.deso.org/"))return reply(400)
 if(Date.now()<blockedUntil||active>=3)return reply(429,null,null,String(Math.max(1,Math.ceil((blockedUntil-Date.now())/1000))))
 active++
 try{
 const cacheKey=key+":"+jwt
 if((sessions.get(cacheKey)||0)<Date.now()){
 const auth=await fetch("https://node.deso.org/api/v0/get-user-global-metadata",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({UserPublicKeyBase58Check:key,JWT:jwt}),cache:"no-store",redirect:"error",signal:AbortSignal.timeout(8000)})
 if(auth.status===429){blockedUntil=Date.now()+60000;return reply(429,null,null,"60")}
 if(!auth.ok)return reply(403)
 if(sessions.size>=100)sessions.clear()
 sessions.set(cacheKey,Date.now()+60000)
 }
 if(process.env.VERCEL_ENV==="production" && !await recoveryPublicationAllows(key,postHash,url,request))return reply(403)
 const r=await fetch(url,{method:"HEAD",redirect:"error",credentials:"omit",cache:"no-store",signal:AbortSignal.any([request.signal,AbortSignal.timeout(8000)])})
 if(r.status===429){const retry=r.headers.get("retry-after")||"60";const seconds=/^\d+$/.test(retry)?Number(retry):Math.ceil((Date.parse(retry)-Date.now())/1000);blockedUntil=Date.now()+1000*Math.max(1,Number.isFinite(seconds)?seconds:60);return reply(429,null,null,retry)}
 if(!r.ok)return reply(r.status>=400&&r.status<=599?r.status:502)
 const raw=r.headers.get("content-length"), n=Number(raw),mime=r.headers.get("content-type")?.split(";")[0]||null
 return reply(200,raw!==null&&Number.isSafeInteger(n)&&n>=0?n:null,mime)
 }catch(e){return reply(e instanceof Error&&e.name==="TimeoutError"?504:502)}finally{active--}
}

