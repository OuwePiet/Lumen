"use client"

import { useEffect, useState } from "react"

function easterSunday(year: number) {
  const a = year % 19
  const b = Math.floor(year / 100)
  const c = year % 100
  const d = Math.floor(b / 4)
  const e = b % 4
  const f = Math.floor((b + 8) / 25)
  const g = Math.floor((b - f + 1) / 3)
  const h = (19 * a + b - d - g + 15) % 30
  const i = Math.floor(c / 4)
  const k = c % 4
  const l = (32 + 2 * e + 2 * i - h - k) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451)
  const month = Math.floor((h + l - 7 * m + 114) / 31)
  const day = ((h + l - 7 * m + 114) % 31) + 1
  return new Date(year, month - 1, day)
}

function withinEasterWindow(now: Date) {
  const easter = easterSunday(now.getFullYear())
  const start = new Date(easter)
  start.setDate(easter.getDate() - 2)
  const end = new Date(easter)
  end.setDate(easter.getDate() + 1)
  now = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  return now >= start && now <= end
}

function southernSeason(locale: string, zone: string) {
  const region = new Intl.Locale(locale).region || ""
  return /^(Australia\/|Pacific\/(Auckland|Chatham|Fiji|Tongatapu|Noumea|Apia|Tahiti)|America\/(Argentina\/|Santiago|Montevideo|Asuncion|Sao_Paulo|Lima|La_Paz)|Africa\/(Johannesburg|Harare|Maputo|Windhoek|Lusaka|Gaborone))/.test(zone) || /^(AU|NZ|AR|CL|UY|PY|ZA|BW|NA|ZW|ZM|MZ|LS|SZ|FJ|TO|WS)$/.test(region)
}
export default function ViaSeasonal() {
  const [mode, setMode] = useState<"easter" | "snow" | "spring" | "summer" | "autumn" | "christmas" | "none">("none")
  useEffect(() => {
    const update = () => {
    const now = new Date()
    if (withinEasterWindow(now)) return setMode("easter")
    const calendarMonth = now.getMonth()
    const month = (calendarMonth + (southernSeason(navigator.language, Intl.DateTimeFormat().resolvedOptions().timeZone) ? 6 : 0)) % 12
    if (calendarMonth === 11 && now.getDate() >= 24 && now.getDate() <= 26) return setMode("christmas")
    if ([11, 0, 1].includes(month)) return setMode("snow")
    if (month < 5) return setMode("spring")
    if (month < 8) return setMode("summer")
    setMode("autumn")
    }
    update()
    const timer = window.setInterval(update, 60000)
    return () => window.clearInterval(timer)
  }, [])

  if (mode === "none") return null

  if (mode === "easter") {
    return (
      <div aria-hidden="true" className="via-easter-layer">
        <span className="via-easter-bunny via-easter-bunny-a">🐇</span>
        <span className="via-easter-bunny via-easter-bunny-b">🐇</span>
        <span className="via-easter-egg via-easter-egg-a">🥚</span>
        <span className="via-easter-egg via-easter-egg-b">🥚</span>
        <span className="via-easter-egg via-easter-egg-c">🥚</span>
        <style jsx>{`
          .via-easter-layer { position: fixed; inset: 0; z-index: 70; pointer-events: none; overflow: hidden; }
          .via-easter-bunny, .via-easter-egg { position: absolute; filter: saturate(.72); opacity: .34; user-select: none; }
          .via-easter-bunny { font-size: 24px; bottom: 18px; }
          .via-easter-bunny-a { left: 4vw; transform: scaleX(-1); }
          .via-easter-bunny-b { right: 4vw; }
          .via-easter-egg { font-size: 16px; bottom: 24px; opacity: .28; }
          .via-easter-egg-a { left: 13vw; transform: rotate(-14deg); }
          .via-easter-egg-b { left: 50%; transform: translateX(-50%) rotate(8deg); }
          .via-easter-egg-c { right: 13vw; transform: rotate(12deg); }
        `}</style>
      </div>
    )
  }

  if (mode === "spring" || mode === "summer" || mode === "autumn" || mode === "christmas") {
    return <div aria-hidden="true" className={`via-season-decoration via-season-${mode}`}>
      {Array.from({length: mode === "christmas" ? 6 : 3}, (_, i) =>
        <i key={i} style={{left: `${12 + i * 15}%`, animationDelay: `${i * 13}s`}} />
      )}
      <style jsx>{`
        .via-season-decoration {position:fixed;inset:0;pointer-events:none;overflow:hidden;z-index:60;}
        .via-season-decoration i {position:absolute;top:-20px;width:13px;height:9px;opacity:0;background:#eab4ce;border-radius:70% 20% 70% 20%;animation:viaSeasonFall 55s linear infinite;}
        .via-season-autumn i {background:#bc873f;border-radius:0 75% 0 75%;width:17px;height:11px;}
        .via-season-autumn i:nth-child(2) {background:#789b55;}
        .via-season-autumn i:nth-child(3) {background:#a65d36;}
        .via-season-summer i,.via-season-christmas i {top:18%;width:7px;height:7px;border-radius:50%;background:#f5dc95;box-shadow:0 0 16px #f5dc95;animation:viaSeasonGlow 32s ease-in-out infinite;}
        .via-season-christmas i:nth-child(even) {background:#34d399;box-shadow:0 0 14px #34d399;}
        @keyframes viaSeasonFall {0%{opacity:0;transform:translateY(0) rotate(0)} 2%{opacity:.55} 22%{opacity:.55} 25%,100%{opacity:0;transform:translate(35px,105vh) rotate(220deg)}}
        @keyframes viaSeasonGlow {0%,15%,100%{opacity:0} 7%{opacity:.4}}
        @media(prefers-reduced-motion:reduce){.via-season-decoration{display:none}}
      `}</style>
    </div>
  }

  return (
    <div aria-hidden="true" className="via-snow-layer">
      {Array.from({ length: 28 }, (_, index) => (
        <i key={index} style={{ "--i": index, "--x": `${index * 37 % 100}%`, "--duration": `${16 + index % 7 * 2}s`, "--drift": `${(index % 5 - 2) * 18}px` } as React.CSSProperties} />
      ))}
      <style jsx>{`
        .via-snow-layer { position: fixed; inset: 0; z-index: 70; pointer-events: none; overflow: hidden; opacity: .42; }
        .via-snow-layer i { position: absolute; top: -12px; left: var(--x); width: 3px; height: 3px; border-radius: 50%; background: rgba(220,252,231,.82); animation: viaSnow var(--duration) linear infinite; animation-delay: calc(var(--i) * -1.2s); }
        .via-snow-layer i:nth-child(3n) { width: 2px; height: 2px; opacity: .55; }
        .via-snow-layer i:nth-child(4n) { width: 4px; height: 4px; opacity: .35; }
        @keyframes viaSnow { to { transform: translate3d(var(--drift), 105vh, 0); } }
        @media (prefers-reduced-motion: reduce) { .via-snow-layer { display: none; } }
      `}</style>
    </div>
  )
}
