"use client"

import { identity, sendDeso, type AccessGroupEntryResponse, type NewMessageEntryResponse } from "deso-protocol"
import { SDK_ACTIVE_PUBLIC_KEY, SDK_IDENTITY_USERS, VIA_IDENTITY_EVENT } from "./deso-identity-session"


/**
 * Central modern DeSo Identity boundary for VIA.
 *
 * All VIA pages can use this adapter instead of opening their own Identity
 * iframe/popup. Transaction permissions remain controlled by DeSo.
 */
export type ViaModernIdentityUser = {
  publicKey: string
}

export type ViaModernIdentityAdapter = {
  currentUser(): Promise<ViaModernIdentityUser | null>
  login(): Promise<ViaModernIdentityUser>
  logout(): Promise<void>
  alternateUsers(): Promise<ViaModernIdentityUser[]>
  subscribe(listener: (user: ViaModernIdentityUser | null) => void): () => void
  setActiveUser(publicKey: string): Promise<void>

  encryptMessage(recipientPublicKey: string, message: string): Promise<string>
  decryptMessage(message: NewMessageEntryResponse, groups?: AccessGroupEntryResponse[]): Promise<string>
  sendDeso(params: Parameters<typeof sendDeso>[0]): ReturnType<typeof sendDeso>
  recoveryPermission(actor:string, nanos:number, request:boolean): Promise<boolean>
  jwt(): Promise<string>
}

let configured = false
let subscribed = false
let loginPending = false
let sessionRevision = 0
const identityListeners = new Set<(user: ViaModernIdentityUser | null) => void>()

function configure(redirectLogin = false) {
  if (typeof window === "undefined") return
  identity.configure({
    appName: "VIA", network: "mainnet", nodeURI: "https://node.deso.org",
    identityURI: "https://identity.deso.org",
    // Official DeSo cumulative spending grant, approved by the user.
    spendingLimitOptions: {
      GlobalDESOLimit: 1_000_000_000,
      TransactionCountLimitMap: {
        AUTHORIZE_DERIVED_KEY: 1,
        BASIC_TRANSFER: "UNLIMITED",
        SUBMIT_POST: "UNLIMITED",
        LIKE: "UNLIMITED",
        FOLLOW: "UNLIMITED",
        NEW_MESSAGE: "UNLIMITED",
        UPDATE_PROFILE: "UNLIMITED",
        CREATE_NFT: "UNLIMITED",
        UPDATE_NFT: "UNLIMITED",
      },
      CreatorCoinOperationLimitMap: {
        "": { buy: "UNLIMITED", sell: "UNLIMITED", transfer: "UNLIMITED" },
      },
      AccessGroupLimitMap: [{ AccessGroupOwnerPublicKeyBase58Check: "", ScopeType: "Any", AccessGroupKeyName: "", OperationType: "Any", OpCount: "UNLIMITED" }],
      AccessGroupMemberLimitMap: [{ AccessGroupOwnerPublicKeyBase58Check: "", ScopeType: "Any", AccessGroupKeyName: "", OperationType: "Any", OpCount: "UNLIMITED" }],
      NFTOperationLimitMap: {
        "": { 0: { nft_bid: "UNLIMITED", accept_nft_bid: "UNLIMITED", transfer: "UNLIMITED", accept_nft_transfer: "UNLIMITED" } },
      },
    },
    // Official SDK redirect: no Safari popup/opener dependency. Only login redirects.
    redirectURI: redirectLogin ? `${window.location.origin}/` : undefined,

  })
  configured = true
}
function ensureConfigured() { if (!configured) configure() }
function publish(user: ViaModernIdentityUser | null) {
  sessionRevision++
  identityListeners.forEach(listener => listener(user))
}
function notify() {
  const revision = ++sessionRevision
  void viaModernIdentity.currentUser().then(user => {
    if (revision === sessionRevision) publish(user)
  }).catch(() => {})
}
export const viaModernIdentity: ViaModernIdentityAdapter = {
  async currentUser() { ensureConfigured(); const { currentUser } = await identity.snapshot(); return currentUser ? { publicKey: currentUser.publicKey } : null },
  async login() {
    // 3.4.1: the homepage is the sole entry for a new DeSo login.
    if (window.location.pathname !== "/") { window.location.assign("/"); throw new Error("Continue on the VIA homepage.") }
    if (loginPending) throw new Error("DeSo Identity login is already opening.")
    loginPending = true
    try {
      configure(true)
      const payload = await identity.login()
      return { publicKey: payload.publicKeyBase58Check }
    } finally { loginPending = false; configure() }
  },
  async logout() { ensureConfigured(); await identity.logout() },
  async alternateUsers() {
    ensureConfigured()
    const { currentUser, alternateUsers } = await identity.snapshot(); return [...(currentUser ? [currentUser] : []), ...Object.values(alternateUsers ?? {})].map(({ publicKey }) => ({ publicKey }))
  },
  subscribe(listener) {
    ensureConfigured()
    identityListeners.add(listener)
    if (!subscribed) {
      subscribed = true
      void identity.subscribe(({ currentUser }) => {
        publish(currentUser ? { publicKey: currentUser.publicKey } : null)

        window.dispatchEvent(new CustomEvent(VIA_IDENTITY_EVENT, { detail: currentUser ? { publicKey: currentUser.publicKey } : null }))
      }).catch(() => notify())

      window.addEventListener("storage", (event) => {
        if (event.key === null || event.key === SDK_ACTIVE_PUBLIC_KEY || event.key === SDK_IDENTITY_USERS) notify()
      })
      window.addEventListener("pageshow", notify)
      window.addEventListener("focus", notify)
    }
    const revision = sessionRevision
    void viaModernIdentity.currentUser().then(user => {
      if (revision === sessionRevision && identityListeners.has(listener)) listener(user)
    }).catch(() => {})

    return () => { identityListeners.delete(listener) }
  },
  async setActiveUser(publicKey) {
    ensureConfigured()
    await identity.setActiveUser(publicKey)
  },
  encryptMessage(recipientPublicKey, message) { ensureConfigured(); return identity.encryptMessage(recipientPublicKey, message) },
  async decryptMessage(message, groups = []) {
    ensureConfigured(); return (await identity.decryptMessage(message, groups)).DecryptedMessage
  },
  async recoveryPermission(actor,nanos,request) {
    ensureConfigured()
    if (!Number.isSafeInteger(nanos) || nanos <= 0 ||
        (await identity.snapshot()).currentUser?.publicKey !== actor) throw new Error("Invalid payment session")
    // Allow one transfer with a small fee margin. The SDK still checks the exact transaction.
    const limits = {GlobalDESOLimit:nanos+5000, TransactionCountLimitMap:{BASIC_TRANSFER:1}}
    if (await identity.hasPermissions(limits)) return true
    if (!request) return false
    await identity.requestPermissions({GlobalDESOLimit:nanos+10000,TransactionCountLimitMap:{BASIC_TRANSFER:1,AUTHORIZE_DERIVED_KEY:1}})
    return (await identity.snapshot()).currentUser?.publicKey === actor && !!(await identity.hasPermissions(limits))
  },
  async sendDeso(params) {
    ensureConfigured()
    const { currentUser } = await identity.snapshot()
    if (!currentUser || currentUser.publicKey !== params.SenderPublicKeyBase58Check) throw new Error("Active DeSo account changed")
    return sendDeso(params)
  },
  jwt() { ensureConfigured(); return identity.jwt() },
}

// SDK 3.4.1 starts redirect handling in its constructor. Configure synchronously
// in this module, before that async callback resumes, rather than waiting for a
// React effect: otherwise key registration uses the SDK's default blockproducer
// endpoint and empty app name instead of VIA's configured node and app name.
if (typeof window !== "undefined") configure()
