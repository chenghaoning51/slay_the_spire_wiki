/**
 * 监控仪表板
 * 提供实时监控数据的Web界面
 * 需求: 6.4, 8.4
 */

const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const path = require('path');
const fs = require('fs');
const axios = require('axios');
const config = require('../config');

class MonitoringDashboard {
  constructor(port = 3002) {
    this.port = port;
    this.app = express();
    this.server = http.createServer(this.app);
    this.io = socketIo(this.server, {
      cors: {
        origin: "*",
        methods: ["GET", "POST"]
      }
    });
    
    this.metrics = {
      realtime: {
        requests: 0,
        errors: 0,
        responseTime: 0,
        activeConnections: 0
      },
      history: {
        requests: [],
        errors: [],
        responseTime: [],
        memory: [],
        cpu: []
      }
    };
    
    this.setupRoutes();
    this.setupSocketHandlers();
    this.startDataCollection();
  }

  /**
   * 设置路由
   */
  setupRoutes() {
    // 静态文件服务
    this.app.use(express.static(path.join(__dirname, 'public')));
    
    // API路由
    this.app.get('/api/status', (req, res) => {
      res.json(this.getSystemStatus());
    });
    
    this.app.get('/api/metrics', (req, res) => {
      res.json(this.metrics);
    });
    
    this.app.get('/api/health-check', async (req, res) => {
      try {
        const healthData = await this.performHealthCheck();
        res.json(healthData);
      } catch (error) {
        res.status(500).json({ error: error.message });
      }
    });
    
    this.app.get('/api/logs/:type', (req, res) => {
      const { type } = req.params;
      const limit = parseInt(req.query.limit) || 100;
      
      try {
        const logs = this.getRecentLogs(type, limit);
        res.json(logs);
      } catch (error) {
        res.status(500).json({ error: error.message });
      }
    });
    
    // 主页
    this.app.get('/', (req, res) => {
      res.sendFile(path.join(__dirname, 'public', 'index.html'));
    });
  }

  /**
   * 设置Socket.IO处理器
   */
  setupSocketHandlers() {
    this.io.on('connection', (socket) => {
      console.log(`📱 监控客户端连接: ${socket.id}`);
      this.metrics.realtime.activeConnections++;
      
      // 发送初始数据
      socket.emit('initial-data', {
        status: this.getSystemStatus(),
        metrics: this.metrics
      });
      
      // 处理客户端请求
      socket.on('request-health-check', async () => {
        try {
          const healthData = await this.performHealthCheck();
          socket.emit('health-check-result', healthData);
        } catch (error) {
          socket.emit('health-check-error', { error: error.message });
        }
      });
      
      socket.on('request-logs', (type, limit = 50) => {
        try {
          const logs = this.getRecentLogs(type, limit);
          socket.emit('logs-data', { type, logs });
        } catch (error) {
          socket.emit('logs-error', { type, error: error.message });
        }
      });
      
      socket.on('disconnect', () => {
        console.log(`📱 监控客户端断开: ${socket.id}`);
        this.metrics.realtime.activeConnections--;
      });
    });
  }

  /**
   * 启动数据收集
   */
  startDataCollection() {
    // 每5秒收集一次实时数据
    setInterval(() => {
      this.collectRealtimeMetrics();
    }, 5000);
    
    // 每30秒收集一次历史数据
    setInterval(() => {
      this.collectHistoricalMetrics();
    }, 30000);
    
    // 每分钟广播数据更新
    setInterval(() => {
      this.broadcastMetricsUpdate();
    }, 60000);
  }

  /**
   * 收集实时指标
   */
  async collectRealtimeMetrics() {
    try {
      // 获取代理服务器健康状态
      const healthResponse = await axios.get(`http://localhost:${config.port}/health`, {
        timeout: 5000
      });
      
      const healthData = healthResponse.data;
      
      // 更新实时指标
      this.metrics.realtime = {
        ...this.metrics.realtime,
        memory: healthData.memoryUsage,
        uptime: healthData.uptime,
        bilibiliApiStatus: healthData.bilibiliApiStatus.status,
        lastUpdate: new Date().toISOString()
      };
      
    } catch (error) {
      console.error('收集实时指标失败:', error.message);
      this.metrics.realtime.lastError = error.message;
    }
  }

  /**
   * 收集历史指标
   */
  collectHistoricalMetrics() {
    const timestamp = Date.now();
    const maxHistoryLength = 288; // 24小时的数据点 (每5分钟一个点)
    
    // 添加新的数据点
    this.metrics.history.memory.push({
      timestamp,
      value: this.metrics.realtime.memory?.usagePercentage || 0
    });
    
    this.metrics.history.requests.push({
      timestamp,
      value: this.metrics.realtime.requests
    });
    
    this.metrics.history.errors.push({
      timestamp,
      value: this.metrics.realtime.errors
    });
    
    // 限制历史数据长度
    Object.keys(this.metrics.history).forEach(key => {
      if (this.metrics.history[key].length > maxHistoryLength) {
        this.metrics.history[key] = this.metrics.history[key].slice(-maxHistoryLength);
      }
    });
  }

  /**
   * 广播指标更新
   */
  broadcastMetricsUpdate() {
    this.io.emit('metrics-update', {
      realtime: this.metrics.realtime,
      timestamp: new Date().toISOString()
    });
  }

  /**
   * 执行健康检查
   */
  async performHealthCheck() {
    const endpoints = [
      '/health',
      '/health/simple',
      '/health/ready',
      '/health/live'
    ];
    
    const results = [];
    
    for (const endpoint of endpoints) {
      const startTime = Date.now();
      try {
        const response = await axios.get(`http://localhost:${config.port}${endpoint}`, {
          timeout: 5000
        });
        
        const responseTime = Date.now() - startTime;
        
        results.push({
          endpoint,
          status: 'healthy',
          statusCode: response.status,
          responseTime,
          data: response.data
        });
      } catch (error) {
        const responseTime = Date.now() - startTime;
        
        results.push({
          endpoint,
          status: 'unhealthy',
          statusCode: error.response?.status || 0,
          responseTime,
          error: error.message
        });
      }
    }
    
    return {
      timestamp: new Date().toISOString(),
      overall: results.every(r => r.status === 'healthy') ? 'healthy' : 'unhealthy',
      endpoints: results
    };
  }

  /**
   * 获取系统状态
   */
  getSystemStatus() {
    return {
      timestamp: new Date().toISOString(),
      dashboard: {
        uptime: process.uptime(),
        memory: process.memoryUsage(),
        activeConnections: this.metrics.realtime.activeConnections
      },
      proxy: {
        url: `http://localhost:${config.port}`,
        environment: config.nodeEnv
      }
    };
  }

  /**
   * 获取最近的日志
   */
  getRecentLogs(type, limit = 100) {
    const logFile = path.join(__dirname, '../logs', `monitoring-${type}.log`);
    
    if (!fs.existsSync(logFile)) {
      return [];
    }
    
    const content = fs.readFileSync(logFile, 'utf8');
    const lines = content.trim().split('\n').filter(line => line.trim());
    
    // 获取最近的日志条目
    const recentLines = lines.slice(-limit);
    
    return recentLines.map(line => {
      try {
        return JSON.parse(line);
      } catch (error) {
        return { raw: line, parseError: true };
      }
    });
  }

  /**
   * 启动仪表板服务器
   */
  start() {
    this.server.listen(this.port, () => {
      console.log(`📊 监控仪表板启动成功`);
      console.log(`   - URL: http://localhost:${this.port}`);
      console.log(`   - 监控目标: http://localhost:${config.port}`);
    });
    
    // 优雅关闭
    process.on('SIGTERM', () => this.stop());
    process.on('SIGINT', () => this.stop());
  }

  /**
   * 停止仪表板服务器
   */
  stop() {
    console.log('🛑 停止监控仪表板...');
    
    this.server.close(() => {
      console.log('✅ 监控仪表板已停止');
      process.exit(0);
    });
  }
}

// 导出仪表板类
module.exports = MonitoringDashboard;

// 如果直接运行此文件，启动仪表板
if (require.main === module) {
  const dashboard = new MonitoringDashboard();
  dashboard.start();
}