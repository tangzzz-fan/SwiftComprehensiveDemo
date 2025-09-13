import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ActivityIndicator,
  Alert,
  Dimensions
} from 'react-native';
import { getDeviceById, controlDevice, RobotModes, DeviceStatus } from '../data/mock-data';
import NativeDeviceController from '../specs/NativeDeviceController';

const { width } = Dimensions.get('window');

/**
 * 扫地机器人详情页面组件
 * 展示机器人详细信息、控制功能和清扫历史
 */
const RobotDetailScreen = ({ route, navigation }) => {
  const { deviceId, useNativeAPI = false } = route.params;
  const [robotData, setRobotData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [controlling, setControlling] = useState(false);

  // 加载机器人详情数据
  const loadRobotData = async () => {
    try {
      if (useNativeAPI) {
        try {
          // 使用原生API获取设备信息
          const data = await NativeDeviceController.getDeviceInfo(deviceId);
          setRobotData(data);
        } catch (nativeError) {
          console.warn('原生API调用失败，使用模拟数据:', nativeError);
          // 降级到模拟数据
          const data = await getDeviceById(deviceId);
          setRobotData(data);
        }
      } else {
        // 使用模拟数据
        const data = await getDeviceById(deviceId);
        setRobotData(data);
      }
    } catch (error) {
      Alert.alert('错误', '加载设备信息失败');
      console.error('Load robot data error:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRobotData();
  }, [deviceId]);

  // 控制机器人
  const handleControl = async (action, params = {}) => {
    setControlling(true);
    try {
      if (useNativeAPI) {
        try {
          // 使用原生API控制机器人
          const command = { action, ...params };
          const result = await NativeDeviceController.controlRobot(deviceId, command);
          
          if (result.success) {
            Alert.alert('成功', result.message);
            // 重新加载数据以更新状态
            await loadRobotData();
          } else {
            Alert.alert('失败', result.message || '控制指令发送失败');
          }
        } catch (nativeError) {
          console.warn('原生控制失败:', nativeError);
          Alert.alert('错误', '控制指令发送失败');
        }
      } else {
        // 使用模拟控制
        const result = await controlDevice(deviceId, action, params);
        if (result.success) {
          Alert.alert('成功', result.message);
          // 重新加载数据以更新状态
          await loadRobotData();
        }
      }
    } catch (error) {
      Alert.alert('错误', '控制指令发送失败');
      console.error('Control error:', error);
    } finally {
      setControlling(false);
    }
  };

  // 获取工作模式文本
  const getModeText = (mode) => {
    switch (mode) {
      case RobotModes.AUTO:
        return '自动清扫';
      case RobotModes.SPOT:
        return '定点清扫';
      case RobotModes.EDGE:
        return '沿边清扫';
      case RobotModes.RETURN:
        return '回充';
      case RobotModes.PAUSE:
        return '暂停';
      default:
        return '未知';
    }
  };

  // 获取状态文本
  const getStatusText = (status) => {
    switch (status) {
      case DeviceStatus.WORKING:
        return '清扫中';
      case DeviceStatus.IDLE:
        return '待机';
      case DeviceStatus.OFFLINE:
        return '离线';
      case DeviceStatus.ERROR:
        return '故障';
      default:
        return '未知';
    }
  };

  // 渲染控制按钮
  const renderControlButtons = () => {
    if (!robotData) return null;

    const isWorking = robotData.status === DeviceStatus.WORKING;
    
    return (
      <View style={styles.controlSection}>
        <Text style={styles.sectionTitle}>设备控制</Text>
        <View style={styles.controlButtons}>
          <TouchableOpacity
            style={[styles.controlButton, isWorking && styles.controlButtonDisabled]}
            onPress={() => handleControl('start_clean', { mode: RobotModes.AUTO })}
            disabled={controlling || isWorking}
          >
            <Text style={styles.controlButtonText}>🏠</Text>
            <Text style={styles.controlButtonLabel}>开始清扫</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[styles.controlButton, !isWorking && styles.controlButtonDisabled]}
            onPress={() => handleControl('pause')}
            disabled={controlling || !isWorking}
          >
            <Text style={styles.controlButtonText}>⏸️</Text>
            <Text style={styles.controlButtonLabel}>暂停</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={styles.controlButton}
            onPress={() => handleControl('return_dock')}
            disabled={controlling}
          >
            <Text style={styles.controlButtonText}>🔋</Text>
            <Text style={styles.controlButtonLabel}>回充</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={styles.controlButton}
            onPress={() => handleControl('find_robot')}
            disabled={controlling}
          >
            <Text style={styles.controlButtonText}>📍</Text>
            <Text style={styles.controlButtonLabel}>寻找设备</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  // 渲染清扫历史
  const renderCleanHistory = () => {
    if (!robotData?.cleanHistory) return null;

    return (
      <View style={styles.historySection}>
        <Text style={styles.sectionTitle}>清扫历史</Text>
        {robotData.cleanHistory.map((record, index) => (
          <View key={index} style={styles.historyItem}>
            <View style={styles.historyHeader}>
              <Text style={styles.historyDate}>{record.date}</Text>
              <Text style={styles.historyTime}>{record.time}</Text>
            </View>
            <View style={styles.historyDetails}>
              <Text style={styles.historyDetail}>清扫面积: {record.area}m²</Text>
              <Text style={styles.historyDetail}>用时: {record.duration}分钟</Text>
              <Text style={styles.historyDetail}>模式: {getModeText(record.mode)}</Text>
            </View>
          </View>
        ))}
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#2196F3" />
        <Text style={styles.loadingText}>加载设备信息...</Text>
      </View>
    );
  }

  if (!robotData) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>设备信息加载失败</Text>
        <TouchableOpacity style={styles.retryButton} onPress={loadRobotData}>
          <Text style={styles.retryButtonText}>重试</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* 设备基本信息 */}
        <View style={styles.deviceHeader}>
          <View style={styles.deviceIcon}>
            <Text style={styles.deviceIconText}>🤖</Text>
          </View>
          <View style={styles.deviceInfo}>
            <Text style={styles.deviceName}>{robotData.name}</Text>
            <Text style={styles.deviceModel}>{robotData.brand} {robotData.model}</Text>
            <Text style={[styles.deviceStatus, { color: robotData.status === DeviceStatus.WORKING ? '#2196F3' : '#4CAF50' }]}>
              {getStatusText(robotData.status)}
            </Text>
          </View>
        </View>

        {/* 当前状态 */}
        <View style={styles.statusSection}>
          <Text style={styles.sectionTitle}>当前状态</Text>
          <View style={styles.statusGrid}>
            <View style={styles.statusItem}>
              <Text style={styles.statusValue}>{robotData.battery}%</Text>
              <Text style={styles.statusLabel}>电量</Text>
            </View>
            <View style={styles.statusItem}>
              <Text style={styles.statusValue}>{robotData.cleanArea}m²</Text>
              <Text style={styles.statusLabel}>已清扫面积</Text>
            </View>
            <View style={styles.statusItem}>
              <Text style={styles.statusValue}>{robotData.cleanTime}min</Text>
              <Text style={styles.statusLabel}>清扫时长</Text>
            </View>
            <View style={styles.statusItem}>
              <Text style={styles.statusValue}>{getModeText(robotData.workMode)}</Text>
              <Text style={styles.statusLabel}>工作模式</Text>
            </View>
          </View>
        </View>

        {/* 耗材状态 */}
        <View style={styles.consumablesSection}>
          <Text style={styles.sectionTitle}>耗材状态</Text>
          <View style={styles.consumableItem}>
            <Text style={styles.consumableLabel}>主刷</Text>
            <View style={styles.progressBar}>
              <View style={[styles.progressFill, { width: `${robotData.mainBrushLife}%` }]} />
            </View>
            <Text style={styles.consumableValue}>{robotData.mainBrushLife}%</Text>
          </View>
          <View style={styles.consumableItem}>
            <Text style={styles.consumableLabel}>边刷</Text>
            <View style={styles.progressBar}>
              <View style={[styles.progressFill, { width: `${robotData.sideBrushLife}%` }]} />
            </View>
            <Text style={styles.consumableValue}>{robotData.sideBrushLife}%</Text>
          </View>
          <View style={styles.consumableItem}>
            <Text style={styles.consumableLabel}>滤网</Text>
            <View style={styles.progressBar}>
              <View style={[styles.progressFill, { width: `${robotData.filterLife}%` }]} />
            </View>
            <Text style={styles.consumableValue}>{robotData.filterLife}%</Text>
          </View>
        </View>

        {/* 控制按钮 */}
        {renderControlButtons()}

        {/* 清扫历史 */}
        {renderCleanHistory()}
      </ScrollView>

      {/* 控制中的遮罩 */}
      {controlling && (
        <View style={styles.controllingOverlay}>
          <ActivityIndicator size="large" color="#FFFFFF" />
          <Text style={styles.controllingText}>发送指令中...</Text>
        </View>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#666',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
  },
  errorText: {
    fontSize: 16,
    color: '#666',
    marginBottom: 16,
  },
  retryButton: {
    backgroundColor: '#2196F3',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  scrollView: {
    flex: 1,
  },
  deviceHeader: {
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    marginBottom: 12,
  },
  deviceIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#E3F2FD',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  deviceIconText: {
    fontSize: 32,
  },
  deviceInfo: {
    flex: 1,
  },
  deviceName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  deviceModel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  deviceStatus: {
    fontSize: 16,
    fontWeight: '600',
  },
  statusSection: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 16,
  },
  statusGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  statusItem: {
    width: '48%',
    alignItems: 'center',
    marginBottom: 16,
  },
  statusValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#2196F3',
    marginBottom: 4,
  },
  statusLabel: {
    fontSize: 12,
    color: '#666',
  },
  consumablesSection: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    marginBottom: 12,
  },
  consumableItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  consumableLabel: {
    width: 60,
    fontSize: 14,
    color: '#333',
  },
  progressBar: {
    flex: 1,
    height: 8,
    backgroundColor: '#E0E0E0',
    borderRadius: 4,
    marginHorizontal: 12,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#4CAF50',
    borderRadius: 4,
  },
  consumableValue: {
    width: 40,
    fontSize: 12,
    color: '#666',
    textAlign: 'right',
  },
  controlSection: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    marginBottom: 12,
  },
  controlButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  controlButton: {
    width: '48%',
    aspectRatio: 1,
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  controlButtonDisabled: {
    opacity: 0.5,
  },
  controlButtonText: {
    fontSize: 24,
    marginBottom: 8,
  },
  controlButtonLabel: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
  },
  historySection: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    marginBottom: 12,
  },
  historyItem: {
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
    paddingBottom: 12,
    marginBottom: 12,
  },
  historyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  historyDate: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  historyTime: {
    fontSize: 12,
    color: '#666',
  },
  historyDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  historyDetail: {
    fontSize: 12,
    color: '#888',
  },
  controllingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  controllingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#FFFFFF',
  },
});

export default RobotDetailScreen;