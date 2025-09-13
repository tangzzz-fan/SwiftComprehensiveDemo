import React, { useEffect } from 'react';
import { StatusBar } from 'react-native';
import AppNavigator from './src/navigation/AppNavigator';
import { initializePlugins } from './src/utils/PluginInitializer';

/**
 * 智能家居React Native应用主组件
 * 里程碑1：UI原型构建完成
 * 里程碑2：Turbo Module集成完成
 * 里程碑3：插件化架构完成
 */
function App(): React.JSX.Element {
    useEffect(() => {
        // 应用启动时初始化插件系统
        const initPlugins = async () => {
            try {
                console.log('[App] 开始初始化插件系统...');
                await initializePlugins();
                console.log('[App] 插件系统初始化完成');
            } catch (error) {
                console.error('[App] 插件系统初始化失败:', error);
                // 插件系统初始化失败不应该阻止应用启动
            }
        };
        
        initPlugins();
    }, []);

    return (
        <>
            <StatusBar
                barStyle="dark-content"
                backgroundColor="#FFFFFF"
            />
            <AppNavigator />
        </>
    );
}

export default App;