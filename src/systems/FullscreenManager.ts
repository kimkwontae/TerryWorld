type FullscreenDocument = Document & {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void>;
};

type FullscreenElement = HTMLElement & {
  webkitRequestFullscreen?: () => Promise<void>;
};

class FullscreenManagerImpl {
  isSupported(): boolean {
    const element = document.documentElement as FullscreenElement;
    return Boolean(
      document.fullscreenEnabled ||
        element.requestFullscreen ||
        element.webkitRequestFullscreen,
    );
  }

  isFullscreen(): boolean {
    const doc = document as FullscreenDocument;
    return Boolean(doc.fullscreenElement || doc.webkitFullscreenElement);
  }

  async toggle(): Promise<void> {
    const doc = document as FullscreenDocument;
    const element = document.documentElement as FullscreenElement;

    try {
      if (this.isFullscreen()) {
        if (doc.exitFullscreen) {
          await doc.exitFullscreen();
        } else if (doc.webkitExitFullscreen) {
          await doc.webkitExitFullscreen();
        }
      } else if (element.requestFullscreen) {
        await element.requestFullscreen();
      } else if (element.webkitRequestFullscreen) {
        await element.webkitRequestFullscreen();
      }
    } catch (error) {
      console.warn('[FullscreenManager] Fullscreen toggle failed.', error);
    }
  }

  onChange(callback: (isFullscreen: boolean) => void): () => void {
    const handler = (): void => callback(this.isFullscreen());
    document.addEventListener('fullscreenchange', handler);
    document.addEventListener('webkitfullscreenchange', handler);

    return () => {
      document.removeEventListener('fullscreenchange', handler);
      document.removeEventListener('webkitfullscreenchange', handler);
    };
  }
}

export const FullscreenManager = new FullscreenManagerImpl();
