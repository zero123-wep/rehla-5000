/* أيقونات SVG بسيطة بدل الإيموجي — نفس الشكل على كل الأجهزة وبتتطبع كويس */
export type IconName =
  | 'home'
  | 'map'
  | 'book'
  | 'repeat'
  | 'chat'
  | 'chart'
  | 'medal'
  | 'gear'
  | 'layers'
  | 'flame'
  | 'sparkle'
  | 'target'
  | 'diamond'
  | 'seed'
  | 'folder'
  | 'lock'
  | 'list'
  | 'mic'
  | 'volume'
  | 'pause'
  | 'play'
  | 'stop'
  | 'check'
  | 'close'
  | 'star'
  | 'starFill'
  | 'calendar'
  | 'clock'
  | 'menu'
  | 'pen'
  | 'info'
  | 'eye'
  | 'trash'
  | 'download'
  | 'upload'
  | 'plus'
  | 'award'
  | 'arrowLeft'
  | 'arrowRight'

const P: Record<IconName, string> = {
  home: 'M3 10.6 12 3l9 7.6V20a1.4 1.4 0 0 1-1.4 1.4H15V14H9v7.4H4.4A1.4 1.4 0 0 1 3 20z',
  map: 'M9 3.5 3 5.6v15l6-2.1 6 2.1 6-2.1v-15l-6 2.1zM9 3.5v15M15 5.6v15',
  book: 'M5 4.6A1.6 1.6 0 0 1 6.6 3H19v18H6.6A1.6 1.6 0 0 1 5 19.4zM9 3v18',
  repeat: 'M4 9h12a4 4 0 0 1 4 4M20 15H8a4 4 0 0 1-4-4M7 6 4 9l3 3M17 12l3 3-3 3',
  chat: 'M20.5 11.8a8.2 8.2 0 0 1-11.9 7.3L4 20.5l1.5-4.4A8.2 8.2 0 1 1 20.5 11.8z',
  chart: 'M4 20V11M10 20V5M16 20v-6M22 20H2',
  medal: 'M8 3h8v5a4 4 0 0 1-8 0zM8 5H5v2a3 3 0 0 0 3 3M16 5h3v2a3 3 0 0 1-3 3M12 12v5M8.5 21h7',
  gear: 'M12 15.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4zM12 2.6v2.2M12 19.2v2.2M4.4 12H2.2M21.8 12h-2.2M6.6 6.6 5 5M19 19l-1.6-1.6M6.6 17.4 5 19M19 5l-1.6 1.6',
  layers: 'M12 3 3 8l9 5 9-5zM3 14l9 5 9-5',
  flame: 'M12 3s5.2 4.1 5.2 9a5.2 5.2 0 0 1-10.4 0c0-2 .9-3.3 2-4.3 0 2 1 3 2 3 1.2 0 2-1.1 1.2-3.4z',
  sparkle: 'M12 3.2 13.9 9l5.9 2-5.9 2-1.9 5.8L10.1 13 4.2 11l5.9-2z',
  target: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zM12 13.4a1.4 1.4 0 1 0 0-2.8 1.4 1.4 0 0 0 0 2.8z',
  diamond: 'M12 3.2 19 9.4l-7 11.4L5 9.4zM5 9.4h14',
  seed: 'M12 21c0-6.2 3.2-9.4 8.4-9.4C19.6 17.8 16.4 21 12 21zM12 21c0-6.2-3.2-9.4-8.4-9.4C4.4 17.8 7.6 21 12 21zM12 21v-3',
  folder: 'M3 7.2A2.2 2.2 0 0 1 5.2 5h3.6L11 7.2h7.8A2.2 2.2 0 0 1 21 9.4v8.4A2.2 2.2 0 0 1 18.8 20H5.2A2.2 2.2 0 0 1 3 17.8z',
  lock: 'M6 10.5h12a1.5 1.5 0 0 1 1.5 1.5v7.5A1.5 1.5 0 0 1 18 21H6a1.5 1.5 0 0 1-1.5-1.5V12A1.5 1.5 0 0 1 6 10.5zM8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5',
  list: 'M4 7h16M4 12h16M4 17h10',
  mic: 'M12 3.5a2.6 2.6 0 0 1 2.6 2.6v5.6a2.6 2.6 0 0 1-5.2 0V6.1A2.6 2.6 0 0 1 12 3.5zM6 11.4a6 6 0 0 0 12 0M12 17.4V21M9 21h6',
  volume: 'M4 9.5h3.2L12 5.4v13.2L7.2 14.5H4zM15.5 9a4 4 0 0 1 0 6M18 6.4a7.6 7.6 0 0 1 0 11.2',
  pause: 'M9 5v14M15 5v14',
  play: 'M7 4.5 19 12 7 19.5z',
  stop: 'M6.5 6.5h11v11h-11z',
  check: 'M4.5 12.5 9.5 17.5 19.5 6.5',
  close: 'M6 6l12 12M18 6 6 18',
  star: 'M12 3.6l2.6 5.4 5.9.8-4.3 4.1 1.1 5.9L12 17l-5.3 2.8 1.1-5.9L3.5 9.8l5.9-.8z',
  starFill: 'M12 3.6l2.6 5.4 5.9.8-4.3 4.1 1.1 5.9L12 17l-5.3 2.8 1.1-5.9L3.5 9.8l5.9-.8z',
  calendar: 'M4.5 6.5h15a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1v-12a1 1 0 0 1 1-1zM8 3.5v4M16 3.5v4M3.5 11h17',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7.5V12l3 2',
  menu: 'M4 7h16M4 12h16M4 17h16',
  pen: 'M4 20l1-4.2L15.4 5.4a2 2 0 0 1 2.8 0l.4.4a2 2 0 0 1 0 2.8L8.2 19z',
  info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v6M12 7.6v.6',
  eye: 'M2.5 12S6 5.8 12 5.8 21.5 12 21.5 12 18 18.2 12 18.2 2.5 12 2.5 12zM12 14.8a2.8 2.8 0 1 0 0-5.6 2.8 2.8 0 0 0 0 5.6z',
  trash: 'M4.5 7h15M9 7V4.6h6V7M6.5 7l.9 12.4a1.4 1.4 0 0 0 1.4 1.3h6.4a1.4 1.4 0 0 0 1.4-1.3L17.5 7',
  download: 'M12 3.5v11M7.5 10.5 12 15l4.5-4.5M4.5 19.5h15',
  upload: 'M12 15V4M7.5 8.5 12 4l4.5 4.5M4.5 19.5h15',
  plus: 'M12 5v14M5 12h14',
  award: 'M12 15a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11zM8.4 13.8 7 21l5-2.4L17 21l-1.4-7.2',
  arrowLeft: 'M19 12H5M11 6l-6 6 6 6',
  arrowRight: 'M5 12h14M13 6l6 6-6 6',
}

export function Icon({ name, size = 20, className = '', strokeWidth = 1.7 }: { name: IconName; size?: number; className?: string; strokeWidth?: number }) {
  const filled = name === 'starFill'
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
    >
      <path d={P[name]} />
    </svg>
  )
}
