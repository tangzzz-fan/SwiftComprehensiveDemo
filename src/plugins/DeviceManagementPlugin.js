/**
 * 设备管理插件示例 - 展示插件开发模式
 * @author SwiftUI Module Team
 * @version 1.0.0
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  Switch,
  ActivityIndicator,
} from 'react-native';
import { NativeDeviceController } from '../specs/NativeDeviceController';

/**
 * 设备管理插件类
 */
class DeviceManagementPlugin {
  constructor(config) {
    this.id = config.id;
    this.name = config.name || '设备管理插件';
    this.version = config.version || '1.0.0';
    this.metadata = config.metadata || {};
    
    // 插件状态
    this.isInitialized = false;
    this.eventListeners = new Map();
    this.deviceCache = new Map();
    
    // 插件配置
    this.config = {
      autoScan: true,
      scanInterval: 30000, // 30秒
      maxDevices: 50,
      enableNotifications: true,
      ...config.settings
    };
    
    console.log(`[${this.name}] 插件实例创建完成`);
  }

  /**
   * 插件初始化
   */
  async initialize() {
    try {
      console.log(`[${this.name}] 开始初始化...`);
      
      // 检查原生模块可用性
      if (!NativeDeviceController) {
        throw new Error('原生设备控制器不可用');
      }
      
      // 初始化设备缓存
      await this._initializeDeviceCache();
      
      // 设置事件监听
      this._setupEventListeners();
      
      // 启动自动扫描
      if (this.config.autoScan) {
        this._startAutoScan();
      }
      
      this.isInitialized = true;
      console.log(`[${this.name}] 初始化完成`);
      
      // 发送初始化完成事件
      this._emitEvent('pluginInitialized', {
        pluginId: this.id,
        timestamp: Date.now()
      });
      
    } catch (error) {
      console.error(`[${this.name}] 初始化失败:`, error);
      throw error;
    }
  }

  /**
   * 插件卸载
   */
  async unload() {
    try {
      console.log(`[${this.name}] 开始卸载...`);
      
      // 停止自动扫描
      this._stopAutoScan();
      
      // 清理事件监听器
      this._cleanupEventListeners();
      
      // 清理设备缓存
      this.deviceCache.clear();
      
      this.isInitialized = false;
      console.log(`[${this.name}] 卸载完成`);
      
      // 发送卸载完成事件
      this._emitEvent('pluginUnloaded', {
        pluginId: this.id,
        timestamp: Date.now()
      });
      
    } catch (error) {
      console.error(`[${this.name}] 卸载失败:`, error);
      throw error;
    }
  }

  /**
   * 获取插件信息
   */
  getInfo() {
    return {
      id: this.id,
      name: this.name,
      version: this.version,
      metadata: this.metadata,
      isInitialized: this.isInitialized,
      config: this.config,
      deviceCount: this.deviceCache.size
    };
  }

  /**
   * 获取插件UI组件
   */
  getComponent() {
    return DeviceManagementPluginComponent;
  }

  /**
   * 获取插件配置组件
   */
  getConfigComponent() {
    return DeviceManagementPluginConfig;
  }

  /**
   * 扫描设备
   */
  async scanDevices() {
    try {
      console.log(`[${this.name}] 开始扫描设备...`);
      
      const devices = await NativeDeviceController.scanDevices();
      
      // 更新设备缓存
      devices.forEach(device => {
        this.deviceCache.set(device.id, {
          ...device,
          lastSeen: Date.now(),
          source: 'scan'
        });
      });
      
      console.log(`[${this.name}] 扫描完成，发现 ${devices.length} 个设备`);
      
      // 发送设备扫描完成事件
      this._emitEvent('devicesScanned', {
        pluginId: this.id,
        devices: devices,
        timestamp: Date.now()
      });
      
      return devices;
    } catch (error) {
      console.error(`[${this.name}] 设备扫描失败:`, error);
      throw error;
    }
  }

  /**
   * 连接设备
   */
  async connectDevice(deviceId) {
    try {
      console.log(`[${this.name}] 连接设备: ${deviceId}`);
      
      const result = await NativeDeviceController.connectDevice(deviceId);
      
      // 更新设备状态
      const device = this.deviceCache.get(deviceId);
      if (device) {
        device.connected = true;
        device.lastConnected = Date.now();
        this.deviceCache.set(deviceId, device);
      }
      
      // 发送设备连接事件
      this._emitEvent('deviceConnected', {
        pluginId: this.id,
        deviceId: deviceId,
        timestamp: Date.now()
      });
      
      return result;
    } catch (error) {
      console.error(`[${this.name}] 设备连接失败:`, error);
      throw error;
    }
  }

  /**
   * 断开设备连接
   */
  async disconnectDevice(deviceId) {
    try {
      console.log(`[${this.name}] 断开设备: ${deviceId}`);
      
      const result = await NativeDeviceController.disconnectDevice(deviceId);
      
      // 更新设备状态
      const device = this.deviceCache.get(deviceId);
      if (device) {
        device.connected = false;
        device.lastDisconnected = Date.now();
        this.deviceCache.set(deviceId, device);
      }
      
      // 发送设备断开事件
      this._emitEvent('deviceDisconnected', {
        pluginId: this.id,
        deviceId: deviceId,
        timestamp: Date.now()
      });
      
      return result;
    } catch (error) {
      console.error(`[${this.name}] 设备断开失败:`, error);
      throw error;
    }
  }

  /**
   * 获取设备列表
   */
  getDevices() {
    return Array.from(this.deviceCache.values());
  }

  /**
   * 获取设备信息
   */
  getDevice(deviceId) {
    return this.deviceCache.get(deviceId) || null;
  }

  /**
   * 更新插件配置
   */
  updateConfig(newConfig) {
    this.config = { ...this.config, ...newConfig };
    
    // 重新启动自动扫描（如果配置改变）
    if (newConfig.hasOwnProperty('autoScan') || newConfig.hasOwnProperty('scanInterval')) {
      this._stopAutoScan();
      if (this.config.autoScan) {
        this._startAutoScan();
      }
    }
    
    // 发送配置更新事件
    this._emitEvent('configUpdated', {
      pluginId: this.id,
      config: this.config,
      timestamp: Date.now()
    });
    
    console.log(`[${this.name}] 配置已更新:`, newConfig);
  }

  /**
   * 添加事件监听器
   */
  addEventListener(eventName, listener) {
    if (!this.eventListeners.has(eventName)) {
      this.eventListeners.set(eventName, []);
    }
    this.eventListeners.get(eventName).push(listener);
  }

  /**
   * 移除事件监听器
   */
  removeEventListener(eventName, listener) {
    const listeners = this.eventListeners.get(eventName);
    if (listeners) {
      const index = listeners.indexOf(listener);
      if (index > -1) {
        listeners.splice(index, 1);
      }
    }
  }

  // 私有方法

  /**
   * 初始化设备缓存
   */
  async _initializeDeviceCache() {
    try {
      // 获取已连接的设备
      const connectedDevices = await NativeDeviceController.getConnectedDevices();
      connectedDevices.forEach(device => {
        this.deviceCache.set(device.id, {
          ...device,
          connected: true,
          lastSeen: Date.now(),
          source: 'connected'
        });
      });
      
      console.log(`[${this.name}] 设备缓存初始化完成，${connectedDevices.length} 个已连接设备`);
    } catch (error) {
      console.warn(`[${this.name}] 设备缓存初始化失败:`, error);
    }
  }

  /**
   * 设置事件监听
   */
  _setupEventListeners() {
    // 监听原生设备事件
    if (NativeDeviceController.addListener) {
      NativeDeviceController.addListener('deviceFound', (device) => {
        this.deviceCache.set(device.id, {
          ...device,
          lastSeen: Date.now(),
          source: 'event'
        });
        this._emitEvent('deviceFound', { pluginId: this.id, device });
      });
      
      NativeDeviceController.addListener('deviceLost', (deviceId) => {
        const device = this.deviceCache.get(deviceId);
        if (device) {
          device.connected = false;
          device.lastLost = Date.now();
          this.deviceCache.set(deviceId, device);
        }
        this._emitEvent('deviceLost', { pluginId: this.id, deviceId });
      });
    }
  }

  /**
   * 清理事件监听器
   */
  _cleanupEventListeners() {
    // 清理原生事件监听器
    if (NativeDeviceController.removeAllListeners) {
      NativeDeviceController.removeAllListeners();
    }
    
    // 清理插件事件监听器
    this.eventListeners.clear();
  }

  /**
   * 启动自动扫描
   */
  _startAutoScan() {
    if (this.scanTimer) {
      clearInterval(this.scanTimer);
    }
    
    this.scanTimer = setInterval(() => {
      this.scanDevices().catch(error => {
        console.warn(`[${this.name}] 自动扫描失败:`, error);
      });
    }, this.config.scanInterval);
    
    console.log(`[${this.name}] 自动扫描已启动，间隔: ${this.config.scanInterval}ms`);
  }

  /**
   * 停止自动扫描
   */
  _stopAutoScan() {
    if (this.scanTimer) {
      clearInterval(this.scanTimer);
      this.scanTimer = null;
      console.log(`[${this.name}] 自动扫描已停止`);
    }
  }

  /**
   * 发送事件
   */
  _emitEvent(eventName, data) {
    const listeners = this.eventListeners.get(eventName);
    if (listeners) {
      listeners.forEach(listener => {
        try {
          listener(data);
        } catch (error) {
          console.error(`[${this.name}] 事件监听器执行失败:`, error);
        }
      });
    }
  }
}

/**
 * 设备管理插件UI组件
 */
const DeviceManagementPluginComponent = ({ plugin }) => {
  const [devices, setDevices] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // 加载设备列表
  const loadDevices = async () => {
    try {
      setLoading(true);
      const deviceList = plugin.getDevices();
      setDevices(deviceList);
    } catch (error) {
      console.error('加载设备列表失败:', error);
      Alert.alert('错误', '加载设备列表失败');
    } finally {
      setLoading(false);
    }
  };

  // 刷新设备列表
  const handleRefresh = async () => {
    try {
      setRefreshing(true);
      await plugin.scanDevices();
      await loadDevices();
    } catch (error) {
      console.error('刷新设备列表失败:', error);
      Alert.alert('错误', '刷新设备列表失败');
    } finally {
      setRefreshing(false);
    }
  };

  // 连接/断开设备
  const handleDeviceToggle = async (device) => {
    try {
      if (device.connected) {
        await plugin.disconnectDevice(device.id);
      } else {
        await plugin.connectDevice(device.id);
      }
      await loadDevices();
    } catch (error) {
      console.error('设备操作失败:', error);
      Alert.alert('错误', '设备操作失败');
    }
  };

  // 渲染设备项
  const renderDeviceItem = ({ item: device }) => (
    <View style={styles.deviceItem}>
      <View style={styles.deviceInfo}>
        <Text style={styles.deviceName}>{device.name}</Text>
        <Text style={styles.deviceId}>ID: {device.id}</Text>
        <Text style={styles.deviceType}>类型: {device.type}</Text>
        {device.lastSeen && (
          <Text style={styles.deviceLastSeen}>
            最后发现: {new Date(device.lastSeen).toLocaleTimeString()}
          </Text>
        )}
      </View>
      
      <View style={styles.deviceActions}>
        <Switch
          value={device.connected || false}
          onValueChange={() => handleDeviceToggle(device)}
          trackColor={{ false: '#767577', true: '#81b0ff' }}
          thumbColor={device.connected ? '#f5dd4b' : '#f4f3f4'}
        />
      </View>
    </View>
  );

  useEffect(() => {
    loadDevices();
    
    // 监听插件事件
    const handleDeviceEvent = () => {
      loadDevices();
    };
    
    plugin.addEventListener('deviceFound', handleDeviceEvent);
    plugin.addEventListener('deviceConnected', handleDeviceEvent);
    plugin.addEventListener('deviceDisconnected', handleDeviceEvent);
    
    return () => {
      plugin.removeEventListener('deviceFound', handleDeviceEvent);
      plugin.removeEventListener('deviceConnected', handleDeviceEvent);
      plugin.removeEventListener('deviceDisconnected', handleDeviceEvent);
    };
  }, [plugin]);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>设备管理</Text>
        <TouchableOpacity
          style={styles.scanButton}
          onPress={handleRefresh}
          disabled={refreshing}
        >
          <Text style={styles.scanButtonText}>
            {refreshing ? '扫描中...' : '扫描设备'}
          </Text>
        </TouchableOpacity>
      </View>
      
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#007AFF" />
          <Text style={styles.loadingText}>加载中...</Text>
        </View>
      ) : (
        <FlatList
          data={devices}
          keyExtractor={(item) => item.id}
          renderItem={renderDeviceItem}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>暂无设备</Text>
              <TouchableOpacity
                style={styles.scanButton}
                onPress={handleRefresh}
              >
                <Text style={styles.scanButtonText}>开始扫描</Text>
              </TouchableOpacity>
            </View>
          }
          refreshing={refreshing}
          onRefresh={handleRefresh}
        />
      )}
    </View>
  );
};

/**
 * 设备管理插件配置组件
 */
const DeviceManagementPluginConfig = ({ plugin, onConfigChange }) => {
  const [config, setConfig] = useState(plugin.config);

  const handleConfigUpdate = (key, value) => {
    const newConfig = { ...config, [key]: value };
    setConfig(newConfig);
    plugin.updateConfig({ [key]: value });
    onConfigChange && onConfigChange(newConfig);
  };

  return (
    <View style={styles.configContainer}>
      <Text style={styles.configTitle}>插件配置</Text>
      
      <View style={styles.configItem}>
        <Text style={styles.configLabel}>自动扫描</Text>
        <Switch
          value={config.autoScan}
          onValueChange={(value) => handleConfigUpdate('autoScan', value)}
        />
      </View>
      
      <View style={styles.configItem}>
        <Text style={styles.configLabel}>启用通知</Text>
        <Switch
          value={config.enableNotifications}
          onValueChange={(value) => handleConfigUpdate('enableNotifications', value)}
        />
      </View>
      
      <View style={styles.configItem}>
        <Text style={styles.configLabel}>扫描间隔: {config.scanInterval / 1000}秒</Text>
      </View>
      
      <View style={styles.configItem}>
        <Text style={styles.configLabel}>最大设备数: {config.maxDevices}</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  scanButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
  },
  scanButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#666',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 100,
  },
  emptyText: {
    fontSize: 16,
    color: '#999',
    marginBottom: 20,
  },
  deviceItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#fff',
    marginHorizontal: 16,
    marginVertical: 4,
    padding: 16,
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  deviceInfo: {
    flex: 1,
  },
  deviceName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  deviceId: {
    fontSize: 12,
    color: '#666',
    marginBottom: 2,
  },
  deviceType: {
    fontSize: 12,
    color: '#666',
    marginBottom: 2,
  },
  deviceLastSeen: {
    fontSize: 10,
    color: '#999',
  },
  deviceActions: {
    marginLeft: 16,
  },
  configContainer: {
    padding: 16,
  },
  configTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 16,
  },
  configItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  configLabel: {
    fontSize: 16,
    color: '#333',
  },
});

// 导出插件类和组件
export default DeviceManagementPlugin;
export { DeviceManagementPluginComponent, DeviceManagementPluginConfig };