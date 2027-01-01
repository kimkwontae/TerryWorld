import { translate } from '../i18n/language';
import { Capacitor } from '@capacitor/core';
import { TerriNative } from './TerriNative';

const DOUBLE_BACK_WINDOW_MS = 2200;
const TOAST_DURATION_MS = 2400;
const DEFAULT_TOAST = '한 번 더 누르면 게임을 끝낼 수 있어요';

export interface ExitGuardOptions {
  onPause?: () => void;
  onResume?: () => void;
}

export interface ExitGuardHandle {
  handleBack(): void;
  destroy(): void;
}

/**
 * Android back handling and exit confirmation.
 *
 * First back press: shows a short hint pill. A second press within 2.2s opens
 * the parent-facing exit dialog. Confirming calls the native exit bridge.
 */
export function installExitGuard(options: ExitGuardOptions = {}): ExitGuardHandle {
  if (typeof document === 'undefined') {
    return { handleBack: () => undefined, destroy: () => undefined };
  }

  let lastBackAt = Number.NEGATIVE_INFINITY;
  let toastTimer = 0;
  let dialogOpen = false;
  let pausedByDialog = false;
  let exiting = false;

  const toast = document.createElement('div');
  toast.className = 'exit-toast';
  toast.setAttribute('role', 'status');
  toast.setAttribute('aria-live', 'polite');
  toast.textContent = translate(DEFAULT_TOAST);

  const overlay = document.createElement('div');
  overlay.className = 'exit-overlay';
  overlay.hidden = true;
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-labelledby', 'exit-dialog-title');
  overlay.setAttribute('aria-describedby', 'exit-dialog-desc');

  const card = document.createElement('div');
  card.className = 'exit-card';

  const emoji = document.createElement('div');
  emoji.className = 'exit-emoji';
  emoji.textContent = '👋';
  emoji.setAttribute('aria-hidden', 'true');

  const title = document.createElement('h2');
  title.id = 'exit-dialog-title';
  title.className = 'exit-title';

  const description = document.createElement('p');
  description.id = 'exit-dialog-desc';
  description.className = 'exit-desc';

  const actions = document.createElement('div');
  actions.className = 'exit-actions';

  const continueButton = document.createElement('button');
  continueButton.type = 'button';
  continueButton.className = 'exit-button exit-continue';

  const confirmButton = document.createElement('button');
  confirmButton.type = 'button';
  confirmButton.className = 'exit-button exit-confirm';

  actions.append(continueButton, confirmButton);
  card.append(emoji, title, description, actions);
  overlay.append(card);
  document.body.append(toast, overlay);

  const clearToastTimer = (): void => {
    if (toastTimer) {
      window.clearTimeout(toastTimer);
      toastTimer = 0;
    }
  };

  const hideToast = (): void => {
    clearToastTimer();
    toast.classList.remove('visible');
  };

  const showToast = (message = DEFAULT_TOAST): void => {
    hideToast();
    toast.textContent = translate(message);
    toast.classList.add('visible');
    toastTimer = window.setTimeout(hideToast, TOAST_DURATION_MS);
  };

  const pauseGameLoop = (): void => {
    if (!pausedByDialog) {
      pausedByDialog = true;
      options.onPause?.();
    }
  };

  const resumeGameLoop = (): void => {
    if (pausedByDialog) {
      pausedByDialog = false;
      options.onResume?.();
    }
  };

  const openDialog = (): void => {
    if (dialogOpen) {
      return;
    }
    title.textContent = translate('게임을 종료할까요?');
    description.textContent = translate('언제든 다시 놀 수 있어요!');
    continueButton.textContent = translate('계속 놀기');
    confirmButton.textContent = translate('종료하기');
    window.dispatchEvent(new Event('terri-exit-open'));
    dialogOpen = true;
    overlay.hidden = false;
    pauseGameLoop();
    window.requestAnimationFrame(() => {
      if (dialogOpen) {
        continueButton.focus({ preventScroll: true });
      }
    });
  };

  const closeDialog = (resume = true): void => {
    if (!dialogOpen) {
      return;
    }
    dialogOpen = false;
    overlay.hidden = true;
    if (resume) {
      resumeGameLoop();
    }
  };

  const resetConfirmState = (): void => {
    exiting = false;
    continueButton.disabled = false;
    confirmButton.disabled = false;
  };

  const confirmExit = async (): Promise<void> => {
    if (exiting) {
      return;
    }
    exiting = true;
    continueButton.disabled = true;
    confirmButton.disabled = true;
    hideToast();

    if (Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android') {
      try {
        await TerriNative.exitApp();
        // Keep the frozen game behind the closing app; the activity finishes.
        closeDialog(false);
        return;
      } catch {
        resetConfirmState();
        closeDialog(true);
        showToast('종료하지 못했어요. 다시 시도해 주세요.');
        return;
      }
    }

    // Browser preview fallback: browsers only allow closing script-opened tabs,
    // so show a friendly hint instead of leaving the page blank.
    resetConfirmState();
    closeDialog(true);
    showToast('브라우저 미리보기에서는 창을 닫아 주세요.');
  };

  const handleBack = (): void => {
    if (dialogOpen) {
      if (!exiting) {
        closeDialog();
      }
      return;
    }
    const now = performance.now();
    if (Number.isFinite(lastBackAt) && now - lastBackAt <= DOUBLE_BACK_WINDOW_MS) {
      lastBackAt = Number.NEGATIVE_INFINITY;
      hideToast();
      openDialog();
      return;
    }
    lastBackAt = now;
    showToast();
  };

  const onNativeBack = (): void => handleBack();
  const onOverlayClick = (event: MouseEvent): void => {
    if (event.target === overlay && !exiting) {
      closeDialog();
    }
  };
  const onContinueClick = (): void => {
    if (!exiting) {
      closeDialog();
    }
  };
  const onConfirmClick = (): void => {
    void confirmExit();
  };
  const onKeyDown = (event: KeyboardEvent): void => {
    if (event.key === 'Escape' && dialogOpen && !exiting) {
      event.preventDefault();
      closeDialog();
    }
  };

  window.addEventListener('terri-native-back', onNativeBack);
  overlay.addEventListener('click', onOverlayClick);
  continueButton.addEventListener('click', onContinueClick);
  confirmButton.addEventListener('click', onConfirmClick);
  window.addEventListener('keydown', onKeyDown);

  return {
    handleBack,
    destroy: () => {
      window.removeEventListener('terri-native-back', onNativeBack);
      overlay.removeEventListener('click', onOverlayClick);
      continueButton.removeEventListener('click', onContinueClick);
      confirmButton.removeEventListener('click', onConfirmClick);
      window.removeEventListener('keydown', onKeyDown);
      clearToastTimer();
      resumeGameLoop();
      toast.remove();
      overlay.remove();
    },
  };
}
