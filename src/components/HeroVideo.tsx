"use client";
import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
export default function HeroVideo() {
  const video = useRef<HTMLVideoElement>(null);
  const [enabled, setEnabled] = useState(false),
    [playing, setPlaying] = useState(false),
    [hasFrame, setHasFrame] = useState(false);
  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const connection = (
      navigator as Navigator & { connection?: { saveData?: boolean } }
    ).connection;
    const update = () => setEnabled(!motion.matches && !connection?.saveData);
    update();
    motion.addEventListener("change", update);
    return () => motion.removeEventListener("change", update);
  }, []);
  useEffect(() => {
    if (enabled) video.current?.play().catch(() => setPlaying(false));
    else {
      video.current?.pause();
      setPlaying(false);
      setHasFrame(false);
    }
  }, [enabled]);
  return (
    <>
      <div className="hero-video-layer" aria-hidden="true">
        <img
          className="hero-video-poster"
          src="/images/Gallery/cute3dogs.jpeg"
          alt=""
          fetchPriority="high"
        />
        <video
          ref={video}
          className={hasFrame ? "has-frame" : ""}
          src={enabled ? "/images/Gallery/puppy.mp4" : undefined}
          muted
          loop
          playsInline
          preload="none"
          tabIndex={-1}
          onPlaying={() => {
            setPlaying(true);
            setHasFrame(true);
          }}
          onPause={() => setPlaying(false)}
          onError={() => {
            setHasFrame(false);
            setPlaying(false);
          }}
        />
      </div>
      <button
        className="hero-video-control"
        type="button"
        onClick={() => {
          if (!enabled) {
            setEnabled(true);
            return;
          }
          if (video.current?.paused)
            video.current.play().catch(() => setPlaying(false));
          else video.current?.pause();
        }}
      >
        {playing ? <Pause size={16} /> : <Play size={16} />}
        <span>{playing ? "Pause video" : "Play video"}</span>
      </button>
    </>
  );
}
