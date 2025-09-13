/**
 * 插件管理器组件 - 提供插件管理界面
 * @author SwiftUI Module Team
 * @version 1.0.0
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  Modal,
  TextInput,
  Switch,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import pluginManager, { PluginStatus, PluginType } from '../utils/PluginLoader';

/**
 * 插件管理器主组件
 */
const PluginManager = ({ visible, onClose }) => {
  const [plugins, setPlugins] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedPlugin, setSelectedPlugin] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [filter, setFilter] = useState('all'); // all, loaded, unloaded, error

  // 加载插件列表
  const loadPlugins = useCallback(async () => {
    try {
      setLoading(true);
      const allPlugins = pluginManager.getAllPlugins();
      setPlugins(allPlugins);
    } catch (error) {
      console.error('加载插件列表失败:', error);
      Alert.alert('错误', '加载插件列表失败');
    } finally {
      setLoading(false);
    }
  }, []);

  // 刷新插件列表
  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadPlugins();
    setRefreshing(false);
  }, [loadPlugins]);

  // 过滤插件
  const filteredPlugins = plugins.filter(plugin => {
    switch (filter) {
      case 'loaded':
        return plugin.status === PluginStatus.LOADED;
      case 'unloaded':
        return plugin.status === PluginStatus.UNLOADED;
      case 'error':
        return plugin.status === PluginStatus.ERROR;
      default:
        return true;
    }
  });

  // 加载插件
  const handleLoadPlugin = async (pluginId) => {
    try {
      setLoading(true);
      await pluginManager.loadPlugin(pluginId);
      await loadPlugins();
      Alert.alert('成功', '插件加载成功');
    } catch (error) {
      console.error('插件加载失败:', error);
      Alert.alert('错误', `插件加载失败: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  // 卸载插件
  const handleUnloadPlugin = async (pluginId) => {
    Alert.alert(
      '确认卸载',
      '确定要卸载这个插件吗？',
      [
        { text: '取消', style: 'cancel' },
        {
          text: '确定',
          style: 'destructive',
          onPress: async () => {
            try {
              setLoading(true);
              await pluginManager.unloadPlugin(pluginId);
              await loadPlugins();
              Alert.alert('成功', '插件卸载成功');
            } catch (error) {
              console.error('插件卸载失败:', error);
              Alert.alert('错误', `插件卸载失败: ${error.message}`);
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  };

  // 查看插件详情
  const handleViewPlugin = (plugin) => {
    setSelectedPlugin(plugin);
  };

  // 获取状态颜色
  const getStatusColor = (status) => {
    switch (status) {
      case PluginStatus.LOADED:
        return '#4CAF50';
      case PluginStatus.LOADING:
        return '#FF9800';
      case PluginStatus.ERROR:
        return '#F44336';
      case PluginStatus.UNLOADING:
        return '#9E9E9E';
      default:
        return '#757575';
    }
  };

  // 获取状态文本
  const getStatusText = (status) => {
    switch (status) {
      case PluginStatus.LOADED:
        return '已加载';
      case PluginStatus.LOADING:
        return '加载中';
      case PluginStatus.ERROR:
        return '错误';
      case PluginStatus.UNLOADING:
        return '卸载中';
      default:
        return '未加载';
    }
  };

  // 获取类型图标
  const getTypeIcon = (type) => {
    switch (type) {
      case PluginType.SCREEN:
        return '📱';
      case PluginType.COMPONENT:
        return '🧩';
      case PluginType.SERVICE:
        return '⚙️';
      case PluginType.UTILITY:
        return '🔧';
      default:
        return '📦';
    }
  };

  // 渲染插件项
  const renderPluginItem = ({ item: plugin }) => (
    <TouchableOpacity
      style={styles.pluginItem}
      onPress={() => handleViewPlugin(plugin)}
    >
      <View style={styles.pluginHeader}>
        <View style={styles.pluginInfo}>
          <Text style={styles.pluginIcon}>{getTypeIcon(plugin.type)}</Text>
          <View style={styles.pluginDetails}>
            <Text style={styles.pluginName}>{plugin.name}</Text>
            <Text style={styles.pluginId}>ID: {plugin.id}</Text>
            <Text style={styles.pluginVersion}>版本: {plugin.version}</Text>
          </View>
        </View>
        <View style={styles.pluginStatus}>
          <View
            style={[
              styles.statusIndicator,
              { backgroundColor: getStatusColor(plugin.status) },
            ]}
          />
          <Text style={styles.statusText}>{getStatusText(plugin.status)}</Text>
        </View>
      </View>
      
      <View style={styles.pluginActions}>
        {plugin.status === PluginStatus.UNLOADED && (
          <TouchableOpacity
            style={[styles.actionButton, styles.loadButton]}
            onPress={() => handleLoadPlugin(plugin.id)}
          >
            <Text style={styles.actionButtonText}>加载</Text>
          </TouchableOpacity>
        )}
        
        {plugin.status === PluginStatus.LOADED && (
          <TouchableOpacity
            style={[styles.actionButton, styles.unloadButton]}
            onPress={() => handleUnloadPlugin(plugin.id)}
          >
            <Text style={styles.actionButtonText}>卸载</Text>
          </TouchableOpacity>
        )}
        
        {plugin.status === PluginStatus.ERROR && (
          <TouchableOpacity
            style={[styles.actionButton, styles.retryButton]}
            onPress={() => handleLoadPlugin(plugin.id)}
          >
            <Text style={styles.actionButtonText}>重试</Text>
          </TouchableOpacity>
        )}
      </View>
      
      {plugin.error && (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>错误: {plugin.error}</Text>
        </View>
      )}
    </TouchableOpacity>
  );

  // 渲染过滤器
  const renderFilter = () => (
    <View style={styles.filterContainer}>
      {['all', 'loaded', 'unloaded', 'error'].map(filterType => (
        <TouchableOpacity
          key={filterType}
          style={[
            styles.filterButton,
            filter === filterType && styles.filterButtonActive,
          ]}
          onPress={() => setFilter(filterType)}
        >
          <Text
            style={[
              styles.filterButtonText,
              filter === filterType && styles.filterButtonTextActive,
            ]}
          >
            {{
              all: '全部',
              loaded: '已加载',
              unloaded: '未加载',
              error: '错误',
            }[filterType]}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );

  useEffect(() => {
    if (visible) {
      loadPlugins();
    }
  }, [visible, loadPlugins]);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View style={styles.container}>
        {/* 头部 */}
        <View style={styles.header}>
          <Text style={styles.title}>插件管理器</Text>
          <View style={styles.headerActions}>
            <TouchableOpacity
              style={styles.addButton}
              onPress={() => setShowAddModal(true)}
            >
              <Text style={styles.addButtonText}>+</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.closeButton}
              onPress={onClose}
            >
              <Text style={styles.closeButtonText}>关闭</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* 过滤器 */}
        {renderFilter()}

        {/* 插件列表 */}
        <View style={styles.content}>
          {loading && !refreshing ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#007AFF" />
              <Text style={styles.loadingText}>加载中...</Text>
            </View>
          ) : (
            <FlatList
              data={filteredPlugins}
              keyExtractor={(item) => item.id}
              renderItem={renderPluginItem}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={handleRefresh}
                  tintColor="#007AFF"
                />
              }
              ListEmptyComponent={
                <View style={styles.emptyContainer}>
                  <Text style={styles.emptyText}>暂无插件</Text>
                </View>
              }
              showsVerticalScrollIndicator={false}
            />
          )}
        </View>

        {/* 插件详情模态框 */}
        <PluginDetailModal
          plugin={selectedPlugin}
          visible={!!selectedPlugin}
          onClose={() => setSelectedPlugin(null)}
        />

        {/* 添加插件模态框 */}
        <AddPluginModal
          visible={showAddModal}
          onClose={() => setShowAddModal(false)}
          onAdd={loadPlugins}
        />
      </View>
    </Modal>
  );
};

/**
 * 插件详情模态框
 */
const PluginDetailModal = ({ plugin, visible, onClose }) => {
  if (!plugin) return null;

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.detailModal}>
          <View style={styles.detailHeader}>
            <Text style={styles.detailTitle}>插件详情</Text>
            <TouchableOpacity onPress={onClose}>
              <Text style={styles.closeButtonText}>✕</Text>
            </TouchableOpacity>
          </View>
          
          <View style={styles.detailContent}>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>名称:</Text>
              <Text style={styles.detailValue}>{plugin.name}</Text>
            </View>
            
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>ID:</Text>
              <Text style={styles.detailValue}>{plugin.id}</Text>
            </View>
            
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>版本:</Text>
              <Text style={styles.detailValue}>{plugin.version}</Text>
            </View>
            
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>类型:</Text>
              <Text style={styles.detailValue}>{plugin.type}</Text>
            </View>
            
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>状态:</Text>
              <Text style={[styles.detailValue, { color: getStatusColor(plugin.status) }]}>
                {getStatusText(plugin.status)}
              </Text>
            </View>
            
            {plugin.loadTime && (
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>加载时间:</Text>
                <Text style={styles.detailValue}>
                  {new Date(plugin.loadTime).toLocaleString()}
                </Text>
              </View>
            )}
            
            {plugin.dependencies.length > 0 && (
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>依赖:</Text>
                <Text style={styles.detailValue}>
                  {plugin.dependencies.join(', ')}
                </Text>
              </View>
            )}
            
            {plugin.bundleUrl && (
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Bundle URL:</Text>
                <Text style={[styles.detailValue, styles.urlText]} numberOfLines={2}>
                  {plugin.bundleUrl}
                </Text>
              </View>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
};

/**
 * 添加插件模态框
 */
const AddPluginModal = ({ visible, onClose, onAdd }) => {
  const [formData, setFormData] = useState({
    id: '',
    name: '',
    version: '1.0.0',
    type: PluginType.COMPONENT,
    bundleUrl: '',
  });

  const handleAdd = () => {
    if (!formData.id || !formData.name) {
      Alert.alert('错误', '请填写必要信息');
      return;
    }

    try {
      pluginManager.registerPlugin(formData);
      Alert.alert('成功', '插件注册成功');
      setFormData({
        id: '',
        name: '',
        version: '1.0.0',
        type: PluginType.COMPONENT,
        bundleUrl: '',
      });
      onAdd();
      onClose();
    } catch (error) {
      Alert.alert('错误', `插件注册失败: ${error.message}`);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="formSheet"
      onRequestClose={onClose}
    >
      <View style={styles.addModalContainer}>
        <View style={styles.addModalHeader}>
          <Text style={styles.addModalTitle}>添加插件</Text>
          <TouchableOpacity onPress={onClose}>
            <Text style={styles.closeButtonText}>取消</Text>
          </TouchableOpacity>
        </View>
        
        <View style={styles.addModalContent}>
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>插件ID *</Text>
            <TextInput
              style={styles.textInput}
              value={formData.id}
              onChangeText={(text) => setFormData({ ...formData, id: text })}
              placeholder="输入插件ID"
            />
          </View>
          
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>插件名称 *</Text>
            <TextInput
              style={styles.textInput}
              value={formData.name}
              onChangeText={(text) => setFormData({ ...formData, name: text })}
              placeholder="输入插件名称"
            />
          </View>
          
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>版本</Text>
            <TextInput
              style={styles.textInput}
              value={formData.version}
              onChangeText={(text) => setFormData({ ...formData, version: text })}
              placeholder="输入版本号"
            />
          </View>
          
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Bundle URL</Text>
            <TextInput
              style={styles.textInput}
              value={formData.bundleUrl}
              onChangeText={(text) => setFormData({ ...formData, bundleUrl: text })}
              placeholder="输入Bundle URL"
              multiline
            />
          </View>
        </View>
        
        <View style={styles.addModalActions}>
          <TouchableOpacity
            style={styles.addConfirmButton}
            onPress={handleAdd}
          >
            <Text style={styles.addConfirmButtonText}>添加插件</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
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
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  addButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  addButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  closeButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  closeButtonText: {
    color: '#007AFF',
    fontSize: 16,
  },
  filterContainer: {
    flexDirection: 'row',
    padding: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  filterButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginRight: 8,
    borderRadius: 16,
    backgroundColor: '#f0f0f0',
  },
  filterButtonActive: {
    backgroundColor: '#007AFF',
  },
  filterButtonText: {
    fontSize: 14,
    color: '#666',
  },
  filterButtonTextActive: {
    color: '#fff',
  },
  content: {
    flex: 1,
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
  },
  pluginItem: {
    backgroundColor: '#fff',
    marginHorizontal: 16,
    marginVertical: 8,
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  pluginHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  pluginInfo: {
    flexDirection: 'row',
    flex: 1,
  },
  pluginIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  pluginDetails: {
    flex: 1,
  },
  pluginName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  pluginId: {
    fontSize: 12,
    color: '#666',
    marginBottom: 2,
  },
  pluginVersion: {
    fontSize: 12,
    color: '#666',
  },
  pluginStatus: {
    alignItems: 'flex-end',
  },
  statusIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginBottom: 4,
  },
  statusText: {
    fontSize: 12,
    color: '#666',
  },
  pluginActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  actionButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
    marginLeft: 8,
  },
  loadButton: {
    backgroundColor: '#4CAF50',
  },
  unloadButton: {
    backgroundColor: '#FF9800',
  },
  retryButton: {
    backgroundColor: '#2196F3',
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
  },
  errorContainer: {
    marginTop: 8,
    padding: 8,
    backgroundColor: '#ffebee',
    borderRadius: 6,
  },
  errorText: {
    fontSize: 12,
    color: '#d32f2f',
  },
  // 模态框样式
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  detailModal: {
    backgroundColor: '#fff',
    borderRadius: 12,
    margin: 20,
    maxHeight: '80%',
    minWidth: '80%',
  },
  detailHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  detailTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  detailContent: {
    padding: 16,
  },
  detailRow: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  detailLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#666',
    width: 80,
  },
  detailValue: {
    fontSize: 14,
    color: '#333',
    flex: 1,
  },
  urlText: {
    fontSize: 12,
    color: '#007AFF',
  },
  // 添加插件模态框样式
  addModalContainer: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  addModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  addModalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  addModalContent: {
    flex: 1,
    padding: 16,
  },
  inputGroup: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
    marginBottom: 8,
  },
  textInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: '#fff',
  },
  addModalActions: {
    padding: 16,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
  },
  addConfirmButton: {
    backgroundColor: '#007AFF',
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
  },
  addConfirmButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});

// 辅助函数
function getStatusColor(status) {
  switch (status) {
    case PluginStatus.LOADED:
      return '#4CAF50';
    case PluginStatus.LOADING:
      return '#FF9800';
    case PluginStatus.ERROR:
      return '#F44336';
    case PluginStatus.UNLOADING:
      return '#9E9E9E';
    default:
      return '#757575';
  }
}

function getStatusText(status) {
  switch (status) {
    case PluginStatus.LOADED:
      return '已加载';
    case PluginStatus.LOADING:
      return '加载中';
    case PluginStatus.ERROR:
      return '错误';
    case PluginStatus.UNLOADING:
      return '卸载中';
    default:
      return '未加载';
  }
}

export default PluginManager;