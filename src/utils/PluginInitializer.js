/**
 * 插件初始化器 - 应用启动时自动注册和配置插件
 * @author SwiftUI Module Team
 * @version 1.0.0
 */

import pluginManager, { PluginType } from './PluginLoader';
import DeviceManagementPlugin from '../plugins/DeviceManagementPlugin';

/**
 * 插件初始化器类
 */
class PluginInitializer {
  constructor() {
    this.initialized = false;
    this.registeredPlugins = [];
  }

  /**
   * 初始化所有插件
   */
  async initialize() {
    if (this.initialized) {
      console.log('[PluginInitializer] 插件已初始化，跳过重复初始化');
      return;
    }

    try {
      console.log('[PluginInitializer] 开始初始化插件系统...');
      
      // 配置插件管理器
      this._configurePluginManager();
      
      // 注册内置插件
      await this._registerBuiltinPlugins();
      
      // 注册第三方插件
      await this._registerThirdPartyPlugins();
      
      // 自动加载启动插件
      await this._loadStartupPlugins();
      
      this.initialized = true;
      console.log('[PluginInitializer] 插件系统初始化完成');
      
    } catch (error) {
      console.error('[PluginInitializer] 插件系统初始化失败:', error);
      throw error;
    }
  }

  /**
   * 获取已注册的插件列表
   */
  getRegisteredPlugins() {
    return [...this.registeredPlugins];
  }

  /**
   * 检查插件是否已注册
   */
  isPluginRegistered(pluginId) {
    return this.registeredPlugins.some(plugin => plugin.id === pluginId);
  }

  /**
   * 重新初始化插件系统
   */
  async reinitialize() {
    console.log('[PluginInitializer] 重新初始化插件系统...');
    
    // 清理现有插件
    await this._cleanup();
    
    // 重新初始化
    this.initialized = false;
    await this.initialize();
  }

  /**
   * 配置插件管理器
   */
  _configurePluginManager() {
    pluginManager.configure({
      baseUrl: '', // 插件Bundle基础URL
      timeout: 30000, // 30秒超时
      retryCount: 3, // 重试3次
      enableCache: true, // 启用缓存
      enableHotReload: __DEV__, // 开发模式启用热重载
    });
    
    console.log('[PluginInitializer] 插件管理器配置完成');
  }

  /**
   * 注册内置插件
   */
  async _registerBuiltinPlugins() {
    console.log('[PluginInitializer] 注册内置插件...');
    
    const builtinPlugins = [
      {
        id: 'device-management',
        name: '设备管理插件',
        version: '1.0.0',
        type: PluginType.SERVICE,
        bundleUrl: null, // 内置插件无需Bundle URL
        dependencies: [],
        metadata: {
          description: '提供设备扫描、连接和管理功能',
          author: 'SwiftUI Module Team',
          category: 'device',
          builtin: true,
          autoLoad: true,
        },
        settings: {
          autoScan: true,
          scanInterval: 30000,
          maxDevices: 50,
          enableNotifications: true,
        }
      },
      // 可以在这里添加更多内置插件
    ];

    for (const pluginInfo of builtinPlugins) {
      try {
        pluginManager.registerPlugin(pluginInfo);
        this.registeredPlugins.push(pluginInfo);
        console.log(`[PluginInitializer] 内置插件注册成功: ${pluginInfo.name}`);
      } catch (error) {
        console.error(`[PluginInitializer] 内置插件注册失败: ${pluginInfo.name}`, error);
      }
    }
  }

  /**
   * 注册第三方插件
   */
  async _registerThirdPartyPlugins() {
    console.log('[PluginInitializer] 注册第三方插件...');
    
    // 从配置文件或远程服务器获取第三方插件列表
    const thirdPartyPlugins = await this._loadThirdPartyPluginConfig();
    
    for (const pluginInfo of thirdPartyPlugins) {
      try {
        pluginManager.registerPlugin(pluginInfo);
        this.registeredPlugins.push(pluginInfo);
        console.log(`[PluginInitializer] 第三方插件注册成功: ${pluginInfo.name}`);
      } catch (error) {
        console.error(`[PluginInitializer] 第三方插件注册失败: ${pluginInfo.name}`, error);
      }
    }
  }

  /**
   * 加载启动插件
   */
  async _loadStartupPlugins() {
    console.log('[PluginInitializer] 加载启动插件...');
    
    const startupPlugins = this.registeredPlugins.filter(
      plugin => plugin.metadata.autoLoad === true
    );
    
    for (const pluginInfo of startupPlugins) {
      try {
        console.log(`[PluginInitializer] 加载启动插件: ${pluginInfo.name}`);
        await pluginManager.loadPlugin(pluginInfo.id);
      } catch (error) {
        console.error(`[PluginInitializer] 启动插件加载失败: ${pluginInfo.name}`, error);
        // 启动插件加载失败不应该阻止应用启动
      }
    }
  }

  /**
   * 加载第三方插件配置
   */
  async _loadThirdPartyPluginConfig() {
    // 在实际项目中，这里可以从以下来源加载插件配置：
    // 1. 本地配置文件
    // 2. 远程配置服务
    // 3. 应用商店API
    // 4. 用户自定义配置
    
    // 模拟第三方插件配置
    return [
      // 示例：远程设备监控插件
      {
        id: 'remote-monitoring',
        name: '远程监控插件',
        version: '1.2.0',
        type: PluginType.COMPONENT,
        bundleUrl: 'https://example.com/plugins/remote-monitoring/v1.2.0/bundle.js',
        dependencies: ['device-management'],
        metadata: {
          description: '提供设备远程监控和报警功能',
          author: 'Third Party Developer',
          category: 'monitoring',
          builtin: false,
          autoLoad: false,
          verified: true,
        }
      },
      // 示例：数据分析插件
      {
        id: 'data-analytics',
        name: '数据分析插件',
        version: '2.0.1',
        type: PluginType.UTILITY,
        bundleUrl: 'https://example.com/plugins/data-analytics/v2.0.1/bundle.js',
        dependencies: [],
        metadata: {
          description: '提供设备数据分析和可视化功能',
          author: 'Analytics Corp',
          category: 'analytics',
          builtin: false,
          autoLoad: false,
          verified: true,
        }
      },
    ];
  }

  /**
   * 清理插件系统
   */
  async _cleanup() {
    console.log('[PluginInitializer] 清理插件系统...');
    
    try {
      // 卸载所有已加载的插件
      const loadedPlugins = pluginManager.getAllPlugins()
        .filter(plugin => pluginManager.isPluginLoaded(plugin.id));
      
      for (const plugin of loadedPlugins) {
        try {
          await pluginManager.unloadPlugin(plugin.id);
        } catch (error) {
          console.error(`[PluginInitializer] 插件卸载失败: ${plugin.name}`, error);
        }
      }
      
      // 清理插件管理器
      pluginManager.cleanup();
      
      // 清理注册列表
      this.registeredPlugins = [];
      
      console.log('[PluginInitializer] 插件系统清理完成');
    } catch (error) {
      console.error('[PluginInitializer] 插件系统清理失败:', error);
    }
  }
}

// 创建全局插件初始化器实例
const pluginInitializer = new PluginInitializer();

/**
 * 初始化插件系统的便捷函数
 */
export const initializePlugins = async () => {
  return pluginInitializer.initialize();
};

/**
 * 重新初始化插件系统的便捷函数
 */
export const reinitializePlugins = async () => {
  return pluginInitializer.reinitialize();
};

/**
 * 获取插件初始化器实例
 */
export const getPluginInitializer = () => {
  return pluginInitializer;
};

/**
 * 检查插件系统是否已初始化
 */
export const isPluginSystemInitialized = () => {
  return pluginInitializer.initialized;
};

// 导出插件初始化器类和实例
export default pluginInitializer;
export { PluginInitializer };

// 在开发模式下，将插件初始化器添加到全局对象以便调试
if (__DEV__ && global) {
  global.PluginInitializer = pluginInitializer;
  global.initializePlugins = initializePlugins;
}