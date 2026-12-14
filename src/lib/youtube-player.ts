export interface YouTubePlayer {
  playVideo(): void;
  pauseVideo(): void;
  mute(): void;
  unMute(): void;
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  getCurrentTime(): number;
  getDuration(): number;
  destroy(): void;
}

export interface YouTubeOptions {
  videoId: string;
  host: string;
  playerVars: Record<string, number | string>;
  events: {
    onReady(event: { target: YouTubePlayer }): void;
    onStateChange(event: { data: number }): void;
    onError(): void;
  };
}

type YouTubeAPI = { Player: new (element: HTMLElement, options: YouTubeOptions) => YouTubePlayer };
type YouTubeWindow = Window & { YT?: YouTubeAPI; onYouTubeIframeAPIReady?: () => void };
let apiPromise: Promise<YouTubeAPI> | undefined;

/** Only called after a visitor chooses to play. */
export function loadYouTubeAPI(): Promise<YouTubeAPI> {
  const win = window as YouTubeWindow;
  if (win.YT?.Player) return Promise.resolve(win.YT);
  if (apiPromise) return apiPromise;
  apiPromise = new Promise<YouTubeAPI>((resolve, reject) => {
    const previous = win.onYouTubeIframeAPIReady;
    const timer = window.setTimeout(() => {
      apiPromise = undefined;
      document.getElementById("deshchitro-youtube-api")?.remove();
      reject(new Error("YouTube unavailable"));
    }, 15000);
    win.onYouTubeIframeAPIReady = () => {
      previous?.();
      if (win.YT?.Player) {
        window.clearTimeout(timer);
        resolve(win.YT);
      }
    };
    if (!document.getElementById("deshchitro-youtube-api")) {
      const script = document.createElement("script");
      script.id = "deshchitro-youtube-api";
      script.src = "https://www.youtube.com/iframe_api";
      document.head.appendChild(script);
    }
  });
  return apiPromise;
}

export function youtubePlayerVars(origin: string): Record<string, number | string> {
  return { controls: 0, rel: 0, playsinline: 1, fs: 0, disablekb: 1, origin };
}