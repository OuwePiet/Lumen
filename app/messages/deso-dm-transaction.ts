import {sendDMMessage,identity,checkPartyAccessGroups} from "deso-protocol"
import {replyExtraData} from "./via-rich-metadata"
import {viaModernIdentity} from "../deso-identity-modern"

type AccessGroup = {
  OwnerPublicKeyBase58Check?: string
  AccessGroupPublicKeyBase58Check?: string
  AccessGroupKeyName?: string
}

function complete(group: AccessGroup): group is Required<AccessGroup> {
  return Boolean(group.OwnerPublicKeyBase58Check && group.AccessGroupPublicKeyBase58Check && group.AccessGroupKeyName)
}

type PartyAccessGroupsResponse = {
  SenderAccessGroupPublicKeyBase58Check?: string
  SenderAccessGroupKeyName?: string
  RecipientAccessGroupPublicKeyBase58Check?: string
  RecipientAccessGroupKeyName?: string
}

export async function getViaDefaultDMGroups(senderPublicKey: string, recipientPublicKey: string) {
  if (!senderPublicKey || !recipientPublicKey) throw new Error("Incomplete DeSo DM parties.")
  const data = await checkPartyAccessGroups({ SenderPublicKeyBase58Check: senderPublicKey, SenderAccessGroupKeyName: "default-key", RecipientPublicKeyBase58Check: recipientPublicKey, RecipientAccessGroupKeyName: "default-key" })
  if (!data.SenderAccessGroupPublicKeyBase58Check || !data.SenderAccessGroupKeyName || !data.RecipientAccessGroupPublicKeyBase58Check || !data.RecipientAccessGroupKeyName) {
    throw new Error("DeSo did not return complete DM access groups.")
  }
  return {
    sender: {
      OwnerPublicKeyBase58Check: senderPublicKey,
      AccessGroupPublicKeyBase58Check: data.SenderAccessGroupPublicKeyBase58Check,
      AccessGroupKeyName: data.SenderAccessGroupKeyName,
    },
    recipient: {
      OwnerPublicKeyBase58Check: recipientPublicKey,
      AccessGroupPublicKeyBase58Check: data.RecipientAccessGroupPublicKeyBase58Check,
      AccessGroupKeyName: data.RecipientAccessGroupKeyName,
    },
  }
}

export async function sendViaDMTransaction(sender: AccessGroup, recipient: AccessGroup, encryptedMessage: string, replyTimestamp?: string) {
  if (!complete(sender) || !complete(recipient) || !encryptedMessage) throw new Error("Incomplete DeSo DM transaction data.")

  const key=sender.OwnerPublicKeyBase58Check
  const assertAccount=async()=>{if((await viaModernIdentity.currentUser())?.publicKey!==key||(await identity.snapshot()).currentUser?.publicKey!==key)throw new Error("ACCOUNT_CHANGED")}
  await assertAccount()
  return await sendDMMessage({
    SenderAccessGroupOwnerPublicKeyBase58Check:key,
    SenderAccessGroupPublicKeyBase58Check:sender.AccessGroupPublicKeyBase58Check,
    SenderAccessGroupKeyName:sender.AccessGroupKeyName,
    RecipientAccessGroupOwnerPublicKeyBase58Check:recipient.OwnerPublicKeyBase58Check,
    RecipientAccessGroupPublicKeyBase58Check:recipient.AccessGroupPublicKeyBase58Check,
    RecipientAccessGroupKeyName:recipient.AccessGroupKeyName,
    EncryptedMessageText:encryptedMessage,TransactionFees:[],ExtraData:replyExtraData(replyTimestamp)
  },{localConstruction:false})
}
