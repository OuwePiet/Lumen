"use client"
import { useViaIdentitySession } from "./use-via-identity-session"
import { resolveRecoveryAccount, readRecoveryOwned, readRecoveryCreated } from "./nft-recovery-read"
import { useCallback } from "react"

export function useNftRecoveryAccount() {
  const session = useViaIdentitySession()
  const activePublicKey = session?.publicKey ?? null
  const read = useCallback(async (mode: "owned" | "created", target?: string, signal?: AbortSignal) => {
    const input = target?.trim()
    const key = input
      ? (/^BC1[1-9A-HJ-NP-Za-km-z]{40,60}$/.test(input) ? input : await resolveRecoveryAccount(input))
      : activePublicKey
    if (!key) throw new Error("Enter a username or public key, or sign in on the VIA homepage.")
    signal?.throwIfAborted()
    return mode === "owned"
      ? { publicKey: key, mode, data: await readRecoveryOwned(key, signal) }
      : { publicKey: key, mode, data: await readRecoveryCreated(key, signal) }
  }, [activePublicKey])
  return { activePublicKey, read }
}
