import { useEffect, useRef, useState } from "react";
import { useHydrated } from "@tanstack/react-router";
import { Maximize, Pause, Play, RotateCcw, Volume2, VolumeX } from "lucide-react";
import { SITE_NAME, toBn } from "@/lib/news";
import { loadYouTubeAPI, youtubePlayerVars, type YouTubePlayer } from "@/lib/youtube-player";

export function NewsVideoPlayer({ videoId, title, poster, autoStart = false }: { videoId: string; title: string; poster: string; autoStart?: boolean }) {
  const hydrated = useHydrated();
  const container = useRef<HTMLDivElement>(null);
  const mount = useRef<HTMLDivElement>(null);
  const player = useRef<YouTubePlayer | null>(null);
  const [started, setStarted] = useState(autoStart);
  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [ended, setEnded] = useState(false);
  const [muted, setMuted] = useState(false);
  const [error, setError] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    if (!started || !mount.current) return;
    let disposed = false;
    let instance: YouTubePlayer | undefined;
    const host = document.createElement("div");
    mount.current.replaceChildren(host);
    void loadYouTubeAPI().then((api) => {
      if (disposed) return;
      instance = new api.Player(host, {
        videoId,
        host: "https://www.youtube-nocookie.com",
        playerVars: youtubePlayerVars(window.location.origin),
        events: {
          onReady: ({ target }) => {
            if (disposed) return;
            player.current = target;
            setReady(true);
            target.playVideo();
          },
          onStateChange: ({ data }) => {
            if (disposed) return;
            setPlaying(data === 1);
            if (data === 0) {
              setEnded(true);
              setStarted(false);
              setReady(false);
              setCurrent(0);
            }
          },
          onError: () => {
            if (disposed) return;
            setError(true);
            setStarted(false);
            setReady(false);
          },
        },
      });
    }).catch(() => {
      if (!disposed) { setError(true); setStarted(false); }
    });
    return () => {
      disposed = true;
      player.current = null;
      instance?.destroy();
    };
  }, [started, videoId]);

  useEffect(() => {
    if (!ready) return;
    const timer = window.setInterval(() => {
      if (!player.current) return;
      setCurrent(player.current.getCurrentTime());
      setDuration(player.current.getDuration());
    }, 500);
    return () => window.clearInterval(timer);
  }, [ready]);

  const begin = () => { setEnded(false); setError(false); setMuted(false); setStarted(true); };
  const button = "grid h-10 w-10 shrink-0 place-items-center rounded-sm hover:bg-ink-muted focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50";
  return (
    <div ref={container} role="region" aria-label={`ভিডিও: ${title}`} className="overflow-hidden rounded-sm bg-ink text-ink-foreground">
      <div className="relative aspect-video min-h-[200px]">
        {started ? (
          <>
            <div ref={mount} className="h-full w-full [&_iframe]:h-full [&_iframe]:w-full" />
            {!ready && <p role="status" className="absolute inset-0 grid place-items-center bg-ink">ভিডিও লোড হচ্ছে…</p>}
          </>
        ) : (
          <button disabled={!hydrated} onClick={begin} className="group relative block h-full w-full" aria-label={`${ended ? "আবার চালান" : "চালান"}: ${title}`}>
            <img src={poster} alt="" loading="lazy" width={1280} height={720} className="h-full w-full object-cover" />
            <span className="absolute inset-0 grid place-items-center bg-ink/20"><span className="grid h-16 w-16 place-items-center rounded-full bg-primary text-primary-foreground">{ended ? <RotateCcw className="h-7 w-7" /> : <Play className="h-7 w-7 fill-current" />}</span></span>
          </button>
        )}
      </div>
      {error && <p role="alert" className="px-3 py-2 text-sm">ভিডিও চালানো যায়নি। আবার চেষ্টা করুন। ভিডিওটি পাবলিক ও অন্য সাইটে চালানোর অনুমতি থাকতে হবে।</p>}
      <div className="flex flex-wrap items-center gap-2 px-2 py-1">
        <button className={button} aria-label={playing ? "বিরতি" : "ভিডিও চালান"} disabled={!hydrated || (started && !ready)} onClick={() => { if (!started) begin(); else if (playing) player.current?.pauseVideo(); else player.current?.playVideo(); }}>{playing ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}</button>
        <input type="range" aria-label="ভিডিওর সময়" min={0} max={duration || 1} step={1} value={Math.min(current, duration || 1)} disabled={!ready || !duration} onChange={(e) => { const value = Number(e.target.value); player.current?.seekTo(value, true); setCurrent(value); }} className="min-w-16 flex-1 accent-primary" />
        <span className="text-xs tabular-nums">{toBn(Math.floor(current / 60))}:{toBn(String(Math.floor(current % 60)).padStart(2, "0"))}</span>
        <button className={button} disabled={!ready} aria-label={muted ? "শব্দ চালু করুন" : "শব্দ বন্ধ করুন"} onClick={() => { if (muted) player.current?.unMute(); else player.current?.mute(); setMuted(!muted); }}>{muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}</button>
        <button className={button} aria-label="পূর্ণ পর্দা" onClick={() => { if (document.fullscreenElement) void document.exitFullscreen().catch(() => {}); else void container.current?.requestFullscreen?.().catch(() => {}); }}><Maximize className="h-5 w-5" /></button>
        <span className="px-2 text-sm font-bold text-primary">{SITE_NAME}</span>
      </div>
    </div>
  );
}