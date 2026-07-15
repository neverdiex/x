const mockExposeInMainWorld = jest.fn();

jest.mock('electron', () => ({
  contextBridge: {
    exposeInMainWorld: (...args) => mockExposeInMainWorld(...args),
  },
}));

describe('preload', () => {
  beforeEach(() => {
    jest.resetModules();
    mockExposeInMainWorld.mockClear();
  });

  it('exposes an "electronAPI" object on the main world', () => {
    require('../preload');

    expect(mockExposeInMainWorld).toHaveBeenCalledTimes(1);
    const [key, api] = mockExposeInMainWorld.mock.calls[0];
    expect(key).toBe('electronAPI');
    expect(Object.keys(api).sort()).toEqual([
      'chromeVersion',
      'electronVersion',
      'nodeVersion',
      'platform',
    ]);
    expect(api.chromeVersion).toBe(process.versions.chrome);
    expect(api.electronVersion).toBe(process.versions.electron);
  });

  it('reports the current process platform and node version', () => {
    require('../preload');

    const [, api] = mockExposeInMainWorld.mock.calls[0];
    expect(api.platform).toBe(process.platform);
    expect(api.nodeVersion).toBe(process.versions.node);
  });
});
