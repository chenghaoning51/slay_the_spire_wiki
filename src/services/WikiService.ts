/**
 * WikiService - 处理灰机Wiki查询相关逻辑
 * 需求: 1.1, 1.4
 */

const WIKI_BASE_URL = 'https://sts.huijiwiki.com/wiki';

export class WikiService {
  /**
   * 搜索Wiki并返回URL
   * @param query - 搜索关键词
   * @returns Wiki页面URL
   */
  searchWiki(query: string): string {
    return this.getWikiUrl(query);
  }

  /**
   * 获取格式化的Wiki URL
   * @param content - Wiki页面内容/关键词
   * @returns 格式化的Wiki URL
   */
  getWikiUrl(content: string): string {
    // 对内容进行URL编码以处理中文和特殊字符
    const encodedContent = encodeURIComponent(content);
    return `${WIKI_BASE_URL}/${encodedContent}`;
  }
}

// 导出单例实例
export const wikiService = new WikiService();
