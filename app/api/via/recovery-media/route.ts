import { NextResponse } from "next/server"
import { recoveryRole, recoveryRequestAllowed } from "../../../recovery-access"
import { recoveryPublicationAllows } from "../../../recovery-publication"
export const dynamic = "force-dynamic"
let active=0, blockedUntil=0
const MAX=10*1024*1024
const fail=(status:number)=>NextResponse.json({status},{status,headers:{"Cache-Control":"no-store"}})
export async function POST(request:Request){
 const key=request.headers.get("x-via-public-key")||""
 if(!recoveryRequestAllowed(request,key))return fail(403)
 const jwt=request.headers.get("authorization")?.match(/^Bearer (.+)$/)?.[1]||""
 const host=request.headers.get("host")
 if(!host||request.headers.get("origin")!==new URL(request.url).protocol+"//"+host||!/^BC1[1-9A-HJ-NP-Za-km-z]{40,60}$/.test(key)||!jwt||jwt.length>8192)return fail(403)
 let url:string, postHash:string
 try{const raw=await request.text();if(raw.length>2048)return fail(400);const body=JSON.parse(raw);url=body.url;postHash=body.postHash}catch{return fail(400)}
 if(typeof url!=="string"||!/^https:\/\/images\.deso\.org\/[a-f0-9]{64}\.(webp|png|jpg|jpeg|gif|avif)$/.test(url))return fail(400)
 if(active>=2||Date.now()<blockedUntil)return fail(429)
 active++
 try{
 const signal=AbortSignal.any([request.signal,AbortSignal.timeout(30000)])
 const auth=await fetch("https://node.deso.org/api/v0/get-user-global-metadata",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({UserPublicKeyBase58Check:key,JWT:jwt}),cache:"no-store",redirect:"error",signal})
 if(auth.status===429){blockedUntil=Date.now()+60000;return fail(429)}
 if(!auth.ok)return fail(403)
 if(process.env.VERCEL_ENV==="production" && !await recoveryPublicationAllows(key,postHash,url,request))return fail(403)
 const r=await fetch(url,{redirect:"error",cache:"no-store",signal})
 if(r.status===429){blockedUntil=Date.now()+60000;return fail(429)}
 if(!r.ok||!r.body)return fail(r.ok?502:r.status)
 const mime=r.headers.get("content-type")?.split(";")[0]||""
 const n=Number(r.headers.get("content-length"))
 if(!/^image\/(webp|png|jpeg|gif|avif)$/.test(mime)||!Number.isSafeInteger(n)||n<=0||n>MAX){await r.body.cancel();return fail(413)}
 const reader=r.body.getReader();const chunks:Uint8Array[]=[];let total=0
 while(true){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>MAX||total>n){await reader.cancel();return fail(413)}chunks.push(value)}
 if(total!==n)return fail(502)
 const bytes=new Uint8Array(total);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.byteLength}
 return new Response(bytes,{headers:{"Content-Type":mime,"Content-Length":String(total),"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}})
 }catch(e){return fail(e instanceof Error&&e.name==="TimeoutError"?504:502)}finally{active--}
}