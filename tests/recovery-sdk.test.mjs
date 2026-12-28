import test from "node:test"
import assert from "node:assert/strict"
import {sendDeso} from "deso-protocol"

test("official sendDeso constructs the Recovery transfer offline without signing or broadcasting",async()=>{
  const marker = "test-quote"
  const {submittedTransactionResponse,constructedTransactionResponse:tx} = await sendDeso({
    SenderPublicKeyBase58Check:"BC1YLgwr1LxiTwrhxUMnY4uiZ2qCcfZsXGjkb4jd1istF9PdN1tiTe4",
    RecipientPublicKeyOrUsername:"BC1YLgBND6GqfWYb8HyY3hAm2UpT8aeFv2fX41sMPAu7uuVjuSQtDju",
    AmountNanos:31250000000, ExtraData:{VIARecovery:marker},
    Nonce:{ExpirationBlockHeight:1,PartialID:1}
  },{broadcast:false,localConstruction:true,checkPermissions:false})
  assert.equal(submittedTransactionResponse,null)
  assert.ok(tx.FeeNanos>0)
  assert.equal(tx.Transaction.TxOutputs[0].AmountNanos,31250000000)
  assert.ok(Buffer.from(tx.TransactionHex,"hex").includes(marker))
})

import {identity} from "deso-protocol"
import ts from "typescript"
import fs from "node:fs"

test("VIA consent covers the SDK transfer check exactly once, including fees",async t=>{
  const actor="BC1YLgwr1LxiTwrhxUMnY4uiZ2qCcfZsXGjkb4jd1istF9PdN1tiTe4"
  const src=fs.readFileSync(new URL("../app/deso-identity-modern.ts",import.meta.url),"utf8")
  const exports={}
  const code=ts.transpileModule(src,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText
  let limit=0, prompts=0, checks=0
  t.mock.method(identity,"snapshot",()=>({currentUser:{publicKey:actor}}))
  t.mock.method(identity,"hasPermissions",opts=>{
    checks++
    return opts.TransactionCountLimitMap.BASIC_TRANSFER===1 && limit>=opts.GlobalDESOLimit
  })
  t.mock.method(identity,"requestPermissions",async opts=>{
    prompts++
    limit=opts.GlobalDESOLimit
  })
  const offline=params=>sendDeso({...params,Nonce:{ExpirationBlockHeight:1,PartialID:1}},
    {broadcast:false,localConstruction:true})
  new Function("exports","require",code)(exports,name=>name==="deso-protocol"?{identity,sendDeso:offline}:{})
  const via=exports.viaModernIdentity
  const amount=31250000000
  assert.equal(await via.recoveryPermission(actor,amount,false),false)
  assert.equal(await via.recoveryPermission(actor,amount,true),true)
  assert.equal(await via.recoveryPermission(actor,amount,false),true)
  const before=checks
  const result=await via.sendDeso({SenderPublicKeyBase58Check:actor,
    RecipientPublicKeyOrUsername:"BC1YLgBND6GqfWYb8HyY3hAm2UpT8aeFv2fX41sMPAu7uuVjuSQtDju",
    AmountNanos:amount,ExtraData:{VIARecovery:"a".repeat(320)}})
  assert.ok(checks>before)
  assert.equal(result.submittedTransactionResponse,null)
  assert.equal(prompts,1)
})
