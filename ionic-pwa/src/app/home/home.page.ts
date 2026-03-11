import { Component, OnInit, OnDestroy } from '@angular/core';
import { PwaService } from '../services/pwa.service';
import { DeviceService, OrientationData, BatteryInfo } from '../services/device.service';
import { ConnectionStatus } from '@capacitor/network';
import { Subscription } from 'rxjs';
import { AlertController, ToastController } from '@ionic/angular';

@Component({
  selector: 'app-home',
  templateUrl: 'home.page.html',
  styleUrls: ['home.page.scss'],
  standalone: false,
})
export class HomePage implements OnInit, OnDestroy {
  showSplash = true;
  pwaStatus = '檢測中...';

  // QR Code
  qrCodeUrl = '';
  currentUrl = '';
  isDesktop = false;

  // 安裝
  canInstall = false;

  // 網路狀態
  networkStatus: ConnectionStatus = { connected: true, connectionType: 'unknown' };

  // 地理位置
  geoResult = '尚未取得';
  geoLoading = false;

  // 相機
  cameraPhoto: string | null = null;
  cameraLoading = false;

  // 通知
  notifyStatus = '尚未啟用';

  // 裝置方向
  orientationEnabled = false;
  orientation: OrientationData = { alpha: null, beta: null, gamma: null };

  // 電池
  batterySupported = false;
  battery: BatteryInfo | null = null;

  // 本地儲存
  storageInput = '';
  storageResult = '儲存的內容: 無';

  // 全螢幕
  fullscreenSupported = false;
  isFullscreen = false;

  private subscriptions: Subscription[] = [];

  constructor(
    private pwaService: PwaService,
    private deviceService: DeviceService,
    private alertCtrl: AlertController,
    private toastCtrl: ToastController
  ) {}

  ngOnInit(): void {
    this.initializePwa();
    this.setupSubscriptions();
    this.loadSavedData();
  }

  ngOnDestroy(): void {
    this.subscriptions.forEach(sub => sub.unsubscribe());
    if (this.orientationEnabled) {
      this.deviceService.stopOrientationListener();
    }
  }

  private initializePwa(): void {
    this.isDesktop = this.pwaService.getDeviceType() === 'desktop';

    if (this.isDesktop) {
      this.qrCodeUrl = this.pwaService.getQrCodeUrl(200);
      this.currentUrl = this.pwaService.getCurrentUrl();
    }

    this.fullscreenSupported = this.deviceService.isFullscreenSupported();
    this.batterySupported = this.deviceService.isBatterySupported();

    const permission = this.deviceService.getNotificationPermission();
    this.notifyStatus = permission === 'unsupported' ? '不支援' : `狀態: ${permission}`;

    this.pwaStatus = 'PWA 已啟用';
  }

  private setupSubscriptions(): void {
    this.subscriptions.push(
      this.pwaService.canInstall$.subscribe(canInstall => {
        this.canInstall = canInstall;
      }),
      this.deviceService.networkStatus$.subscribe(status => {
        this.networkStatus = status;
      }),
      this.deviceService.orientation$.subscribe(orientation => {
        this.orientation = orientation;
      }),
      this.deviceService.battery$.subscribe(battery => {
        this.battery = battery;
      })
    );

    document.addEventListener('fullscreenchange', () => {
      this.isFullscreen = this.deviceService.isFullscreen();
    });
    document.addEventListener('webkitfullscreenchange', () => {
      this.isFullscreen = this.deviceService.isFullscreen();
    });
  }

  private async loadSavedData(): Promise<void> {
    const saved = await this.deviceService.loadData('pwa-demo-data');
    if (saved) {
      this.storageResult = `儲存的內容: ${saved}`;
    }
  }

  onSplashEnter(): void {
    this.showSplash = false;
  }

  // 安裝 PWA
  async installPwa(): Promise<void> {
    const result = await this.pwaService.promptInstall();
    if (result === 'unavailable') {
      const device = this.pwaService.getDeviceType();
      if (device === 'ios') {
        const alert = await this.alertCtrl.create({
          header: '安裝說明',
          message: '請點擊底部分享按鈕，然後選擇「加入主畫面」',
          buttons: ['了解']
        });
        await alert.present();
      } else {
        const alert = await this.alertCtrl.create({
          header: '安裝說明',
          message: '請點擊瀏覽器右上角選單，然後選擇「安裝應用程式」或「加到主畫面」',
          buttons: ['了解']
        });
        await alert.present();
      }
    }
  }

  // 地理位置
  async getLocation(): Promise<void> {
    this.geoLoading = true;
    this.geoResult = '取得中...';

    try {
      const position = await this.deviceService.getCurrentPosition();
      const { latitude, longitude, accuracy } = position.coords;
      this.geoResult = `緯度: ${latitude.toFixed(6)}\n經度: ${longitude.toFixed(6)}\n精確度: ${accuracy.toFixed(0)} 公尺`;
    } catch (error: any) {
      this.geoResult = `錯誤: ${error.message}`;
    } finally {
      this.geoLoading = false;
    }
  }

  // 相機
  async openCamera(): Promise<void> {
    this.cameraLoading = true;
    try {
      const photo = await this.deviceService.takePicture();
      this.cameraPhoto = photo.dataUrl || null;
    } catch (error: any) {
      if (error.message !== 'User cancelled photos app') {
        await this.showToast(`相機錯誤: ${error.message}`);
      }
    } finally {
      this.cameraLoading = false;
    }
  }

  async pickPhoto(): Promise<void> {
    this.cameraLoading = true;
    try {
      const photo = await this.deviceService.pickFromGallery();
      this.cameraPhoto = photo.dataUrl || null;
    } catch (error: any) {
      if (error.message !== 'User cancelled photos app') {
        await this.showToast(`相簿錯誤: ${error.message}`);
      }
    } finally {
      this.cameraLoading = false;
    }
  }

  // 震動
  async vibrate(): Promise<void> {
    try {
      await this.deviceService.vibrate();
    } catch (error: any) {
      await this.showToast('您的裝置不支援震動功能');
    }
  }

  async vibratePattern(): Promise<void> {
    try {
      await this.deviceService.vibratePattern();
    } catch (error: any) {
      await this.showToast('您的裝置不支援震動功能');
    }
  }

  // 通知
  async sendNotification(): Promise<void> {
    try {
      const notification = await this.deviceService.sendNotification('PWA 測試通知', {
        body: '這是一則來自 PWA 的通知！',
        icon: 'assets/icons/icon-192x192.png',
        badge: 'assets/icons/icon-192x192.png'
      });

      if (notification) {
        this.notifyStatus = '已啟用';
      } else {
        this.notifyStatus = '通知權限被拒絕';
      }
    } catch (error: any) {
      this.notifyStatus = error.message;
    }
  }

  // 裝置方向
  async toggleOrientation(): Promise<void> {
    if (this.orientationEnabled) {
      this.deviceService.stopOrientationListener();
      this.orientationEnabled = false;
    } else {
      try {
        await this.deviceService.startOrientationListener();
        this.orientationEnabled = true;
      } catch (error: any) {
        await this.showToast(`方向感測器錯誤: ${error.message}`);
      }
    }
  }

  // 本地儲存
  async saveData(): Promise<void> {
    if (this.storageInput) {
      await this.deviceService.saveData('pwa-demo-data', this.storageInput);
      this.storageResult = `已儲存: ${this.storageInput}`;
    }
  }

  async loadData(): Promise<void> {
    const value = await this.deviceService.loadData('pwa-demo-data');
    this.storageResult = value ? `儲存的內容: ${value}` : '無儲存資料';
  }

  // 分享
  async share(): Promise<void> {
    try {
      await this.deviceService.share(
        'PWA 功能測試',
        '來試試這個 PWA 功能測試應用！',
        window.location.href
      );
    } catch (error: any) {
      if (error.message !== 'Share canceled') {
        await this.showToast('分享功能不可用');
      }
    }
  }

  // 全螢幕
  async toggleFullscreen(): Promise<void> {
    try {
      this.isFullscreen = await this.deviceService.toggleFullscreen();
    } catch (error: any) {
      await this.showToast('全螢幕切換失敗');
    }
  }

  private async showToast(message: string): Promise<void> {
    const toast = await this.toastCtrl.create({
      message,
      duration: 2000,
      position: 'bottom'
    });
    await toast.present();
  }
}
