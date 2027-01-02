"use client"
import { waitForTransactionFound, createNFTBid, identity } from "deso-protocol"


// DeSo SDK 3.4.1: no VIA transaction endpoint.
export async function submitNativeNFTBid(key:string, postHash:string, serial:number, amount:number, onFee:(fee:number)=>void, onSubmit:()=>void){
 const assertAccount=async()=>{if((await identity.snapshot()).currentUser?.publicKey!==key)throw new Error("Account changed")}
 await assertAccount()
 onSubmit()
 const result=await createNFTBid({UpdaterPublicKeyBase58Check:key,NFTPostHashHex:postHash,SerialNumber:serial,BidAmountNanos:amount,TransactionFees:[]},{})
 const txnHash = result.submittedTransactionResponse?.TxnHashHex
 if (!txnHash) throw new Error("Missing DeSo transaction hash")
 await waitForTransactionFound(txnHash)
 onFee(result.constructedTransactionResponse.FeeNanos)
}
