import { useEffect, useRef, useState } from 'react';

/** Shared portrait for the dock and toolbar card. Static until explicitly hovered/focused. */
export default function ProfileAvatar({ animate = false, className = '' }: { animate?: boolean; className?: string }) {
  const [motionAllowed, setMotionAllowed] = useState(false);
  const [visible, setVisible] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const motion = () => setMotionAllowed(!query.matches);
    const visibility = () => setVisible(!document.hidden);
    motion(); visibility();
    query.addEventListener('change', motion);
    document.addEventListener('visibilitychange', visibility);
    return () => { query.removeEventListener('change', motion); document.removeEventListener('visibilitychange', visibility); };
  }, []);
  const shouldPlay = animate && motionAllowed && visible && !failed;
  useEffect(() => {
    let active = true;
    const video = videoRef.current;
    setPlaying(false);
    if (shouldPlay && video) video.play().catch(error => {
      if (active && error?.name !== 'AbortError') setFailed(true);
    });
    return () => { active = false; video?.pause(); };
  }, [shouldPlay]);
  return <span className={`relative block overflow-hidden bg-[#10130f] ${className}`} data-profile-avatar>
    <img src="/avatar/profile-v5.png" alt="Profile" className="block h-full w-full object-contain"
      onError={event => { const image = event.currentTarget; if (!image.src.endsWith('/profile-mark.svg')) image.src = '/profile-mark.svg'; }} />
    {shouldPlay && <video ref={videoRef} src="/avatar/profile-v5-subtle.mp4" muted autoPlay loop playsInline preload="metadata"
      aria-hidden="true" tabIndex={-1} className="pointer-events-none absolute inset-0 h-full w-full object-contain"
      style={{ opacity: playing ? 1 : 0 }} onPlaying={() => setPlaying(true)} onPause={() => setPlaying(false)} onError={() => setFailed(true)} />}
  </span>;
}
