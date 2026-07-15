function loadMain({ isDev }) {
  jest.resetModules();

  const appHandlers = {};
  const windowHandlers = {};

  const mockWindow = {
    loadURL: jest.fn(),
    webContents: { openDevTools: jest.fn() },
    on: jest.fn((event, cb) => {
      windowHandlers[event] = cb;
    }),
  };

  const BrowserWindow = jest.fn(() => mockWindow);

  const app = {
    on: jest.fn((event, cb) => {
      appHandlers[event] = cb;
    }),
    quit: jest.fn(),
  };

  const processHandlers = {};
  const processOnSpy = jest
    .spyOn(process, 'on')
    .mockImplementation((event, cb) => {
      processHandlers[event] = cb;
      return process;
    });

  jest.doMock('electron', () => ({ app, BrowserWindow }));
  jest.doMock('electron-is-dev', () => isDev);

  require('../main');

  processOnSpy.mockRestore();

  return {
    app,
    appHandlers,
    windowHandlers,
    processHandlers,
    BrowserWindow,
    mockWindow,
  };
}

function withPlatform(platform, fn) {
  const descriptor = Object.getOwnPropertyDescriptor(process, 'platform');
  Object.defineProperty(process, 'platform', { value: platform });
  try {
    fn();
  } finally {
    Object.defineProperty(process, 'platform', descriptor);
  }
}

describe('main', () => {
  it('registers the core app lifecycle handlers', () => {
    const { app, appHandlers } = loadMain({ isDev: false });

    expect(app.on).toHaveBeenCalledWith('ready', expect.any(Function));
    expect(appHandlers).toHaveProperty('ready');
    expect(appHandlers).toHaveProperty('window-all-closed');
    expect(appHandlers).toHaveProperty('activate');
  });

  it('creates a 1200x800 window with secure webPreferences on ready', () => {
    const { appHandlers, BrowserWindow } = loadMain({ isDev: false });

    appHandlers.ready();

    expect(BrowserWindow).toHaveBeenCalledTimes(1);
    const options = BrowserWindow.mock.calls[0][0];
    expect(options.width).toBe(1200);
    expect(options.height).toBe(800);
    expect(options.webPreferences).toEqual(
      expect.objectContaining({
        nodeIntegration: false,
        contextIsolation: true,
        enableRemoteModule: false,
      })
    );
    expect(options.webPreferences.preload).toMatch(/preload\.js$/);
  });

  it('loads the external production URL and does not open devtools in production', () => {
    const { appHandlers, mockWindow } = loadMain({ isDev: false });

    appHandlers.ready();

    expect(mockWindow.loadURL).toHaveBeenCalledTimes(1);
    expect(mockWindow.loadURL.mock.calls[0][0]).toMatch(/^https:\/\//);
    expect(mockWindow.webContents.openDevTools).not.toHaveBeenCalled();
  });

  it('loads localhost and opens devtools in development', () => {
    const { appHandlers, mockWindow } = loadMain({ isDev: true });

    appHandlers.ready();

    expect(mockWindow.loadURL).toHaveBeenCalledWith('http://localhost:3000');
    expect(mockWindow.webContents.openDevTools).toHaveBeenCalledTimes(1);
  });

  it('quits the app when all windows close on non-darwin platforms', () => {
    const { app, appHandlers } = loadMain({ isDev: false });

    withPlatform('win32', () => appHandlers['window-all-closed']());

    expect(app.quit).toHaveBeenCalledTimes(1);
  });

  it('does not quit the app when all windows close on darwin', () => {
    const { app, appHandlers } = loadMain({ isDev: false });

    withPlatform('darwin', () => appHandlers['window-all-closed']());

    expect(app.quit).not.toHaveBeenCalled();
  });

  it('recreates a window on activate after the previous one is closed', () => {
    const { appHandlers, windowHandlers, BrowserWindow } = loadMain({
      isDev: false,
    });

    appHandlers.ready();
    expect(BrowserWindow).toHaveBeenCalledTimes(1);

    windowHandlers.closed();
    appHandlers.activate();

    expect(BrowserWindow).toHaveBeenCalledTimes(2);
  });

  it('logs uncaught exceptions instead of crashing', () => {
    const { processHandlers } = loadMain({ isDev: false });
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

    expect(processHandlers).toHaveProperty('uncaughtException');
    const error = new Error('boom');
    expect(() => processHandlers.uncaughtException(error)).not.toThrow();
    expect(consoleSpy).toHaveBeenCalledWith('Uncaught Exception:', error);

    consoleSpy.mockRestore();
  });
});
