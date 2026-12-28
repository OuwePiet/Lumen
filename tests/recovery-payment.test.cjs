const test = require("node:test")
const assert = require("node:assert/strict")
const ts = require("typescript")
const fs = require("node:fs")
const Module = require("node:module")

// Exercise the real Next handlers with in-memory private Blob and DeSo responses.
const original = Module._load
Module._load = function(name,...args) {
  if (name === "server-only") return {}
  return original.call(this,name,...args)
}
require.extensions[".ts"] = (mod,file) => mod._compile(ts.transpileModule(fs.readFileSync(file,"utf8"),{
  compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}
}).outputText,file)
const pay = require("../app/recovery-creator-payment.ts")
const access = require("../app/recovery-access.ts")
const route = name => require("../app/api/via/recovery-"+name+"/route.ts").POST
const actor = "BC1"+"A".repeat(52)
const other = "BC1"+"B".repeat(52)
const owner = "BC1"+"C".repeat(52)
const legacyKey = "BC1YLgo93UkfMCf6o5Z7H3Ckgvcg7BbSsHa6UCaTXsczqnEuGW9qWwY"
const blobs = new Map()
const hash = "b".repeat(64)
const media = "https://images.deso.org/"+hash+".jpg"
let historyRows, tx, recipient = pay.RECOVERY_RECIPIENT, poster = actor
Date.now = ()=>Date.parse("2026-12-28T15:00:00Z")
Object.assign(process.env,{
  VIA_RECOVERY_OWNER_PUBLIC_KEY:owner,VIA_RECOVERY_MEMBER_PUBLIC_KEY:other,
  VIA_RECOVERY_PAYMENT_ENABLED:"true",VIA_RECOVERY_PAYMENT_SECRET:"x".repeat(40),
  VERCEL_ENV:"preview",BLOB_STORE_ID:"test",VERCEL_OIDC_TOKEN:"test"
})
let balance=100000000000
global.fetch = async (url,options)=>{
  const u = new URL(url)
  const json = Response.json
  if (u.hostname === "vercel.com") {
    const key = u.searchParams.get("pathname")
    if (options.method === "PUT") {
      assert.equal(options.headers["x-allow-overwrite"],"0")
      if (blobs.has(key)) return new Response(null,{status:409})
      blobs.set(key,JSON.parse(options.body))
      return json({})
    }
    return json({blobs:[...blobs.keys()].filter(k=>k.startsWith(u.searchParams.get("prefix"))).map(k=>({url:"https://private.test/"+k}))})
  }
  if (u.hostname === "private.test") return json(blobs.get(u.pathname.slice(1)))
  if (url === media) return new Response(new Uint8Array([1]),{headers:{"Content-Length":"1","Content-Type":"image/jpeg"}})
  switch(u.pathname.split("/").pop()){
    case "get-users-stateless": return json({UserList:[{PublicKeyBase58Check:JSON.parse(options.body).PublicKeysBase58Check[0],BalanceNanos:JSON.parse(options.body).SkipForLeaderboard?0:balance}]})
    case "get-user-global-metadata": return json({})
    case "get-single-post": return json({PostFound:{PostHashHex:hash,PosterPublicKeyBase58Check:poster,ImageURLs:[media]}})
    case "get-single-profile": {
      const Username=JSON.parse(options.body).Username
      if (Username==="ArnoudvanderPlas") return json({Profile:{Username,PublicKeyBase58Check:legacyKey}})
      if (Username==="Creator") return json({Profile:{Username,PublicKeyBase58Check:actor}})
      return json({Profile:{Username:"Arnoud",PublicKeyBase58Check:recipient}})
    }
    case "get-exchange-rate": return json({USDCentsPerDeSoExchangeRate:32})
    case "transaction-info": return json({Transactions:historyRows ?? (tx?[JSON.parse(options.body).TransactionIDBase58Check?{...tx,BlockInfo:undefined}:tx]:[])})
    default: throw Error(url)
  }
}
function call(name,body,key=actor,entitlement="") {
  return route(name)(new Request("https://viadeso.online/api/via/recovery-"+name,{
    method:"POST",headers:{origin:"https://viadeso.online",host:"viadeso.online",authorization:"Bearer test",
      "x-via-public-key":key,"x-via-recovery-entitlement":entitlement,...body&&{"content-type":"application/json"}},
    body:JSON.stringify(body)
  }))
}
const payment = async(action="status",token,key)=>(await call("payment",{action,token},key)).json()
test("quote, concurrent reservations, cancellation, confirmation, new device and download",async()=>{
  recipient = other
  assert.equal((await payment()).ok,false)
  recipient = pay.RECOVERY_RECIPIENT
  const {quote} = await payment()
  assert.equal(quote.amountNanos,31250000000)
  assert.equal(quote.recipient,recipient)
  const races = await Promise.all([payment("reserve",quote.token),payment("reserve",quote.token)])
  assert.equal(races.filter(r=>r.reserved).length,1)
  assert.equal((await payment()).pending,true)
  assert.equal((await payment("cancel",quote.token)).cancelled,true)
  const start = Date.now()+1000
  Date.now = ()=>start
  const {token} = (await payment()).quote
  assert.equal((await payment("reserve",token)).reserved,true)
  tx = {TransactionType:"BASIC_TRANSFER",TransactionIDBase58Check:"3".repeat(55),BlockHashHex:hash,
    TransactionMetadata:{TransactorPublicKeyBase58Check:actor},ExtraData:{VIARecovery:token},
    Outputs:[{PublicKeyBase58Check:recipient,AmountNanos:quote.amountNanos}]}
  assert.equal((await payment()).pending,true)
  Date.now = ()=>start+720000
  tx.BlockInfo = {Height:123,TimestampSecs:Date.now()/1000}
  for (const bad of [{ExtraData:{}},{TransactionMetadata:{TransactorPublicKeyBase58Check:other}},
    {Outputs:[{PublicKeyBase58Check:other,AmountNanos:quote.amountNanos}]},
    {Outputs:[{PublicKeyBase58Check:recipient,AmountNanos:1}]},{BlockHashHex:"0".repeat(64)},{TransactionIDBase58Check:""}])
    assert.equal(pay.matchesCreatorPayment({...tx,...bad},actor,token),false)
  const {entitlement} = await payment()
  assert.ok(entitlement)
  tx = null
  assert.equal((await payment()).entitlement,entitlement)
  assert.equal(pay.verifyCreatorEntitlement(entitlement,other),false)
  assert.deepEqual((await (await call("access",undefined,actor,entitlement)).json()).allowedTargets,[actor])
  for (const path of ["head","media"]) {
    poster = actor
    assert.equal((await call(path,{postHash:hash,url:media},actor,entitlement)).status,200)
    poster = other
    assert.equal((await call(path,{postHash:hash,url:media},actor,entitlement)).status,403)
  }
})
test("exemptions, free mode and Amsterdam deadline", async()=>{
  for (const key of [owner,other]) assert.equal((await payment("status",undefined,key)).paymentRequired,false)
  assert.equal(access.recoveryIsFree(pay.RECOVERY_CREATOR_DEADLINE-1),false)
  assert.equal(access.recoveryIsFree(Date.parse("2027-01-12T23:00:00Z")),true)
  process.env.VIA_RECOVERY_PAYMENT_ENABLED="false"
  assert.equal(access.recoveryRole(actor),"public")
})
test("central SDK arguments, account change, insufficient funds, cancellation and uncertain response",async()=>{
  let params
  const sdk = {sendDeso:async p=>{params=p;return {submittedTransactionResponse:{TxnHashHex:hash}}}}
  require.cache[require.resolve("../app/deso-identity-modern.ts")]={exports:{viaModernIdentity:sdk}}
  const {sendRecoveryPayment,paymentFailure} = require("../app/recovery-send-deso.ts")
  const q = {actor,recipient,amountNanos:123,expiresAt:Date.now()+1000,token:"quote"}
  await assert.rejects(sendRecoveryPayment(other,q))
  assert.equal(params,undefined)
  assert.equal(await sendRecoveryPayment(actor,q),hash)
  assert.deepEqual(params,{SenderPublicKeyBase58Check:actor,RecipientPublicKeyOrUsername:recipient,AmountNanos:123,ExtraData:{VIARecovery:"quote"}})
  assert.equal(paymentFailure({type:"NO_MONEY"}),"balance")
  assert.equal(paymentFailure({type:"IDENTITY_WINDOW_CLOSED"}),"cancel")
  assert.equal(paymentFailure(Error("timeout")),"unknown")
})

test("two clicks call Identity once; denied and uncertain SDK outcomes survive reload",async()=>{
  process.env.VIA_RECOVERY_PAYMENT_ENABLED="true"
  const identity = require("../app/deso-identity-modern.ts").viaModernIdentity
  const {paymentFailure} = require("../app/recovery-send-deso.ts")
  assert.equal(paymentFailure({status:400,message:"Total input 0 is not sufficient to cover the spend amount"}),"balance")
  const source = fs.readFileSync(require.resolve("../app/nft-recovery-proef/page.tsx"),"utf8")
  const code = ts.transpileModule(source+"\nexport { CreatorPaymentNotice }",{
    compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}
  }).outputText
  const network = global.fetch
  let active=actor, sends=0, issue, consent=false
  identity.currentUser=async()=>({publicKey:active})
  identity.jwt=async()=>"test"
  identity.recoveryPermission=async()=>true
  identity.sendDeso=async()=>{sends++;throw issue}
  async function render(pending=false){
    let i=0, effect
    const values=[]
    const hooks={
      useState(v){const n=i++;if(!(n in values))values[n]=v;return [values[n],next=>values[n]=typeof next==="function"?next(values[n]):next]},
      useRef:v=>({current:v}),useEffect:f=>effect=f
    }
    const exports={}
    const load=name=>name==="react"?hooks:name==="react/jsx-runtime"?require(name):
      name==="../deso-identity-modern"?{viaModernIdentity:identity}:
      name==="../recovery-send-deso"?require("../app/recovery-send-deso.ts"):{}
    const fetch=(url,options)=>{
      if (!pending) return call("payment",JSON.parse(options.body),options.headers["x-via-public-key"])
      assert.equal(JSON.parse(options.body).action,"status")
      return Response.json({pending:true,trial:true,pendingNanos:31250000,permissionUntil:Date.now()+60000})
    }
    new Function("exports","require","fetch","setTimeout","clearTimeout","window",code)(exports,load,fetch,()=>0,()=>{},{
      confirm(message){assert.match(message,/31,25 DESO.*@Arnoud/);return consent}
    })
    const run=()=>{i=0;return exports.CreatorPaymentNotice({actor,dutch:true})}
    run()
    effect()
    await new Promise(resolve=>setImmediate(resolve))
    const node=run()
    return node.props.children.at(-1)?.props.children[1].props.onClick ??
      node.props.children.at(-2)?.props?.children[1].props.onClick
  }
  blobs.clear()
  const permissions=[]
  identity.recoveryPermission=async(key,nanos,request)=>{permissions.push(request);return request}
  const authorize=await render()
  assert.deepEqual(permissions,[false])
  await authorize()
  assert.deepEqual(permissions,[false,true])
  assert.equal(sends,0)
  assert.equal(blobs.size,0)
  permissions.length=0
  const pendingAuthorize=await render(true)
  await pendingAuthorize()
  assert.deepEqual(permissions,[false,true])
  assert.equal(sends,0)
  assert.equal(blobs.size,0)
  identity.recoveryPermission=async()=>true
  assert.equal(await render(true),undefined)
  for(const failure of [{type:"IDENTITY_WINDOW_CLOSED"},{status:400,message:"not sufficient to cover the spend amount"},Error("timeout")]){
    blobs.clear()
    sends=0
    issue=failure
    const click=await render()
    assert.equal(typeof click,"function")
    consent=false
    await click()
    assert.equal(sends,0)
    assert.equal(blobs.size,0)
    consent=true
    active=other
    await click()
    assert.equal(sends,0)
    active=actor
    await Promise.all([click(),click()])
    assert.equal(sends,1)
    assert.equal(typeof await render(),failure instanceof Error?"undefined":"function")
  }
  assert.equal(global.fetch,network)
})

test("owner rate and username lookup are read-only and never return credentials",async()=>{
  blobs.clear()
  process.env.VIA_RECOVERY_PAYMENT_ENABLED="true"
  const lookup = {action:"admin-lookup",username:"Creator"}
  const inspect = async()=> (await call("payment",lookup,owner)).json()
  for (const body of [lookup,{action:"admin-rate"}]) {
    for (const key of [actor,other]) assert.equal((await call("payment",body,key)).status,403)
  }
  assert.equal((await call("payment",{...lookup,username:"../x"},owner)).status,400)
  const rate = await payment("admin-rate",undefined,owner)
  assert.equal(rate.amountNanos,31250000000)
  assert.equal(rate.token,undefined)
  assert.equal((await inspect()).status,"missing")
  assert.equal(blobs.size,0)
  const {token} = (await payment()).quote
  await payment("reserve",token)
  assert.equal((await inspect()).status,"pending")
  tx = {TransactionType:"BASIC_TRANSFER",TransactionIDBase58Check:"3".repeat(55),BlockHashHex:hash,
    TransactionMetadata:{TransactorPublicKeyBase58Check:actor},ExtraData:{VIARecovery:token},
    Outputs:[{PublicKeyBase58Check:recipient,AmountNanos:rate.amountNanos}],BlockInfo:{Height:123,TimestampSecs:Date.now()/1000}}
  assert.deepEqual(await inspect(),{ok:true,username:"Creator",key:actor,version:0,status:"paid"})
  assert.equal(blobs.size,1)
  await payment()
  tx=null
  assert.deepEqual(await inspect(),{ok:true,username:"Creator",key:actor,version:0,status:"paid"})
  assert.equal((await (await call("payment",{...lookup,username:"Arnoud"},owner)).json()).status,"exempt")
})

test("owner can switch all three previews with no active payment control",()=>{
  const source = fs.readFileSync(require.resolve("../app/recovery-payment-admin.tsx"),"utf8")
  const code = ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText
  let mode=0,index
  const hooks={useEffect(){},useState(initial){
    if(index++===0) return [mode,value=>mode=value]
    if(index===2) return [{cents:32,amountNanos:31250000000,recipient,checkedAt:Date.now()}]
    return [initial]
  }}
  const exports={}
  new Function("exports","require",code)(exports,name=>name==="react"?hooks:name==="react/jsx-runtime"?require(name):{})
  function render(){
    index=0
    return exports.default({actor:owner,dutch:true})
  }
  function buttons(node){
    if(Array.isArray(node)) return node.flatMap(buttons)
    if(!node?.props) return []
    return node.type==="button"?[node]:buttons(node.props.children)
  }
  for(const label of ["Onbetaald","Betaald","Vrijgesteld"]){
    buttons(render()).find(b=>b.props.children===label).props.onClick()
    const view=render()
    assert.ok(buttons(view).find(b=>b.props.children===label).props["aria-pressed"])
    const controls=buttons(view.props.children[4])
    assert.equal(controls.length,label==="Onbetaald"?1:3)
    assert.ok(controls.every(b=>b.props.disabled && !b.props.onClick))
  }
})

test("both Arnoud accounts are exempt at login, in payment requests and in owner lookup",async()=>{
  blobs.clear()
  process.env.VIA_RECOVERY_PAYMENT_ENABLED="true"
  process.env.VIA_RECOVERY_MEMBER_PUBLIC_KEY=pay.RECOVERY_RECIPIENT
  for(const [username,key] of [["Arnoud",pay.RECOVERY_RECIPIENT],["ArnoudvanderPlas",legacyKey]]){
    const lookup={action:"admin-lookup",username}
    assert.deepEqual(await (await call("payment",lookup,owner)).json(),{ok:true,username,key,status:"exempt"})
    assert.equal((await call("payment",lookup,key)).status,403)
    for(const action of ["status","reserve"]) assert.deepEqual(await payment(action,undefined,key),{ok:true,paymentRequired:false})
    assert.deepEqual(await (await call("access",undefined,key)).json(),{ok:true,role:"member",allowedTargets:[key]})
  }
  assert.equal(blobs.size,0)
  assert.equal(access.recoveryRole(actor),null)
  process.env.VERCEL_ENV="production"
  process.env.VIA_RECOVERY_MEMBER_LEGACY_PUBLIC_KEY=legacyKey
  assert.deepEqual(access.recoveryTargets(legacyKey),[legacyKey])
  assert.deepEqual(access.recoveryTargets(pay.RECOVERY_RECIPIENT),[pay.RECOVERY_RECIPIENT,legacyKey])
})

test("owner grants and revokes an account-only exemption without recording a payment",async()=>{
  blobs.clear()
  process.env.VERCEL_ENV="preview"
  const lookup={action:"admin-lookup",username:"Creator"}
  const grant={...lookup,action:"admin-exemption",key:actor,version:0,active:true}
  const inspect=async()=> (await call("payment",lookup,owner)).json()
  assert.equal((await inspect()).status,"missing")
  assert.equal((await call("payment",grant,actor)).status,403)
  assert.equal((await call("payment",{...grant,key:other},owner)).status,400)
  assert.equal(blobs.size,0)
  assert.equal((await call("payment",grant,owner)).status,200)
  assert.equal((await call("payment",grant,owner)).status,409)
  assert.equal((await inspect()).status,"waived")
  assert.equal((await payment("reserve","invalid")).paymentRequired,false)
  assert.deepEqual(await (await call("access")).json(),{ok:true,role:"creator",allowedTargets:[actor]})
  poster=actor
  assert.equal((await call("media",{url:media,postHash:hash})).status,200)
  poster=other
  assert.equal((await call("media",{url:media,postHash:hash})).status,403)
  assert.equal((await call("payment",{...grant,version:1,active:false},owner)).status,200)
  assert.equal((await inspect()).status,"missing")
  assert.equal((await call("access")).status,403)
  assert.ok([...blobs.keys()].every(k=>k.startsWith("via-recovery/exemptions/preview/")))
})

test("insufficient funds stop quotes and reservations without releasing earlier attempts",async()=>{
  blobs.clear()
  tx=null
  const {quote}=await payment()
  balance=1
  assert.deepEqual(await payment(),{ok:true,insufficient:true})
  assert.deepEqual(await payment("reserve",quote.token),{ok:true,insufficient:true})
  assert.equal(blobs.size,0)
  balance=100000000000
  assert.equal((await payment("reserve",quote.token)).reserved,true)
  balance=0
  assert.deepEqual(await payment(),{ok:true,pending:true,insufficient:true})
  balance=100000000000
  assert.equal((await payment()).pending,true)
  assert.equal(blobs.size,1)
})

test("owner can waive pending creator access without clearing or duplicating the reservation",async()=>{
  blobs.clear()
  tx=null
  balance=100000000000
  const {quote}=await payment()
  assert.equal((await payment("reserve",quote.token)).reserved,true)
  const [path,record]=[...blobs.entries()][0]
  const lookup={action:"admin-lookup",username:"Creator"}
  const inspect=async()=> (await call("payment",lookup,owner)).json()
  const pending=await inspect()
  assert.equal(pending.status,"pending")
  const source=fs.readFileSync(require.resolve("../app/recovery-payment-admin.tsx"),"utf8")
  const code=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText
  const exports={}
  let index=0, question="", writes=0
  const values={6:{name:"Creator"},7:pending}
  const hooks={useEffect(){},useState(initial){
    const i=index++
    if (!(i in values)) values[i]=initial
    return [values[i],value=>values[i]=value]
  }}
  const mockFetch=async(url,options)=>{
    writes++
    return call("payment",JSON.parse(options.body),owner)
  }
  const sdk={viaModernIdentity:{jwt:async()=>"test",currentUser:async()=>({publicKey:owner})}}
  new Function("exports","require","window","fetch",code)(exports,name=>name==="react"?hooks:name==="react/jsx-runtime"?require(name):sdk,
    {confirm(text){question=text;return true}},mockFetch)
  const control=()=>{
    index=0
    return exports.default({actor:owner,dutch:true}).props.children.at(-1)
  }
  await control().props.onClick()
  assert.match(question,/annuleert geen transactie/)
  assert.equal((await inspect()).status,"waived")
  assert.equal((await call("access")).status,200)
  assert.equal((await payment("reserve",quote.token)).paymentRequired,false)
  question=""
  await control().props.onClick()
  assert.equal(control().props.role,"group")
  control().props.children.at(-1).props.children[0].props.onClick()
  assert.equal(writes,1)
  assert.equal(control().type,"button")
  await control().props.onClick()
  await control().props.children.at(-1).props.children[1].props.onClick()
  assert.equal(question,"")
  assert.equal(writes,2)
  assert.equal(values[7].status,"removed")
  assert.equal((await call("access")).status,403)
  assert.equal((await inspect()).status,"pending")
  assert.equal((await payment("reserve",quote.token)).pending,true)
  assert.deepEqual(blobs.get(path),record)
})

test("DECUS cent trial isolates reservations and receipts on the preview branch",async()=>{
  blobs.clear()
  tx=null
  balance=100000000000
  const key="BC1YLi3YU1jPgk4k6R5xvCKASZ1Ez27bej5VSDJUaTt1TLxBwTMiUL7"
  process.env.VERCEL_GIT_COMMIT_REF="other"
  const old=(await payment("status",undefined,key)).quote
  assert.equal(old.amountNanos,31250000000)
  assert.ok((await payment("reserve",old.token,key)).reserved)
  process.env.VERCEL_GIT_COMMIT_REF="recovery-payment-preparation"
  assert.equal((await payment()).quote.amountNanos,31250000000)
  const status=()=>payment("status",undefined,key)
  assert.ok((await status()).pending)
  const start=Date.now()
  Date.now=()=>start+700000
  balance=215074763
  const {quote}=await status()
  assert.equal(quote.amountNanos,31250000)
  assert.equal(quote.trial,true)
  const token=quote.token
  assert.ok((await payment("reserve",token,key)).reserved)
  assert.equal((await status()).pendingNanos,31250000)
  tx={TransactionType:"BASIC_TRANSFER",TransactionIDBase58Check:"3".repeat(55),BlockHashHex:hash,
    TransactionMetadata:{TransactorPublicKeyBase58Check:key},ExtraData:{VIARecovery:token},
    Outputs:[{PublicKeyBase58Check:recipient,AmountNanos:quote.amountNanos}],
    BlockInfo:{Height:123,TimestampSecs:Date.now()/1000}}
  const {entitlement}=await status()
  assert.ok(pay.verifyCreatorEntitlement(entitlement,key))
  process.env.VERCEL_ENV="production"
  assert.equal(pay.verifyCreatorQuote(token,key),null)
  assert.equal(pay.verifyCreatorEntitlement(entitlement,key),false)
  assert.ok((await pay.paymentState(key,"status")).pending)
})

test("only expired DECUS stall gets a guarded retry with complete history",async()=>{
  blobs.clear()
  tx=null
  process.env.VERCEL_ENV="preview"
  const key="BC1YLi3YU1jPgk4k6R5xvCKASZ1Ez27bej5VSDJUaTt1TLxBwTMiUL7"
  const start=Date.parse("2026-12-28T10:42:15Z")
  Date.now=()=>start
  const status=()=>payment("status",undefined,key)
  const reserve=q=>payment("reserve",q.token,key)
  const first=(await status()).quote
  assert.ok((await reserve(first)).reserved)
  Date.now=()=>start+900000
  assert.ok((await status()).pending)
  historyRows=[{TransactionType:"AUTHORIZE_DERIVED_KEY",BlockInfo:{Height:43095723,TimestampSecs:1798455268}},
    {TransactionType:"AUTHORIZE_DERIVED_KEY",BlockInfo:{Height:43095530,TimestampSecs:1798454519}}]
  const retry=(await status()).quote
  historyRows.unshift({TransactionType:"BASIC_TRANSFER",ExtraData:{VIARecovery:first.token}})
  assert.ok((await reserve(retry)).pending)
  historyRows.shift()
  assert.ok((await reserve(retry)).reserved)
  assert.ok((await status()).pending)
  assert.equal(blobs.size,2)
  historyRows=undefined
})
