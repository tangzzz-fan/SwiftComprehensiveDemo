/**
 * 智能家居设备模拟数据
 * 用于里程碑1的UI原型开发
 */

// 设备类型枚举
export const DeviceTypes = {
  ROBOT_VACUUM: 'robot_vacuum',
  SMART_LIGHT: 'smart_light',
  AIR_CONDITIONER: 'air_conditioner',
  SMART_LOCK: 'smart_lock',
  SECURITY_CAMERA: 'security_camera'
};

// 设备状态枚举
export const DeviceStatus = {
  ONLINE: 'online',
  OFFLINE: 'offline',
  WORKING: 'working',
  IDLE: 'idle',
  ERROR: 'error'
};

// 扫地机器人工作模式
export const RobotModes = {
  AUTO: 'auto',
  SPOT: 'spot',
  EDGE: 'edge',
  RETURN: 'return',
  PAUSE: 'pause'
};

// 模拟设备数据
export const mockDevices = [
  {
    id: '001',
    name: '小米扫地机器人',
    type: DeviceTypes.ROBOT_VACUUM,
    status: DeviceStatus.WORKING,
    room: '客厅',
    battery: 85,
    lastClean: '2024-01-15 14:30',
    workMode: RobotModes.AUTO,
    cleanArea: 45.6,
    cleanTime: 28,
    icon: 'robot-vacuum',
    brand: 'Xiaomi',
    model: 'Mi Robot Vacuum 2'
  },
  {
    id: '002',
    name: '飞利浦智能灯泡',
    type: DeviceTypes.SMART_LIGHT,
    status: DeviceStatus.ONLINE,
    room: '卧室',
    brightness: 75,
    color: '#FFD700',
    temperature: 3000,
    icon: 'lightbulb',
    brand: 'Philips',
    model: 'Hue White and Color'
  },
  {
    id: '003',
    name: '格力智能空调',
    type: DeviceTypes.AIR_CONDITIONER,
    status: DeviceStatus.IDLE,
    room: '主卧',
    temperature: 26,
    mode: 'cool',
    fanSpeed: 'auto',
    icon: 'air-conditioner',
    brand: 'Gree',
    model: 'Smart AC Pro'
  },
  {
    id: '004',
    name: '小米智能门锁',
    type: DeviceTypes.SMART_LOCK,
    status: DeviceStatus.ONLINE,
    room: '玄关',
    batteryLevel: 92,
    lockStatus: 'locked',
    lastAccess: '2024-01-15 18:45',
    icon: 'lock',
    brand: 'Xiaomi',
    model: 'Smart Door Lock Pro'
  },
  {
    id: '005',
    name: '海康威视摄像头',
    type: DeviceTypes.SECURITY_CAMERA,
    status: DeviceStatus.ONLINE,
    room: '门口',
    resolution: '1080P',
    nightVision: true,
    motionDetection: true,
    icon: 'camera',
    brand: 'Hikvision',
    model: 'Smart Camera C6'
  }
];

// 扫地机器人详细信息
export const robotDetailData = {
  id: '001',
  name: '小米扫地机器人',
  brand: 'Xiaomi',
  model: 'Mi Robot Vacuum 2',
  status: DeviceStatus.WORKING,
  battery: 85,
  workMode: RobotModes.AUTO,
  cleanArea: 45.6,
  cleanTime: 28,
  totalCleanTime: 156,
  totalCleanArea: 2340.5,
  mainBrushLife: 78,
  sideBrushLife: 65,
  filterLife: 82,
  lastMaintenance: '2024-01-10',
  cleanHistory: [
    {
      date: '2024-01-15',
      time: '14:30-15:15',
      area: 45.6,
      duration: 45,
      mode: RobotModes.AUTO
    },
    {
      date: '2024-01-14',
      time: '10:20-11:05',
      area: 42.3,
      duration: 45,
      mode: RobotModes.AUTO
    },
    {
      date: '2024-01-13',
      time: '15:10-15:35',
      area: 18.2,
      duration: 25,
      mode: RobotModes.SPOT
    }
  ],
  currentLocation: {
    x: 125,
    y: 230
  },
  mapData: {
    rooms: [
      { id: 'living', name: '客厅', area: 25.6 },
      { id: 'bedroom', name: '卧室', area: 15.2 },
      { id: 'kitchen', name: '厨房', area: 8.5 }
    ],
    cleanedAreas: ['living', 'kitchen'],
    currentRoom: 'bedroom'
  }
};

// 房间列表
export const rooms = [
  { id: 'living', name: '客厅', deviceCount: 2 },
  { id: 'bedroom', name: '卧室', deviceCount: 1 },
  { id: 'kitchen', name: '厨房', deviceCount: 0 },
  { id: 'bathroom', name: '卫生间', deviceCount: 0 },
  { id: 'study', name: '书房', deviceCount: 1 },
  { id: 'entrance', name: '玄关', deviceCount: 1 }
];

// 获取设备列表的函数
export const getDeviceList = () => {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve(mockDevices);
    }, 500);
  });
};

// 根据ID获取设备详情
export const getDeviceById = (deviceId) => {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (deviceId === '001') {
        resolve(robotDetailData);
      } else {
        const device = mockDevices.find(d => d.id === deviceId);
        if (device) {
          resolve(device);
        } else {
          reject(new Error('Device not found'));
        }
      }
    }, 300);
  });
};

// 控制设备的函数
export const controlDevice = (deviceId, action, params = {}) => {
  return new Promise((resolve) => {
    setTimeout(() => {
      console.log(`控制设备 ${deviceId}: ${action}`, params);
      resolve({ success: true, message: '操作成功' });
    }, 1000);
  });
};