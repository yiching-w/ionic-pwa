import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { Geolocation, Position } from '@capacitor/geolocation';
import { Camera, CameraResultType, CameraSource, Photo } from '@capacitor/camera';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { Share } from '@capacitor/share';
import { Preferences } from '@capacitor/preferences';
import { Motion, RotationRate, AccelListenerEvent } from '@capacitor/motion';
import { Network, ConnectionStatus } from '@capacitor/network';

export interface OrientationData {
  alpha: number | null;
  beta: number | null;
  gamma: number | null;
}

export interface BatteryInfo {
  level: number;
  charging: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class DeviceService {
  private networkStatusSubject = new BehaviorSubject<ConnectionStatus>({ connected: true, connectionType: 'unknown' });
  private orientationSubject = new BehaviorSubject<OrientationData>({ alpha: null, beta: null, gamma: null });
  private batterySubject = new BehaviorSubject<BatteryInfo | null>(null);

  networkStatus$: Observable<ConnectionStatus> = this.networkStatusSubject.asObservable();
  orientation$: Observable<OrientationData> = this.orientationSubject.asObservable();
  battery$: Observable<BatteryInfo | null> = this.batterySubject.asObservable();

  private orientationListenerHandle: any = null;

  constructor() {
    this.initNetworkListener();
    this.initBattery();
  }

  // ===== 網路狀態 =====
  private async initNetworkListener(): Promise<void> {
    try {
      const status = await Network.getStatus();
      this.networkStatusSubject.next(status);

      Network.addListener('networkStatusChange', (status) => {
        this.networkStatusSubject.next(status);
      });
    } catch (error) {
      console.error('Network listener error:', error);
    }
  }

  async getNetworkStatus(): Promise<ConnectionStatus> {
    return await Network.getStatus();
  }

  // ===== 地理位置 =====
  async getCurrentPosition(): Promise<Position> {
    const permission = await Geolocation.checkPermissions();
    if (permission.location !== 'granted') {
      await Geolocation.requestPermissions();
    }
    return await Geolocation.getCurrentPosition({
      enableHighAccuracy: true
    });
  }

  // ===== 相機 =====
  async takePicture(): Promise<Photo> {
    const permission = await Camera.checkPermissions();
    if (permission.camera !== 'granted') {
      await Camera.requestPermissions();
    }

    return await Camera.getPhoto({
      quality: 90,
      allowEditing: false,
      resultType: CameraResultType.DataUrl,
      source: CameraSource.Camera
    });
  }

  async pickFromGallery(): Promise<Photo> {
    return await Camera.getPhoto({
      quality: 90,
      allowEditing: false,
      resultType: CameraResultType.DataUrl,
      source: CameraSource.Photos
    });
  }

  // ===== 震動 (Haptics) =====
  async vibrate(): Promise<void> {
    await Haptics.impact({ style: ImpactStyle.Medium });
  }

  async vibratePattern(): Promise<void> {
    // 模擬節奏震動
    await Haptics.impact({ style: ImpactStyle.Light });
    await this.delay(100);
    await Haptics.impact({ style: ImpactStyle.Light });
    await this.delay(100);
    await Haptics.impact({ style: ImpactStyle.Heavy });
  }

  async vibrateNotification(type: NotificationType = NotificationType.Success): Promise<void> {
    await Haptics.notification({ type });
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // ===== 通知 (原生 Notification API) =====
  async requestNotificationPermission(): Promise<NotificationPermission> {
    if (!('Notification' in window)) {
      throw new Error('您的瀏覽器不支援通知功能');
    }

    if (Notification.permission === 'granted') {
      return 'granted';
    }

    if (Notification.permission !== 'denied') {
      return await Notification.requestPermission();
    }

    return Notification.permission;
  }

  async sendNotification(title: string, options?: NotificationOptions): Promise<Notification | null> {
    const permission = await this.requestNotificationPermission();
    if (permission !== 'granted') {
      return null;
    }

    return new Notification(title, options);
  }

  getNotificationPermission(): NotificationPermission | 'unsupported' {
    if (!('Notification' in window)) {
      return 'unsupported';
    }
    return Notification.permission;
  }

  // ===== 裝置方向 (Motion) =====
  async startOrientationListener(): Promise<void> {
    // iOS 13+ 需要請求權限
    if (typeof (DeviceOrientationEvent as any).requestPermission === 'function') {
      try {
        const permission = await (DeviceOrientationEvent as any).requestPermission();
        if (permission !== 'granted') {
          throw new Error('需要裝置方向權限');
        }
      } catch (error) {
        throw error;
      }
    }

    // 使用原生 deviceorientation 事件（Capacitor Motion 在 Web 上也是用這個）
    window.addEventListener('deviceorientation', this.handleOrientation);
  }

  stopOrientationListener(): void {
    window.removeEventListener('deviceorientation', this.handleOrientation);
    this.orientationSubject.next({ alpha: null, beta: null, gamma: null });
  }

  private handleOrientation = (event: DeviceOrientationEvent): void => {
    this.orientationSubject.next({
      alpha: event.alpha,
      beta: event.beta,
      gamma: event.gamma
    });
  };

  // ===== 電池狀態 (原生 Battery API) =====
  private async initBattery(): Promise<void> {
    if ('getBattery' in navigator) {
      try {
        const battery = await (navigator as any).getBattery();
        const updateBatteryInfo = () => {
          this.batterySubject.next({
            level: Math.round(battery.level * 100),
            charging: battery.charging
          });
        };

        updateBatteryInfo();
        battery.addEventListener('levelchange', updateBatteryInfo);
        battery.addEventListener('chargingchange', updateBatteryInfo);
      } catch (error) {
        console.error('Battery API error:', error);
      }
    }
  }

  isBatterySupported(): boolean {
    return 'getBattery' in navigator;
  }

  // ===== 本地儲存 (Preferences) =====
  async saveData(key: string, value: string): Promise<void> {
    await Preferences.set({ key, value });
  }

  async loadData(key: string): Promise<string | null> {
    const { value } = await Preferences.get({ key });
    return value;
  }

  async removeData(key: string): Promise<void> {
    await Preferences.remove({ key });
  }

  async clearAllData(): Promise<void> {
    await Preferences.clear();
  }

  // ===== 分享功能 =====
  async share(title: string, text: string, url?: string): Promise<void> {
    await Share.share({
      title,
      text,
      url: url || window.location.href,
      dialogTitle: '分享到'
    });
  }

  async canShare(): Promise<boolean> {
    const { value } = await Share.canShare();
    return value;
  }

  // ===== 全螢幕 (原生 Fullscreen API) =====
  isFullscreenSupported(): boolean {
    return !!(
      document.documentElement.requestFullscreen ||
      (document.documentElement as any).webkitRequestFullscreen
    );
  }

  isFullscreen(): boolean {
    return !!(
      document.fullscreenElement ||
      (document as any).webkitFullscreenElement
    );
  }

  async enterFullscreen(): Promise<void> {
    const elem = document.documentElement;
    if (elem.requestFullscreen) {
      await elem.requestFullscreen();
    } else if ((elem as any).webkitRequestFullscreen) {
      (elem as any).webkitRequestFullscreen();
    }
  }

  async exitFullscreen(): Promise<void> {
    if (document.exitFullscreen) {
      await document.exitFullscreen();
    } else if ((document as any).webkitExitFullscreen) {
      (document as any).webkitExitFullscreen();
    }
  }

  async toggleFullscreen(): Promise<boolean> {
    if (this.isFullscreen()) {
      await this.exitFullscreen();
      return false;
    } else {
      await this.enterFullscreen();
      return true;
    }
  }
}
