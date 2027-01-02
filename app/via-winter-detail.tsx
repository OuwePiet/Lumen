"use client"
import {useUI} from "./via-ui"
import { useEffect, useState } from "react"

function useLocalDate() {
  const [date, setDate] = useState<Date | null>(null)
  useEffect(() => {
    const update = () => setDate(new Date())
    update()
    const timer = window.setInterval(update, 60000)
    return () => window.clearInterval(timer)
  }, [])
  return date
}
export function ViaNewYearGreeting() {
  const {ui}=useUI()
  const date = useLocalDate()
  if (!date || date.getMonth() !== 0) return null
  return <aside className="via-hero-greeting">{ui("year").replace("#",String(date.getFullYear()))}</aside>
}
export function ViaSnowbank() {
  const date = useLocalDate()
  if (!date) return null
  const m = date.getMonth()
  if (!(m === 11 || m === 0 || m === 1 || (m === 2 && date.getDate() <= 20))) return null
  return <div className="via-home-snowbank" aria-hidden="true">
    <svg viewBox="0 0 1440 40" preserveAspectRatio="none" width="100%" height="100%">
      <path fill="rgba(241,248,255,.85)" d="M0,28 C120,16 210,34 340,22 C470,10 590,32 730,20 C870,8 1010,33 1160,19 C1290,9 1380,26 1440,22 L1440,40 L0,40 Z"/>
      <path fill="rgba(255,255,255,.95)" d="M0,33 C160,24 290,38 450,28 C610,18 760,36 930,27 C1100,18 1280,35 1440,29 L1440,40 L0,40 Z"/>
    </svg>
  </div>
}
