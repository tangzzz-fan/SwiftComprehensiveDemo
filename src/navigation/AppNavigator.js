import React, { useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { TouchableOpacity, Text, StyleSheet } from 'react-native';
import DeviceListScreen from '../screens/DeviceListScreen';
import RobotDetailScreen from '../screens/RobotDetailScreen';
import PluginManager from '../components/PluginManager';

const Stack = createNativeStackNavigator();

/**
 * 应用导航配置
 * 配置React Navigation实现页面跳转
 */
const AppNavigator = () => {
  const [showPluginManager, setShowPluginManager] = useState(false);

  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName="DeviceList"
        screenOptions={{
          headerStyle: {
            backgroundColor: '#FFFFFF',
          },
          headerTintColor: '#333',
          headerTitleStyle: {
            fontWeight: 'bold',
            fontSize: 18,
          },
          headerShadowVisible: true,
        }}
      >
        <Stack.Screen
          name="DeviceList"
          component={DeviceListScreen}
          options={{
            title: '智能家居',
            headerLargeTitle: true,
            headerRight: () => (
              <TouchableOpacity
                style={styles.pluginButton}
                onPress={() => setShowPluginManager(true)}
              >
                <Text style={styles.pluginButtonText}>🔌</Text>
              </TouchableOpacity>
            ),
          }}
        />
        <Stack.Screen
          name="RobotDetail"
          component={RobotDetailScreen}
          options={{
            title: '设备详情',
            headerBackTitle: '返回',
          }}
        />
      </Stack.Navigator>
      
      {/* 插件管理器模态框 */}
      <PluginManager
        visible={showPluginManager}
        onClose={() => setShowPluginManager(false)}
      />
    </NavigationContainer>
  );
};

const styles = StyleSheet.create({
  pluginButton: {
    marginRight: 16,
    padding: 8,
  },
  pluginButtonText: {
    fontSize: 20,
  },
});

export default AppNavigator;