import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

export interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

@Injectable({
  providedIn: 'root'
})
export class PwaService {
  private deferredPrompt: BeforeInstallPromptEvent | null = null;
  private isStandaloneSubject = new BehaviorSubject<boolean>(false);
  private canInstallSubject = new BehaviorSubject<boolean>(false);

  isStandalone$: Observable<boolean> = this.isStandaloneSubject.asObservable();
  canInstall$: Observable<boolean> = this.canInstallSubject.asObservable();

  constructor() {
    this.checkStandaloneMode();
    this.listenForInstallPrompt();
    this.listenForAppInstalled();
  }

  /**
   * 檢測是否以 standalone 模式運行（已安裝的 PWA）
   */
  checkStandaloneMode(): boolean {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as any).standalone === true ||
      document.referrer.includes('android-app://');

    this.isStandaloneSubject.next(isStandalone);
    return isStandalone;
  }

  /**
   * 檢測裝置類型
   */
  getDeviceType(): 'ios' | 'android' | 'desktop' {
    const ua = navigator.userAgent;
    if (/iPhone|iPad|iPod/.test(ua)) return 'ios';
    if (/Android/.test(ua)) return 'android';
    return 'desktop';
  }

  /**
   * 監聽安裝提示事件
   */
  private listenForInstallPrompt(): void {
    window.addEventListener('beforeinstallprompt', (e: Event) => {
      e.preventDefault();
      this.deferredPrompt = e as BeforeInstallPromptEvent;
      this.canInstallSubject.next(true);
      console.log('beforeinstallprompt 事件觸發');
    });
  }

  /**
   * 監聽應用安裝完成事件
   */
  private listenForAppInstalled(): void {
    window.addEventListener('appinstalled', () => {
      console.log('PWA 已安裝');
      this.deferredPrompt = null;
      this.canInstallSubject.next(false);
      this.isStandaloneSubject.next(true);
    });
  }

  /**
   * 觸發安裝提示
   */
  async promptInstall(): Promise<'accepted' | 'dismissed' | 'unavailable'> {
    if (!this.deferredPrompt) {
      return 'unavailable';
    }

    await this.deferredPrompt.prompt();
    const { outcome } = await this.deferredPrompt.userChoice;

    if (outcome === 'accepted') {
      this.deferredPrompt = null;
      this.canInstallSubject.next(false);
    }

    return outcome;
  }

  /**
   * 檢查是否可以安裝
   */
  canInstall(): boolean {
    return this.deferredPrompt !== null;
  }

  /**
   * 獲取當前 URL（用於 QR Code）
   */
  getCurrentUrl(): string {
    return window.location.href;
  }

  /**
   * 生成 QR Code URL
   */
  getQrCodeUrl(size: number = 200): string {
    const currentUrl = this.getCurrentUrl();
    return `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&data=${encodeURIComponent(currentUrl)}`;
  }
}
