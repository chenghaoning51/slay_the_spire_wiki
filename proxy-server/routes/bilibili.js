const express = require('express');
const axios = require('axios');
const config = require('../config');
const { ProxyError, ErrorTypes, asyncErrorHandler } = require('../middleware/errorHandler');
const { logProxyRequest, logProxyResponse } = require('../middleware/logger');

const router = express.Router();

// 创建axios实例用于转发请求
const bilibiliClient = axios.create({
  baseURL: 'https://api.bilibili.com',
  timeout: config.requestTimeout || 10000,
  headers: {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
    'Referer': 'https://www.bilibili.com/',
    'Accept': 'application/json, text/plain, */*',
    'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
    'Accept-Encoding': 'gzip, deflate, br'
  }
});

// 请求转发辅助函数
const forwardRequest = async (req, res, targetPath, transformParams = null) => {
  const startTime = Date.now();
  
  // 保持原始查询参数
  let params = { ...req.query };
  
  // 如果有参数转换函数，应用转换
  if (transformParams && typeof transformParams === 'function') {
    params = transformParams(params);
  }

  // 构建完整的目标URL
  const fullTargetUrl = `${config.bilibiliApiBase}${targetPath}`;

  // 记录代理请求开始
  logProxyRequest(req, fullTargetUrl, params);

  // 构建请求配置
  const requestConfig = {
    method: req.method.toLowerCase(),
    url: targetPath,
    params: params,
    headers: {
      ...bilibiliClient.defaults.headers,
      // 保持原始请求的某些头信息
      ...(req.headers['accept'] && { 'Accept': req.headers['accept'] }),
      ...(req.headers['accept-language'] && { 'Accept-Language': req.headers['accept-language'] })
    }
  };

  // 如果是POST请求，添加请求体
  if (req.method.toLowerCase() === 'post' && req.body) {
    requestConfig.data = req.body;
  }

  try {
    // 发送请求到B站API
    const response = await bilibiliClient.request(requestConfig);
    
    // 计算响应时间
    const responseTime = Date.now() - startTime;
    
    // 记录代理请求成功
    logProxyResponse(req, fullTargetUrl, response.status, responseTime);
    
    // 返回响应数据
    res.status(response.status).json(response.data);
  } catch (error) {
    // 计算响应时间
    const responseTime = Date.now() - startTime;
    
    // 记录代理请求失败
    logProxyResponse(req, fullTargetUrl, error.response?.status || 0, responseTime, error);
    
    // 让统一错误处理中间件处理错误
    throw error;
  }
};

// 路由1: 视频搜索API
// GET /api/bilibili/search?keyword=杀戮尖塔&page=1
router.get('/search', asyncErrorHandler(async (req, res) => {
  await forwardRequest(req, res, '/x/web-interface/search/type', (params) => ({
    ...params,
    search_type: 'video' // 确保搜索类型为视频
  }));
}));

// 路由2: UP主信息API  
// GET /api/bilibili/space?mid=123456
router.get('/space', asyncErrorHandler(async (req, res) => {
  await forwardRequest(req, res, '/x/space/acc/info');
}));

// 路由3: 视频详情API
// GET /api/bilibili/video?bvid=BV1xx411c7mD 或 ?aid=123456
router.get('/video', asyncErrorHandler(async (req, res) => {
  await forwardRequest(req, res, '/x/web-interface/view');
}));

// 路由4: 图片代理API
// GET /api/bilibili/image?url=https://i0.hdslb.com/bfs/archive/xxx.jpg
router.get('/image', asyncErrorHandler(async (req, res) => {
  const { url } = req.query;
  
  if (!url) {
    throw new ProxyError('缺少图片URL参数', 400, ErrorTypes.VALIDATION_ERROR);
  }
  
  // 验证URL是否来自B站域名
  const allowedDomains = [
    'i0.hdslb.com',
    'i1.hdslb.com', 
    'i2.hdslb.com',
    'static.hdslb.com'
  ];
  
  let imageUrl;
  try {
    imageUrl = new URL(url);
  } catch (error) {
    throw new ProxyError('无效的图片URL', 400, ErrorTypes.VALIDATION_ERROR);
  }
  
  if (!allowedDomains.includes(imageUrl.hostname)) {
    throw new ProxyError('不支持的图片域名', 400, ErrorTypes.VALIDATION_ERROR);
  }
  
  const startTime = Date.now();
  logProxyRequest(req, url);
  
  try {
    // 使用axios获取图片
    const response = await axios.get(url, {
      responseType: 'stream',
      timeout: config.requestTimeout || 10000,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
        'Referer': 'https://www.bilibili.com/'
      }
    });
    
    const responseTime = Date.now() - startTime;
    logProxyResponse(req, url, response.status, responseTime);
    
    // 设置响应头
    res.set({
      'Content-Type': response.headers['content-type'] || 'image/jpeg',
      'Cache-Control': 'public, max-age=3600', // 缓存1小时
      'Access-Control-Allow-Origin': '*'
    });
    
    // 流式传输图片数据
    response.data.pipe(res);
  } catch (error) {
    const responseTime = Date.now() - startTime;
    logProxyResponse(req, url, error.response?.status || 0, responseTime, error);
    throw error;
  }
}));
router.post('/search', asyncErrorHandler(async (req, res) => {
  await forwardRequest(req, res, '/x/web-interface/search/type', (params) => ({
    ...params,
    search_type: 'video'
  }));
}));

router.post('/space', asyncErrorHandler(async (req, res) => {
  await forwardRequest(req, res, '/x/space/acc/info');
}));

router.post('/video', asyncErrorHandler(async (req, res) => {
  await forwardRequest(req, res, '/x/web-interface/view');
}));

module.exports = router;