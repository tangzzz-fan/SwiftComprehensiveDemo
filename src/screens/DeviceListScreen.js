import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ActivityIndicator,
  Alert,
  RefreshControl
} from 'react-native';
import { getDeviceList, DeviceStatus, DeviceTypes } from '../data/mock-data';
import NativeDeviceController from '../specs/NativeDeviceController';

/**
 * 设备列表页面组件
 * 展示智能家居设备列表，支持点击跳转到设备详情页
 */
const DeviceListScreen = ({ navigation }) => {
  const [devices, setDevices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [useNativeAPI, setUseNativeAPI] = useState(true);

  // 加载设备列表
  const loadDevices = async () => {
    try {
      if (useNativeAPI) {
        // 使用原生API获取设备列表
        try {
          const deviceList = await NativeDeviceController.getDeviceList();
          setDevices(deviceList);
        } catch (nativeError) {
          console.warn('原生API调用失败，使用模拟数据:', nativeError);
          // 降级到模拟数据
          setUseNativeAPI(false);
          const deviceList = await getDeviceList();
          setDevices(deviceList);
        }
      } else {
        // 使用模拟数据
        const deviceList = await getDeviceList();
        setDevices(deviceList);
      }
    } catch (error) {
      Alert.alert('错误', '加载设备列表失败');
      console.error('Load devices error:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // 下拉刷新
  const onRefresh = async () => {
    setRefreshing(true);
    
    if (useNativeAPI) {
      try {
        // 先扫描设备
        await NativeDeviceController.scanDevices(5.0);
        // 然后获取设备列表
        await loadDevices();
      } catch (error) {
        console.warn('设备扫描失败:', error);
        await loadDevices();
      }
    } else {
      await loadDevices();
    }
  };

  // 页面初始化
  useEffect(() => {
    loadDevices();
  }, []);

  // 获取设备状态颜色
  const getStatusColor = (status) => {
    switch (status) {
      case DeviceStatus.ONLINE:
        return '#4CAF50';
      case DeviceStatus.WORKING:
        return '#2196F3';
      case DeviceStatus.OFFLINE:
        return '#9E9E9E';
      case DeviceStatus.ERROR:
        return '#F44336';
      default:
        return '#9E9E9E';
    }
  };

  // 获取设备状态文本
  const getStatusText = (status) => {
    switch (status) {
      case DeviceStatus.ONLINE:
        return '在线';
      case DeviceStatus.WORKING:
        return '工作中';
      case DeviceStatus.OFFLINE:
        return '离线';
      case DeviceStatus.IDLE:
        return '空闲';
      case DeviceStatus.ERROR:
        return '故障';
      default:
        return '未知';
    }
  };

  // 获取设备类型图标
  const getDeviceIcon = (type) => {
    switch (type) {
      case DeviceTypes.ROBOT_VACUUM:
        return '🤖';
      case DeviceTypes.SMART_LIGHT:
        return '💡';
      case DeviceTypes.AIR_CONDITIONER:
        return '❄️';
      case DeviceTypes.SMART_LOCK:
        return '🔒';
      case DeviceTypes.SECURITY_CAMERA:
        return '📹';
      default:
        return '📱';
    }
  };

  // 处理设备点击事件
  const handleDevicePress = async (device) => {
    if (device.type === DeviceTypes.ROBOT_VACUUM) {
      // 如果使用原生API，先尝试连接设备
      if (useNativeAPI && device.status !== DeviceStatus.ONLINE) {
        try {
          Alert.alert('连接中', '正在连接设备...');
          const result = await NativeDeviceController.connectDevice(device.id);
          if (result.success) {
            Alert.alert('成功', '设备连接成功');
            // 刷新设备状态
            await loadDevices();
          } else {
            Alert.alert('连接失败', result.message || '设备连接失败');
          }
        } catch (error) {
          console.warn('设备连接失败:', error);
          Alert.alert('连接失败', '设备连接失败');
        }
      }
      // 跳转到扫地机器人详情页
      navigation.navigate('RobotDetail', { deviceId: device.id, useNativeAPI });
    } else {
      // 其他设备暂时显示提示
      Alert.alert('提示', `${device.name} 详情页面开发中...`);
    }
  };

  // 渲染设备项
  const renderDeviceItem = ({ item }) => (
    <TouchableOpacity
      style={styles.deviceItem}
      onPress={() => handleDevicePress(item)}
      activeOpacity={0.7}
    >
      <View style={styles.deviceHeader}>
        <View style={styles.deviceIconContainer}>
          <Text style={styles.deviceIcon}>{getDeviceIcon(item.type)}</Text>
        </View>
        <View style={styles.deviceInfo}>
          <Text style={styles.deviceName}>{item.name}</Text>
          <Text style={styles.deviceRoom}>{item.room}</Text>
        </View>
        <View style={styles.deviceStatus}>
          <View style={[styles.statusDot, { backgroundColor: getStatusColor(item.status) }]} />
          <Text style={[styles.statusText, { color: getStatusColor(item.status) }]}>
            {getStatusText(item.status)}
          </Text>
        </View>
      </View>
      
      {/* 设备特定信息 */}
      <View style={styles.deviceDetails}>
        {item.type === DeviceTypes.ROBOT_VACUUM && (
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>电量: {item.battery}%</Text>
            <Text style={styles.detailLabel}>上次清扫: {item.lastClean}</Text>
          </View>
        )}
        {item.type === DeviceTypes.SMART_LIGHT && (
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>亮度: {item.brightness}%</Text>
            <Text style={styles.detailLabel}>色温: {item.temperature}K</Text>
          </View>
        )}
        {item.type === DeviceTypes.AIR_CONDITIONER && (
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>温度: {item.temperature}°C</Text>
            <Text style={styles.detailLabel}>模式: {item.mode}</Text>
          </View>
        )}
        {item.type === DeviceTypes.SMART_LOCK && (
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>电量: {item.batteryLevel}%</Text>
            <Text style={styles.detailLabel}>状态: {item.lockStatus === 'locked' ? '已锁定' : '已解锁'}</Text>
          </View>
        )}
        {item.type === DeviceTypes.SECURITY_CAMERA && (
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>分辨率: {item.resolution}</Text>
            <Text style={styles.detailLabel}>夜视: {item.nightVision ? '开启' : '关闭'}</Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );

  // 加载中状态
  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#2196F3" />
        <Text style={styles.loadingText}>加载设备列表...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>智能家居</Text>
        <Text style={styles.headerSubtitle}>共 {devices.length} 个设备</Text>
      </View>
      
      <FlatList
        data={devices}
        renderItem={renderDeviceItem}
        keyExtractor={(item) => item.id}
        style={styles.deviceList}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#2196F3']}
            tintColor="#2196F3"
          />
        }
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        contentContainerStyle={styles.listContent}
      />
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
  header: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#666',
  },
  deviceList: {
    flex: 1,
  },
  listContent: {
    padding: 16,
  },
  deviceItem: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  deviceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  deviceIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#F0F0F0',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  deviceIcon: {
    fontSize: 24,
  },
  deviceInfo: {
    flex: 1,
  },
  deviceName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  deviceRoom: {
    fontSize: 14,
    color: '#666',
  },
  deviceStatus: {
    alignItems: 'flex-end',
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginBottom: 4,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '500',
  },
  deviceDetails: {
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
    paddingTop: 12,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  detailLabel: {
    fontSize: 12,
    color: '#888',
  },
  separator: {
    height: 12,
  },
});

export default DeviceListScreen;