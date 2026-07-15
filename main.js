const { app, BrowserWindow } = require('electron');
const path = require('path');
const isDev = require('electron-is-dev');

let mainWindow;

const URL = 'https://win-equtypotfnos1116lbpfm.extdaxeqt.lbkexchange.lbanktrade.com';

function loadTargetURL(targetURL) {
  // loadURL returns a promise that rejects on load failure (e.g. no network).
  // Without handling it the rejection is silently swallowed.
  return mainWindow.loadURL(targetURL).catch((error) => {
    console.error(`Failed to load URL "${targetURL}":`, error);
  });
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
      enableRemoteModule: false
    },
    icon: path.join(__dirname, 'assets/icon.png')
  });

  // Surface load failures instead of leaving a blank window with no explanation.
  mainWindow.webContents.on('did-fail-load', (event, errorCode, errorDescription, validatedURL) => {
    // errorCode -3 is an aborted load (e.g. a redirect), which is not a real failure.
    if (errorCode === -3) {
      return;
    }
    console.error(`Failed to load "${validatedURL}" (code ${errorCode}): ${errorDescription}`);
  });

  // Detect renderer crashes rather than letting the window silently freeze.
  mainWindow.webContents.on('render-process-gone', (event, details) => {
    console.error('Renderer process gone:', details.reason, details.exitCode);
  });

  // Load the URL
  if (isDev) {
    // In development, load from localhost
    loadTargetURL('http://localhost:3000');
    mainWindow.webContents.openDevTools();
  } else {
    // In production, load the external URL
    loadTargetURL(URL);
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady()
  .then(createWindow)
  .catch((error) => {
    console.error('Failed to initialize application:', error);
    app.quit();
  });

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (mainWindow === null) {
    createWindow();
  }
});

// Handle any uncaught exceptions
process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error);
});

// Handle unhandled promise rejections, which would otherwise be swallowed.
process.on('unhandledRejection', (reason) => {
  console.error('Unhandled Rejection:', reason);
});
