const config = require('../config');

describe('Configuration Management', () => {
  test('should load default configuration values', () => {
    expect(config.port).toBeDefined();
    expect(config.nodeEnv).toBeDefined();
    expect(config.corsOrigins).toBeInstanceOf(Array);
    expect(config.bilibiliApiBase).toBeDefined();
    expect(config.requestTimeout).toBeDefined();
  });
  
  test('should have valid default values', () => {
    // In test environment, port can be 0 (random port)
    expect(config.port).toBeGreaterThanOrEqual(0);
    expect(config.port).toBeLessThanOrEqual(65535);
    expect(config.bilibiliApiBase).toMatch(/^https?:\/\//);
    expect(config.requestTimeout).toBeGreaterThanOrEqual(1000);
    expect(config.corsOrigins.length).toBeGreaterThan(0);
  });
  
  test('should parse CORS origins correctly', () => {
    expect(config.corsOrigins).toContain('http://localhost:5173');
  });
});