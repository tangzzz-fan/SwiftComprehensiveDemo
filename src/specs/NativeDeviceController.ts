import type { TurboModule } from 'react-native';
import { TurboModuleRegistry } from 'react-native';

// 设备类型枚举
export enum DeviceType {
  ROBOT_VACUUM = 'robot_vacuum',
  AIR_PURIFIER = 'air_purifier',
  SMART_LIGHT = 'smart_light',
  SMART_PLUG = 'smart_plug',
  TEMPERATURE_SENSOR = 'temperature_sensor',
}

// 设备状态枚举
export enum DeviceStatus {
  ONLINE = 'online',
  OFFLINE = 'offline',
  CONNECTING = 'connecting',
  ERROR = 'error',
}

// 设备信息接口
export interface DeviceInfo {
  id: string;
  name: string;
  type: DeviceType;
  status: DeviceStatus;
  batteryLevel?: number;
  firmwareVersion?: string;
  lastSeen: number;
  roomId?: string;
}

// 扫地机器人控制命令
export interface RobotCommand {
  action: 'start' | 'pause' | 'stop' | 'return_home' | 'spot_clean';
  roomId?: string;
  coordinates?: { x: number; y: number };
}

// 设备控制结果
export interface ControlResult {
  success: boolean;
  message?: string;
  data?: any;
}

// 扫描结果
export interface ScanResult {
  devices: DeviceInfo[];
  scanDuration: number;
}

// Turbo Module 接口定义
export interface Spec extends TurboModule {
  // 设备扫描
  scanDevices(timeout?: number): Promise<ScanResult>;
  
  // 获取设备列表
  getDeviceList(): Promise<DeviceInfo[]>;
  
  // 获取单个设备信息
  getDeviceInfo(deviceId: string): Promise<DeviceInfo | null>;
  
  // 连接设备
  connectDevice(deviceId: string): Promise<ControlResult>;
  
  // 断开设备连接
  disconnectDevice(deviceId: string): Promise<ControlResult>;
  
  // 控制扫地机器人
  controlRobot(deviceId: string, command: RobotCommand): Promise<ControlResult>;
  
  // 获取扫地机器人状态
  getRobotStatus(deviceId: string): Promise<{
    isRunning: boolean;
    currentMode: string;
    batteryLevel: number;
    cleaningArea: number;
    cleaningTime: number;
    errorCode?: string;
  } | null>;
  
  // 获取清扫历史
  getCleaningHistory(deviceId: string, limit?: number): Promise<Array<{
    id: string;
    startTime: number;
    endTime: number;
    cleaningArea: number;
    cleaningTime: number;
    mode: string;
  }>>;
  
  // 设置设备属性
  setDeviceProperty(deviceId: string, property: string, value: any): Promise<ControlResult>;
  
  // 获取设备属性
  getDeviceProperty(deviceId: string, property: string): Promise<any>;
  
  // 添加设备状态监听
  addDeviceStatusListener(deviceId: string): Promise<boolean>;
  
  // 移除设备状态监听
  removeDeviceStatusListener(deviceId: string): Promise<boolean>;
  
  // 获取网络状态
  getNetworkStatus(): Promise<{
    isConnected: boolean;
    signalStrength: number;
    networkType: string;
  }>;
  
  // 同步方法：获取当前时间戳
  getCurrentTimestamp(): number;
  
  // 同步方法：检查设备是否在线
  isDeviceOnline(deviceId: string): boolean;
}

// 导出Turbo Module实例
export default TurboModuleRegistry.getEnforcing<Spec>('NativeDeviceController');

// 事件类型定义（用于原生事件发送）
export interface DeviceEvents {
  onDeviceStatusChanged: {
    deviceId: string;
    status: DeviceStatus;
    timestamp: number;
  };
  
  onDeviceDiscovered: {
    device: DeviceInfo;
  };
  
  onDeviceLost: {
    deviceId: string;
    timestamp: number;
  };
  
  onRobotCleaningUpdate: {
    deviceId: string;
    progress: number;
    area: number;
    time: number;
  };
  
  onDeviceError: {
    deviceId: string;
    errorCode: string;
    errorMessage: string;
    timestamp: number;
  };
}