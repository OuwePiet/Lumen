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
