/**
 * 插件加载器 - 支持动态Bundle加载和插件管理
 * @author SwiftUI Module Team
 * @version 1.0.0
 */

import { NativeModules, DeviceEventEmitter } from 'react-native';

// 插件状态枚举
export const PluginStatus = {
  UNLOADED: 'unloaded',
  LOADING: 'loading', 
  LOADED: 'loaded',
  ERROR: 'error',
  UNLOADING: 'unloading'
};

// 插件类型枚举
export const PluginType = {
  SCREEN: 'screen',
  COMPONENT: 'component',
  SERVICE: 'service',
  UTILITY: 'utility'
};

/**
 * 插件管理器类
 */
class PluginManager {
  constructor() {
    this.plugins = new Map(); // 已注册插件
    this.loadedBundles = new Map(); // 已加载Bundle
    this.listeners = new Map(); // 事件监听器
    this.config = {
      baseUrl: '', // Bundle基础URL
      timeout: 30000, // 加载超时时间
      retryCount: 3, // 重试次数
      enableCache: true, // 启用缓存
      enableHotReload: __DEV__, // 开发模式启用热重载
    };
    
    this._initializeEventListeners();
  }

  /**
   * 初始化事件监听器
   */
  _initializeEventListeners() {
    // 监听插件状态变化
    DeviceEventEmitter.addListener('PluginStatusChanged', (event) => {
      this._handlePluginStatusChange(event);
    });
    
    // 监听Bundle加载事件
    DeviceEventEmitter.addListener('BundleLoaded', (event) => {
      this._handleBundleLoaded(event);
    });
  }

  /**
   * 配置插件管理器
   * @param {Object} config 配置选项
   */
  configure(config) {
    this.config = { ...this.config, ...config };
  }

  /**
   * 注册插件
   * @param {Object} pluginInfo 插件信息
   */
  registerPlugin(pluginInfo) {
    const {
      id,
      name,
      version,
      type,
      bundleUrl,
      dependencies = [],
      metadata = {}
    } = pluginInfo;

    if (!id || !name || !type) {
      throw new Error('插件注册失败：缺少必要信息 (id, name, type)');
    }

    const plugin = {
      id,
      name,
      version: version || '1.0.0',
      type,
      bundleUrl,
      dependencies,
      metadata,
      status: PluginStatus.UNLOADED,
      loadTime: null,
      instance: null,
      error: null
    };

    this.plugins.set(id, plugin);
    this._emitEvent('pluginRegistered', { plugin });
    
    console.log(`[PluginManager] 插件已注册: ${name} (${id})`);
  }

  /**
   * 加载插件
   * @param {string} pluginId 插件ID
   * @param {Object} options 加载选项
   * @returns {Promise<Object>} 插件实例
   */
  async loadPlugin(pluginId, options = {}) {
    const plugin = this.plugins.get(pluginId);
    if (!plugin) {
      throw new Error(`插件不存在: ${pluginId}`);
    }

    if (plugin.status === PluginStatus.LOADED) {
      return plugin.instance;
    }

    if (plugin.status === PluginStatus.LOADING) {
      // 等待加载完成
      return this._waitForPluginLoad(pluginId);
    }

    try {
      plugin.status = PluginStatus.LOADING;
      this._emitEvent('pluginStatusChanged', { pluginId, status: plugin.status });

      // 加载依赖插件
      await this._loadDependencies(plugin.dependencies);

      // 加载Bundle
      const bundleModule = await this._loadBundle(plugin.bundleUrl, options);
      
      // 创建插件实例
      plugin.instance = await this._createPluginInstance(plugin, bundleModule);
      plugin.status = PluginStatus.LOADED;
      plugin.loadTime = Date.now();
      plugin.error = null;

      this._emitEvent('pluginLoaded', { plugin });
      console.log(`[PluginManager] 插件加载成功: ${plugin.name}`);
      
      return plugin.instance;
    } catch (error) {
      plugin.status = PluginStatus.ERROR;
      plugin.error = error.message;
      this._emitEvent('pluginError', { pluginId, error });
      
      console.error(`[PluginManager] 插件加载失败: ${plugin.name}`, error);
      throw error;
    }
  }

  /**
   * 卸载插件
   * @param {string} pluginId 插件ID
   */
  async unloadPlugin(pluginId) {
    const plugin = this.plugins.get(pluginId);
    if (!plugin || plugin.status !== PluginStatus.LOADED) {
      return;
    }

    try {
      plugin.status = PluginStatus.UNLOADING;
      this._emitEvent('pluginStatusChanged', { pluginId, status: plugin.status });

      // 调用插件卸载方法
      if (plugin.instance && typeof plugin.instance.unload === 'function') {
        await plugin.instance.unload();
      }

      plugin.instance = null;
      plugin.status = PluginStatus.UNLOADED;
      plugin.loadTime = null;
      
      this._emitEvent('pluginUnloaded', { plugin });
      console.log(`[PluginManager] 插件已卸载: ${plugin.name}`);
    } catch (error) {
      console.error(`[PluginManager] 插件卸载失败: ${plugin.name}`, error);
      throw error;
    }
  }

  /**
   * 获取插件信息
   * @param {string} pluginId 插件ID
   * @returns {Object|null} 插件信息
   */
  getPlugin(pluginId) {
    return this.plugins.get(pluginId) || null;
  }

  /**
   * 获取所有插件
   * @param {string} type 插件类型过滤
   * @returns {Array} 插件列表
   */
  getAllPlugins(type = null) {
    const plugins = Array.from(this.plugins.values());
    return type ? plugins.filter(p => p.type === type) : plugins;
  }

  /**
   * 检查插件是否已加载
   * @param {string} pluginId 插件ID
   * @returns {boolean} 是否已加载
   */
  isPluginLoaded(pluginId) {
    const plugin = this.plugins.get(pluginId);
    return plugin && plugin.status === PluginStatus.LOADED;
  }

  /**
   * 加载Bundle
   * @param {string} bundleUrl Bundle URL
   * @param {Object} options 加载选项
   * @returns {Promise<Object>} Bundle模块
   */
  async _loadBundle(bundleUrl, options = {}) {
    if (!bundleUrl) {
      throw new Error('Bundle URL不能为空');
    }

    // 检查缓存
    if (this.config.enableCache && this.loadedBundles.has(bundleUrl)) {
      return this.loadedBundles.get(bundleUrl);
    }

    const startTime = Date.now();
    let retryCount = 0;
    const maxRetries = options.retryCount || this.config.retryCount;

    while (retryCount <= maxRetries) {
      try {
        console.log(`[PluginManager] 加载Bundle: ${bundleUrl} (尝试 ${retryCount + 1}/${maxRetries + 1})`);
        
        // 模拟Bundle加载 - 实际项目中需要实现真实的动态加载
        const bundleModule = await this._fetchBundle(bundleUrl, options);
        
        // 缓存Bundle
        if (this.config.enableCache) {
          this.loadedBundles.set(bundleUrl, bundleModule);
        }
        
        const loadTime = Date.now() - startTime;
        console.log(`[PluginManager] Bundle加载成功: ${bundleUrl} (耗时: ${loadTime}ms)`);
        
        return bundleModule;
      } catch (error) {
        retryCount++;
        if (retryCount > maxRetries) {
          throw new Error(`Bundle加载失败: ${bundleUrl} - ${error.message}`);
        }
        
        // 等待后重试
        await new Promise(resolve => setTimeout(resolve, 1000 * retryCount));
      }
    }
  }

  /**
   * 获取Bundle内容
   * @param {string} bundleUrl Bundle URL
   * @param {Object} options 选项
   * @returns {Promise<Object>} Bundle模块
   */
  async _fetchBundle(bundleUrl, options) {
    // 在实际项目中，这里需要实现真实的Bundle加载逻辑
    // 可以通过网络请求、本地文件系统或React Native的Bundle加载API
    
    // 模拟异步加载
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        // 模拟Bundle内容
        const mockBundle = {
          default: class MockPlugin {
            constructor(config) {
              this.config = config;
              this.name = 'MockPlugin';
            }
            
            async initialize() {
              console.log(`[${this.name}] 插件初始化`);
            }
            
            async unload() {
              console.log(`[${this.name}] 插件卸载`);
            }
          }
        };
        
        resolve(mockBundle);
      }, Math.random() * 1000 + 500); // 模拟网络延迟
    });
  }

  /**
   * 创建插件实例
   * @param {Object} plugin 插件信息
   * @param {Object} bundleModule Bundle模块
   * @returns {Promise<Object>} 插件实例
   */
  async _createPluginInstance(plugin, bundleModule) {
    const PluginClass = bundleModule.default || bundleModule;
    
    if (typeof PluginClass !== 'function') {
      throw new Error(`无效的插件类: ${plugin.name}`);
    }

    const instance = new PluginClass({
      id: plugin.id,
      name: plugin.name,
      version: plugin.version,
      metadata: plugin.metadata
    });

    // 初始化插件
    if (typeof instance.initialize === 'function') {
      await instance.initialize();
    }

    return instance;
  }

  /**
   * 加载依赖插件
   * @param {Array} dependencies 依赖列表
   */
  async _loadDependencies(dependencies) {
    for (const depId of dependencies) {
      if (!this.isPluginLoaded(depId)) {
        await this.loadPlugin(depId);
      }
    }
  }

  /**
   * 等待插件加载完成
   * @param {string} pluginId 插件ID
   * @returns {Promise<Object>} 插件实例
   */
  _waitForPluginLoad(pluginId) {
    return new Promise((resolve, reject) => {
      const checkStatus = () => {
        const plugin = this.plugins.get(pluginId);
        if (plugin.status === PluginStatus.LOADED) {
          resolve(plugin.instance);
        } else if (plugin.status === PluginStatus.ERROR) {
          reject(new Error(plugin.error));
        } else {
          setTimeout(checkStatus, 100);
        }
      };
      checkStatus();
    });
  }

  /**
   * 处理插件状态变化
   * @param {Object} event 事件数据
   */
  _handlePluginStatusChange(event) {
    console.log(`[PluginManager] 插件状态变化:`, event);
  }

  /**
   * 处理Bundle加载事件
   * @param {Object} event 事件数据
   */
  _handleBundleLoaded(event) {
    console.log(`[PluginManager] Bundle加载完成:`, event);
  }

  /**
   * 发送事件
   * @param {string} eventName 事件名称
   * @param {Object} data 事件数据
   */
  _emitEvent(eventName, data) {
    DeviceEventEmitter.emit(eventName, data);
  }

  /**
   * 添加事件监听器
   * @param {string} eventName 事件名称
   * @param {Function} listener 监听器函数
   */
  addEventListener(eventName, listener) {
    const subscription = DeviceEventEmitter.addListener(eventName, listener);
    
    if (!this.listeners.has(eventName)) {
      this.listeners.set(eventName, []);
    }
    this.listeners.get(eventName).push(subscription);
    
    return subscription;
  }

  /**
   * 移除事件监听器
   * @param {string} eventName 事件名称
   */
  removeEventListeners(eventName) {
    const listeners = this.listeners.get(eventName);
    if (listeners) {
      listeners.forEach(subscription => subscription.remove());
      this.listeners.delete(eventName);
    }
  }

  /**
   * 清理资源
   */
  cleanup() {
    // 卸载所有插件
    const loadedPlugins = this.getAllPlugins().filter(p => p.status === PluginStatus.LOADED);
    loadedPlugins.forEach(plugin => {
      this.unloadPlugin(plugin.id).catch(console.error);
    });

    // 清理事件监听器
    this.listeners.forEach((listeners, eventName) => {
      this.removeEventListeners(eventName);
    });

    // 清理缓存
    this.loadedBundles.clear();
    
    console.log('[PluginManager] 资源清理完成');
  }
}

// 创建全局插件管理器实例
const pluginManager = new PluginManager();

// 导出插件管理器和相关工具
export default pluginManager;
export { PluginManager, PluginStatus, PluginType };

// 全局注册插件管理器
if (global) {
  global.PluginManager = pluginManager;
}