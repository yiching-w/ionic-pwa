// ===== 工具函數 =====
// 檢測是否以 standalone 模式運行（已安裝的 PWA）
function isStandalone() {
    return window.matchMedia('(display-mode: standalone)').matches ||
           window.navigator.standalone === true ||
           document.referrer.includes('android-app://');
}

// 檢測裝置類型
function getDeviceType() {
    const ua = navigator.userAgent;
    if (/iPhone|iPad|iPod/.test(ua)) return 'ios';
    if (/Android/.test(ua)) return 'android';
    return 'desktop';
}

// ===== 啟動畫面 =====
function hideSplashScreen() {
    const splash = document.getElementById('splash-screen');
    if (splash) {
        splash.classList.add('hide');
        setTimeout(() => {
            splash.style.display = 'none';
        }, 500);
    }
}

// 隱藏 URL bar（多種方法嘗試）
function hideUrlBar() {
    // 方法1: 設置足夠高度並滾動
    const originalHeight = document.body.style.minHeight;
    document.body.style.minHeight = (window.innerHeight + 200) + 'px';

    window.scrollTo(0, 0);
    setTimeout(() => {
        window.scrollTo(0, 1);
        // 恢復高度
        setTimeout(() => {
            document.body.style.minHeight = originalHeight || '100vh';
        }, 100);
    }, 50);
}

// 監聽用戶向上滑動來隱藏啟動畫面
function setupSwipeToEnter() {
    const splash = document.getElementById('splash-screen');
    if (!splash) return;

    let startY = 0;
    let moved = false;

    splash.addEventListener('touchstart', (e) => {
        startY = e.touches[0].clientY;
        moved = false;
    }, { passive: true });

    splash.addEventListener('touchmove', (e) => {
        const deltaY = startY - e.touches[0].clientY;
        // 向上滑動超過 50px
        if (deltaY > 50 && !moved) {
            moved = true;
            hideSplashScreen();
        }
    }, { passive: true });
}

// 點擊進入按鈕
function setupEnterButton() {
    const enterBtn = document.getElementById('enter-btn');
    if (!enterBtn) return;

    enterBtn.addEventListener('click', () => {
        // 隱藏啟動畫面
        hideSplashScreen();

        // 嘗試隱藏 URL bar
        hideUrlBar();

        // Android/桌面：嘗試進入全螢幕
        const device = getDeviceType();
        if (device !== 'ios') {
            const elem = document.documentElement;
            if (elem.requestFullscreen) {
                elem.requestFullscreen().catch(() => {});
            } else if (elem.webkitRequestFullscreen) {
                elem.webkitRequestFullscreen();
            }
        }
    });
}

// 如果已經是 standalone 模式，自動隱藏啟動畫面
window.addEventListener('load', () => {
    setupEnterButton();
    setupSwipeToEnter();

    // standalone 模式下自動進入（已安裝的 PWA）
    if (isStandalone()) {
        setTimeout(() => {
            hideSplashScreen();
        }, 800);
    }
});

// ===== 全螢幕功能 =====
function setupFullscreen() {
    const btn = document.getElementById('fullscreen-btn');
    if (!btn) return;

    // 檢查是否支援全螢幕
    const canFullscreen = document.documentElement.requestFullscreen ||
                          document.documentElement.webkitRequestFullscreen;

    if (!canFullscreen) {
        btn.style.display = 'none';
        return;
    }

    btn.addEventListener('click', toggleFullscreen);

    // 監聽全螢幕狀態變化
    document.addEventListener('fullscreenchange', updateFullscreenButton);
    document.addEventListener('webkitfullscreenchange', updateFullscreenButton);
}

function toggleFullscreen() {
    if (!document.fullscreenElement && !document.webkitFullscreenElement) {
        // 進入全螢幕
        const elem = document.documentElement;
        if (elem.requestFullscreen) {
            elem.requestFullscreen();
        } else if (elem.webkitRequestFullscreen) {
            elem.webkitRequestFullscreen();
        }
    } else {
        // 退出全螢幕
        if (document.exitFullscreen) {
            document.exitFullscreen();
        } else if (document.webkitExitFullscreen) {
            document.webkitExitFullscreen();
        }
    }
}

function updateFullscreenButton() {
    const btn = document.getElementById('fullscreen-btn');
    if (!btn) return;

    const isFullscreen = document.fullscreenElement || document.webkitFullscreenElement;
    btn.classList.toggle('is-fullscreen', !!isFullscreen);
    btn.textContent = isFullscreen ? '⛶' : '⛶';
    btn.title = isFullscreen ? '退出全螢幕' : '全螢幕';
}

// 初始化全螢幕功能
document.addEventListener('DOMContentLoaded', setupFullscreen);

// ===== PWA 安裝 =====
// PWA 安裝提示（提前定義）
let deferredPrompt = null;

window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    console.log('beforeinstallprompt 事件觸發');
});

// 顯示安裝引導
function showInstallGuide() {
    const device = getDeviceType();
    console.log('裝置類型:', device);
    console.log('是否 standalone:', isStandalone());

    // 桌面版不顯示引導，顯示 QR Code
    if (device === 'desktop') {
        generateQRCode();
        // 隱藏手機版 QR 區塊
        const qrSection = document.getElementById('qr-section');
        if (qrSection) qrSection.style.display = 'block';
        return;
    }

    // 手機版隱藏 QR Code 區塊
    const qrSection = document.getElementById('qr-section');
    if (qrSection) qrSection.style.display = 'none';

    // 已經是 standalone 模式，不顯示引導
    if (isStandalone()) {
        console.log('已是 standalone 模式，跳過引導');
        return;
    }

    console.log('顯示安裝引導...');

    // 創建安裝引導覆蓋層
    const overlay = document.createElement('div');
    overlay.id = 'install-guide-overlay';
    overlay.innerHTML = `
        <div class="install-guide">
            <div class="install-icon">📱</div>
            <h1>安裝 PWA 應用</h1>
            <p>將此應用加到主畫面，享受完整 APP 體驗</p>

            ${device === 'ios' ? `
                <div class="install-steps">
                    <div class="step">
                        <span class="step-num">1</span>
                        <span>點擊底部的 <strong>分享按鈕</strong></span>
                        <span class="step-icon">⬆️</span>
                    </div>
                    <div class="step">
                        <span class="step-num">2</span>
                        <span>往下滑動選擇 <strong>「加入主畫面」</strong></span>
                        <span class="step-icon">➕</span>
                    </div>
                    <div class="step">
                        <span class="step-num">3</span>
                        <span>點擊右上角 <strong>「新增」</strong></span>
                        <span class="step-icon">✓</span>
                    </div>
                </div>
                <div class="ios-share-hint">
                    <span class="share-arrow">↓</span>
                    <p>點擊下方 Safari 的分享按鈕開始</p>
                </div>
            ` : `
                <button id="install-pwa-btn" class="install-btn">
                    一鍵安裝應用程式
                </button>
                <p class="install-hint" id="install-hint" style="display:none; color:#888; font-size:0.85rem; margin-top:10px;">
                    或點擊右上角選單 ⋮ → 「安裝應用程式」
                </p>
            `}

            <button class="skip-btn" onclick="document.getElementById('install-guide-overlay').style.display='none'">
                先不要，繼續瀏覽
            </button>
        </div>
    `;

    document.body.appendChild(overlay);

    // Android: 設定安裝按鈕
    if (device === 'android') {
        const installBtn = document.getElementById('install-pwa-btn');
        const installHint = document.getElementById('install-hint');

        if (installBtn) {
            installBtn.addEventListener('click', async () => {
                if (deferredPrompt) {
                    // 有 prompt 事件，直接觸發安裝
                    deferredPrompt.prompt();
                    const { outcome } = await deferredPrompt.userChoice;
                    if (outcome === 'accepted') {
                        overlay.style.display = 'none';
                    }
                    deferredPrompt = null;
                } else {
                    // 沒有 prompt 事件，顯示手動安裝提示
                    alert('請點擊瀏覽器右上角選單 ⋮\\n然後選擇「安裝應用程式」或「加到主畫面」');
                }
            });
        }

        // 如果沒有 deferredPrompt，顯示備用提示
        if (!deferredPrompt && installHint) {
            installHint.style.display = 'block';
        }
    }
}

// 生成 QR Code（電腦版）
function generateQRCode() {
    const qrSection = document.getElementById('qr-section');
    const qrContainer = document.getElementById('qr-code');
    const qrUrlEl = document.getElementById('qr-url');
    const currentUrl = window.location.href;

    if (!qrSection) return;

    // 使用 QR Server API 生成 QR Code
    const qrSize = 200;
    const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=${qrSize}x${qrSize}&data=${encodeURIComponent(currentUrl)}`;

    const img = document.createElement('img');
    img.src = qrUrl;
    img.alt = 'QR Code';
    img.style.borderRadius = '8px';
    img.style.boxShadow = '0 2px 10px rgba(0,0,0,0.1)';

    qrContainer.appendChild(img);
    qrUrlEl.textContent = currentUrl;
}

// 頁面載入後顯示引導
window.addEventListener('load', () => {
    setTimeout(showInstallGuide, 500);
});

// 註冊 Service Worker
if ('serviceWorker' in navigator) {
    window.addEventListener('load', async () => {
        try {
            const registration = await navigator.serviceWorker.register('sw.js');
            console.log('Service Worker 註冊成功:', registration.scope);
            document.getElementById('status').textContent = 'PWA 已啟用';
        } catch (error) {
            console.log('Service Worker 註冊失敗:', error);
            document.getElementById('status').textContent = 'PWA 啟用失敗';
        }
    });
}

// PWA 安裝按鈕（頁面內的備用按鈕）
const installSection = document.getElementById('install-section');
const installBtn = document.getElementById('install-btn');

if (installBtn) {
    installBtn.addEventListener('click', async () => {
        if (!deferredPrompt) return;
        deferredPrompt.prompt();
        const { outcome } = await deferredPrompt.userChoice;
        console.log('安裝結果:', outcome);
        deferredPrompt = null;
        if (installSection) installSection.style.display = 'none';
    });
}

window.addEventListener('appinstalled', () => {
    console.log('PWA 已安裝');
    if (installSection) installSection.style.display = 'none';
    const overlay = document.getElementById('install-guide-overlay');
    if (overlay) overlay.style.display = 'none';
});

// 網路狀態檢測
function updateNetworkStatus() {
    const statusEl = document.getElementById('network-status');
    const indicatorEl = document.getElementById('network-indicator');

    if (navigator.onLine) {
        statusEl.textContent = '已連線';
        indicatorEl.className = 'indicator online';
    } else {
        statusEl.textContent = '離線中';
        indicatorEl.className = 'indicator offline';
    }
}

window.addEventListener('online', updateNetworkStatus);
window.addEventListener('offline', updateNetworkStatus);
updateNetworkStatus();

// 地理位置
document.getElementById('geo-btn').addEventListener('click', () => {
    const resultEl = document.getElementById('geo-result');

    if (!('geolocation' in navigator)) {
        resultEl.textContent = '您的裝置不支援地理位置功能';
        return;
    }

    resultEl.textContent = '取得中...';

    navigator.geolocation.getCurrentPosition(
        (position) => {
            const { latitude, longitude, accuracy } = position.coords;
            resultEl.innerHTML = `
                緯度: ${latitude.toFixed(6)}<br>
                經度: ${longitude.toFixed(6)}<br>
                精確度: ${accuracy.toFixed(0)} 公尺
            `;
        },
        (error) => {
            resultEl.textContent = `錯誤: ${error.message}`;
        },
        { enableHighAccuracy: true }
    );
});

// 相機存取
const cameraBtn = document.getElementById('camera-btn');
const captureBtn = document.getElementById('capture-btn');
const video = document.getElementById('camera-video');
const canvas = document.getElementById('photo-canvas');
const photoResult = document.getElementById('photo-result');
let stream = null;

cameraBtn.addEventListener('click', async () => {
    try {
        if (stream) {
            stream.getTracks().forEach(track => track.stop());
            video.style.display = 'none';
            captureBtn.style.display = 'none';
            cameraBtn.textContent = '開啟相機';
            stream = null;
            return;
        }

        stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: 'environment' },
            audio: false
        });
        video.srcObject = stream;
        video.style.display = 'block';
        captureBtn.style.display = 'inline-block';
        cameraBtn.textContent = '關閉相機';
    } catch (error) {
        alert('無法存取相機: ' + error.message);
    }
});

captureBtn.addEventListener('click', () => {
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d').drawImage(video, 0, 0);
    photoResult.src = canvas.toDataURL('image/jpeg');
    photoResult.style.display = 'block';
});

// 震動功能
document.getElementById('vibrate-btn').addEventListener('click', () => {
    if ('vibrate' in navigator) {
        navigator.vibrate(200);
    } else {
        alert('您的裝置不支援震動功能');
    }
});

document.getElementById('vibrate-pattern-btn').addEventListener('click', () => {
    if ('vibrate' in navigator) {
        navigator.vibrate([100, 50, 100, 50, 200]);
    } else {
        alert('您的裝置不支援震動功能');
    }
});

// 通知功能
const notifyBtn = document.getElementById('notify-btn');
const notifyStatus = document.getElementById('notify-status');

async function requestNotificationPermission() {
    if (!('Notification' in window)) {
        notifyStatus.textContent = '您的瀏覽器不支援通知功能';
        return false;
    }

    if (Notification.permission === 'granted') {
        return true;
    }

    if (Notification.permission !== 'denied') {
        const permission = await Notification.requestPermission();
        return permission === 'granted';
    }

    return false;
}

notifyBtn.addEventListener('click', async () => {
    const hasPermission = await requestNotificationPermission();

    if (hasPermission) {
        notifyStatus.textContent = '已啟用';
        new Notification('PWA 測試通知', {
            body: '這是一則來自 PWA 的通知！',
            icon: 'icons/icon-192.png',
            badge: 'icons/icon-192.png',
            vibrate: [200, 100, 200]
        });
    } else {
        notifyStatus.textContent = '通知權限被拒絕';
    }
});

// 更新通知狀態顯示
if ('Notification' in window) {
    notifyStatus.textContent = `狀態: ${Notification.permission}`;
}

// 裝置方向
const orientationBtn = document.getElementById('orientation-btn');
let orientationEnabled = false;

orientationBtn.addEventListener('click', async () => {
    if (orientationEnabled) {
        window.removeEventListener('deviceorientation', handleOrientation);
        orientationEnabled = false;
        orientationBtn.textContent = '啟用感測器';
        return;
    }

    // iOS 13+ 需要請求權限
    if (typeof DeviceOrientationEvent !== 'undefined' &&
        typeof DeviceOrientationEvent.requestPermission === 'function') {
        try {
            const permission = await DeviceOrientationEvent.requestPermission();
            if (permission !== 'granted') {
                alert('需要裝置方向權限');
                return;
            }
        } catch (error) {
            alert('無法取得權限: ' + error.message);
            return;
        }
    }

    window.addEventListener('deviceorientation', handleOrientation);
    orientationEnabled = true;
    orientationBtn.textContent = '停用感測器';
});

function handleOrientation(event) {
    document.getElementById('alpha').textContent = event.alpha?.toFixed(1) || '-';
    document.getElementById('beta').textContent = event.beta?.toFixed(1) || '-';
    document.getElementById('gamma').textContent = event.gamma?.toFixed(1) || '-';
}

// 電池狀態
if ('getBattery' in navigator) {
    navigator.getBattery().then(battery => {
        function updateBatteryInfo() {
            document.getElementById('battery-level').textContent =
                Math.round(battery.level * 100) + '%';
            document.getElementById('battery-charging').textContent =
                battery.charging ? '是' : '否';
        }

        updateBatteryInfo();
        battery.addEventListener('levelchange', updateBatteryInfo);
        battery.addEventListener('chargingchange', updateBatteryInfo);
    });
} else {
    document.getElementById('battery-info').innerHTML = '<p>您的瀏覽器不支援電池 API</p>';
}

// 本地儲存
const storageInput = document.getElementById('storage-input');
const storageResult = document.getElementById('storage-result');

document.getElementById('storage-save-btn').addEventListener('click', () => {
    const value = storageInput.value;
    if (value) {
        localStorage.setItem('pwa-demo-data', value);
        storageResult.textContent = `已儲存: ${value}`;
    }
});

document.getElementById('storage-load-btn').addEventListener('click', () => {
    const value = localStorage.getItem('pwa-demo-data');
    storageResult.textContent = value ? `儲存的內容: ${value}` : '無儲存資料';
});

// 載入時顯示已儲存的資料
const savedData = localStorage.getItem('pwa-demo-data');
if (savedData) {
    storageResult.textContent = `儲存的內容: ${savedData}`;
}

// 分享功能
document.getElementById('share-btn').addEventListener('click', async () => {
    if (!navigator.share) {
        alert('您的瀏覽器不支援分享功能');
        return;
    }

    try {
        await navigator.share({
            title: 'PWA 功能測試',
            text: '來試試這個 PWA 功能測試應用！',
            url: window.location.href
        });
    } catch (error) {
        if (error.name !== 'AbortError') {
            console.log('分享失敗:', error);
        }
    }
});
