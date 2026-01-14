// Jest测试环境设置
process.env.NODE_ENV = 'test';
process.env.PORT = '0'; // 使用随机端口进行测试
process.env.LOG_LEVEL = 'error'; // 减少测试时的日志输出

// 全局测试超时设置
jest.setTimeout(10000);

// 测试前清理
beforeEach(() => {
  // 清理环境变量或其他全局状态
});

// 测试后清理
afterEach(() => {
  // 清理测试数据
});