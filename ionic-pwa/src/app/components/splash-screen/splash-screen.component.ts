import { Component, EventEmitter, Input, Output, OnInit } from '@angular/core';
import { PwaService } from '../../services/pwa.service';
import { DeviceService } from '../../services/device.service';

@Component({
  selector: 'app-splash-screen',
  templateUrl: './splash-screen.component.html',
  styleUrls: ['./splash-screen.component.scss'],
  standalone: false
})
export class SplashScreenComponent implements OnInit {
  @Input() autoHideDelay = 800;
  @Output() enter = new EventEmitter<void>();

  isVisible = true;
  isHiding = false;
  private startY = 0;

  constructor(
    private pwaService: PwaService,
    private deviceService: DeviceService
  ) {}

  ngOnInit(): void {
    if (this.pwaService.checkStandaloneMode()) {
      setTimeout(() => {
        this.hide();
      }, this.autoHideDelay);
    }
  }

  hide(): void {
    if (this.isHiding) return;
    this.isHiding = true;

    setTimeout(() => {
      this.isVisible = false;
      this.enter.emit();
    }, 500);
  }

  onEnterClick(): void {
    this.hide();

    const device = this.pwaService.getDeviceType();
    if (device !== 'ios' && this.deviceService.isFullscreenSupported()) {
      this.deviceService.enterFullscreen().catch(() => {});
    }
  }

  onTouchStart(event: TouchEvent): void {
    this.startY = event.touches[0].clientY;
  }

  onTouchMove(event: TouchEvent): void {
    const deltaY = this.startY - event.touches[0].clientY;
    if (deltaY > 50) {
      this.hide();
    }
  }
}
