/**
 * 环境配置管理
 * 支持配置优先级和默认值处理
 * 需求: 4.2, 4.3, 5.1, 5.2, 5.3, 5.4, 5.5
 */

export interface AppConfig {
  apiProxyURL?: string;
  apiTimeout: number;
  nodeEnv: string;
}

/**
 * 获取应用配置
 * 配置优先级：环境变量 > 默认值
 */
export function getAppConfig(): AppConfig {
  // 默认配置
  const defaultConfig: AppConfig = {
    apiTimeout: 10000, // 10秒超时
    nodeEnv: 'development',
  };

  // 从环境变量读取配置
  const config: AppConfig = {
    apiProxyURL: import.meta.env.VITE_API_PROXY_URL || undefined,
    apiTimeout: parseInt(import.meta.env.VITE_API_TIMEOUT || '10000', 10),
    nodeEnv: import.meta.env.VITE_NODE_ENV || import.meta.env.MODE || 'development',
  };

  // 合并配置（环境变量覆盖默认值）
  return {
    ...defaultConfig,
    ...config,
  };
}

/**
 * 验证配置的有效性
 */
export function validateConfig(config: AppConfig): void {
  if (!config.apiProxyURL) {
    console.warn('⚠️ 未设置代理URL，将使用相对路径');
  }

  if (config.apiTimeout < 1000) {
    console.warn('⚠️ API超时时间过短，可能导致请求失败');
  }

  if (config.apiTimeout > 30000) {
    console.warn('⚠️ API超时时间过长，可能影响用户体验');
  }
}

// 导出全局配置实例
export const appConfig = getAppConfig();

// 验证配置
validateConfig(appConfig);