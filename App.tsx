import React from 'react';
import {
    SafeAreaView,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    useColorScheme,
    View,
    TouchableOpacity,
    Alert,
} from 'react-native';

import {
    Colors,
} from 'react-native/Libraries/NewAppScreen';

interface DemoItem {
    id: string;
    title: string;
    description: string;
    iconName: string;
    isAvailable: boolean;
}

const reactNativeDemos: DemoItem[] = [
    {
        id: "smart_home_devices",
        title: "智能家居设备",
        description: "设备控制面板和状态监控",
        iconName: "house.fill",
        isAvailable: true,
    },
    {
        id: "device_categories",
        title: "设备分类管理",
        description: "按类型管理智能设备",
        iconName: "square.grid.2x2.fill",
        isAvailable: true,
    },
    {
        id: "real_time_monitor",
        title: "实时状态监控",
        description: "设备状态实时更新显示",
        iconName: "chart.line.uptrend.xyaxis",
        isAvailable: true,
    },
    {
        id: "plugin_loading",
        title: "插件化加载",
        description: "动态加载设备控制插件",
        iconName: "puzzlepiece.extension.fill",
        isAvailable: false,
    }
];

function App(): React.JSX.Element {
    const isDarkMode = useColorScheme() === 'dark';

    // 使用与iOS原生页面相同的背景色
    const backgroundStyle = {
        backgroundColor: isDarkMode ? '#1C1C1E' : '#F2F2F7', // systemGroupedBackground 的近似值
        flex: 1,
    };

    const handleDemoPress = (demo: DemoItem) => {
        if (!demo.isAvailable) {
            Alert.alert("功能暂未开放", "该功能正在开发中，敬请期待");
            return;
        }
        
        Alert.alert(demo.title, demo.description);
    };

    const renderDemoItem = (demo: DemoItem) => (
        <TouchableOpacity
            key={demo.id}
            style={[
                styles.demoItem,
                { backgroundColor: isDarkMode ? '#2C2C2E' : '#FFFFFF' }, // systemBackground 的近似值
                !demo.isAvailable && styles.disabledItem
            ]}
            onPress={() => handleDemoPress(demo)}
            disabled={!demo.isAvailable}
        >
            <View style={styles.demoContent}>
                <Text style={[
                    styles.demoTitle,
                    { color: isDarkMode ? '#FFFFFF' : '#000000' },
                    !demo.isAvailable && styles.disabledText
                ]}>
                    {demo.title}
                </Text>
                <Text style={[
                    styles.demoDescription,
                    { color: isDarkMode ? '#8E8E93' : '#3C3C43' },
                    !demo.isAvailable && styles.disabledText
                ]}>
                    {demo.description}
                </Text>
            </View>
            {!demo.isAvailable && (
                <View style={styles.comingSoonBadge}>
                    <Text style={styles.comingSoonText}>敬请期待</Text>
                </View>
            )}
        </TouchableOpacity>
    );

    return (
        <View style={backgroundStyle}>
            <StatusBar
                barStyle={isDarkMode ? 'light-content' : 'dark-content'}
                backgroundColor={backgroundStyle.backgroundColor}
            />
            <ScrollView
                contentInsetAdjustmentBehavior="automatic"
                style={backgroundStyle}
                showsVerticalScrollIndicator={false}
            >
                <View style={styles.container}>
                    <Text style={[
                        styles.headerTitle,
                        { color: isDarkMode ? '#FFFFFF' : '#000000' }
                    ]}>
                        React Native 功能演示
                    </Text>
                    <Text style={[
                        styles.headerSubtitle,
                        { color: isDarkMode ? '#8E8E93' : '#3C3C43' }
                    ]}>
                        探索智能家居设备管理功能
                    </Text>
                    
                    <View style={styles.demoList}>
                        {reactNativeDemos.map(renderDemoItem)}
                    </View>
                </View>
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 16,
    },
    headerTitle: {
        fontSize: 28,
        fontWeight: '700',
        marginBottom: 8,
        textAlign: 'center',
    },
    headerSubtitle: {
        fontSize: 16,
        fontWeight: '400',
        marginBottom: 24,
        textAlign: 'center',
    },
    demoList: {
        gap: 12,
    },
    demoItem: {
        borderRadius: 12,
        padding: 16,
        marginBottom: 12,
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 2,
        },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    disabledItem: {
        opacity: 0.6,
    },
    demoContent: {
        flex: 1,
    },
    demoTitle: {
        fontSize: 18,
        fontWeight: '600',
        marginBottom: 4,
    },
    demoDescription: {
        fontSize: 14,
        fontWeight: '400',
        lineHeight: 20,
    },
    disabledText: {
        opacity: 0.7,
    },
    comingSoonBadge: {
        position: 'absolute',
        top: 8,
        right: 8,
        backgroundColor: '#FF6B6B',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 12,
    },
    comingSoonText: {
        color: '#FFFFFF',
        fontSize: 10,
        fontWeight: '600',
    },
});

export default App;