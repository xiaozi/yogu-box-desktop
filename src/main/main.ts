declare const MAIN_WINDOW_VITE_DEV_SERVER_URL: string;
declare const MAIN_WINDOW_VITE_NAME: string;

import 'dotenv/config';
import { app, BrowserWindow, protocol, net, nativeTheme } from 'electron';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import started from 'electron-squirrel-startup';
import { dbManager } from './database';
import { registerIpcHandlers } from './ipc-handlers';

import { fileImportService } from './services/file-import.service';

// Handle creating/removing shortcuts on Windows when installing/uninstalling.
if (started) {
  app.quit();
}

// Register custom protocol for serving local files
protocol.registerSchemesAsPrivileged([
  {
    scheme: 'asset',
    privileges: {
      secure: true,
      supportFetchAPI: true,
      bypassCSP: true,
      corsEnabled: true,
    },
  },
]);

// 保存主窗口引用，以便从其他地方访问
let mainWindow: BrowserWindow | null = null;

// 获取窗口引用的函数
export const getMainWindow = () => mainWindow;

const createWindow = () => {
  // 根据系统主题决定 symbolColor
  const getSymbolColor = () => {
    return nativeTheme.shouldUseDarkColors ? 'white' : 'black';
  };

  // Determine icon path based on platform
  const iconPath = process.platform === 'win32'
    ? path.join(__dirname, '../../assets/icons/icon.ico')
    : path.join(__dirname, '../../assets/icons/icon.png');

  // Create the browser window.
  mainWindow = new BrowserWindow({
    width: 1050,
    height: 680,
    minWidth: 800,
    minHeight: 600,
    show: false,
    titleBarStyle: 'hidden',
    trafficLightPosition: { x: 12, y: 12 },
    titleBarOverlay: {
      color: 'rgba(0,0,0,0)',
      height: 40,
      symbolColor: getSymbolColor()
    },
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
    },
    icon: iconPath,
  });

  if (process.platform === 'darwin' && app.dock) {
    app.dock.setIcon(iconPath);
  }

  // 监听系统主题变化，动态更新 symbolColor
  nativeTheme.on('updated', () => {
    if (mainWindow) {
      if (typeof mainWindow.setTitleBarOverlay === 'function') {
        mainWindow.setTitleBarOverlay({
          color: 'rgba(0,0,0,0)',
          height: 40,
          symbolColor: getSymbolColor()
        });
      }
    }
  });

  // and load the index.html of the app.
  if (MAIN_WINDOW_VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(MAIN_WINDOW_VITE_DEV_SERVER_URL);
  } else {
    mainWindow.loadFile(path.join(__dirname, `../renderer/${MAIN_WINDOW_VITE_NAME}/index.html`));
  }

  mainWindow.once('ready-to-show', () => {
    if (mainWindow) {
      mainWindow.show();
    }
  });

  // Open the DevTools.
  mainWindow.webContents.openDevTools();
};

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
// Some APIs can only be used after this event occurs.
app.on('ready', () => {
  // Register protocol handler for serving local files
  protocol.handle('asset', (request) => {
    // Extract the file path from the URL (asset://path/to/file)
    const url = request.url.slice('asset://'.length);
    // Decode URI component to handle special characters
    let filePath = decodeURIComponent(url);
    // On Windows, convert forward slashes back to backslashes for native path format
    if (process.platform === 'win32') {
      filePath = filePath.replace(/\//g, '\\');
    }
    // Convert to proper file URL format (handles Windows paths correctly)
    // Windows: file:///C:/Users/... , Unix: file:///path/to/file
    const fileUrl = pathToFileURL(filePath).href;
    return net.fetch(fileUrl);
  });

  // 初始化数据库
  dbManager.initialize();

  // 注册 IPC 处理器
  registerIpcHandlers();

  // 启动后台任务：处理未完成的 AI 任务
  fileImportService.processPendingAssets();

  // 创建窗口
  createWindow();
});

// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  // On OS X it's common to re-create a window in the app when the
  // dock icon is clicked and there are no other windows open.
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

// In this file you can include the rest of your app's specific main process
// code. You can also put them in separate files and import them here.
