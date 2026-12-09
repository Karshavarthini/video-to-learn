import { create } from 'zustand';

export const usePlayerStore = create((set, get) => ({
  currentTime: 0,
  duration: 0,
  isPlaying: false,
  iframeRef: null,

  setIframeRef: (ref) => set({ iframeRef: ref }),
  setCurrentTime: (time) => set({ currentTime: time }),
  setDuration: (duration) => set({ duration: duration }),
  setIsPlaying: (isPlaying) => set({ isPlaying: isPlaying }),

  seekTo: (seconds) => {
    set({ currentTime: seconds });
    const iframe = get().iframeRef;
    if (iframe && iframe.contentWindow) {
      iframe.contentWindow.postMessage(
        JSON.stringify({ event: 'command', func: 'seekTo', args: [seconds, true] }),
        '*'
      );
      iframe.contentWindow.postMessage(
        JSON.stringify({ event: 'command', func: 'playVideo', args: [] }),
        '*'
      );
    }
  },
}));
