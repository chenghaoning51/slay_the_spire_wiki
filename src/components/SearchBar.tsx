import React, { useState } from 'react';
import { Input, Button } from 'antd';
import { SearchOutlined } from '@ant-design/icons';
import './SearchBar.css';

interface SearchBarProps {
  onSearch: (query: string) => void;
  placeholder?: string;
}

/**
 * SearchBar组件
 * 提供搜索输入和提交功能，验证输入不为空白字符串
 * 使用React.memo优化渲染性能
 */
export const SearchBar: React.FC<SearchBarProps> = React.memo(({ 
  onSearch, 
  placeholder = '搜索卡牌、遗物、药水、敌人...' 
}) => {
  const [query, setQuery] = useState('');

  const handleSubmit = () => {
    // 验证输入：拒绝空白字符串
    const trimmedQuery = query.trim();
    if (trimmedQuery === '') {
      return; // 保持当前状态，不提交
    }
    
    onSearch(trimmedQuery);
  };

  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleSubmit();
    }
  };

  return (
    <div className="search-bar">
      <Input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyPress={handleKeyPress}
        placeholder={placeholder}
        prefix={<SearchOutlined />}
        size="large"
        className="search-input"
      />
      <Button
        type="primary"
        size="large"
        icon={<SearchOutlined />}
        onClick={handleSubmit}
        className="search-button"
      >
        搜索
      </Button>
    </div>
  );
});
