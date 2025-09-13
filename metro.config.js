const {getDefaultConfig, mergeConfig} = require('@react-native/metro-config');
const path = require('path');

/**
 * Metro configuration
 * https://facebook.github.io/metro/docs/configuration
 *
 * @type {import('metro-config').MetroConfig}
 */
const config = {
  // 解析器配置
  resolver: {
    // 支持的文件扩展名
    sourceExts: ['js', 'jsx', 'ts', 'tsx', 'json'],
    // 资源文件扩展名
    assetExts: ['png', 'jpg', 'jpeg', 'gif', 'svg', 'ttf', 'otf', 'woff', 'woff2'],
    // 平台特定文件
    platforms: ['ios', 'android', 'native', 'web'],
    // 别名配置
    alias: {
      '@': path.resolve(__dirname, 'src'),
      '@components': path.resolve(__dirname, 'src/components'),
      '@screens': path.resolve(__dirname, 'src/screens'),
      '@utils': path.resolve(__dirname, 'src/utils'),
      '@specs': path.resolve(__dirname, 'src/specs'),
      '@plugins': path.resolve(__dirname, 'src/plugins'),
    },
  },
  
  // 转换器配置
  transformer: {
    // 启用内联requires优化
    inlineRequires: true,
    // 异步require支持
    asyncRequireModulePath: require.resolve('metro-runtime/src/modules/asyncRequire'),
    // 获取转换选项
    getTransformOptions: async () => ({
      transform: {
        // 启用实验性导入支持
        experimentalImportSupport: false,
        // 启用内联requires
        inlineRequires: true,
      },
    }),
  },
  
  // 序列化器配置 - 支持代码分割
  serializer: {
    // 创建模块ID映射
    createModuleIdFactory: function() {
      const fileToIdMap = new Map();
      let nextId = 0;
      return (path) => {
        if (!fileToIdMap.has(path)) {
          fileToIdMap.set(path, nextId++);
        }
        return fileToIdMap.get(path);
      };
    },
    
    // 自定义序列化器 - 支持Bundle分包
    customSerializer: (entryPoint, preModules, graph, options) => {
      // 基础Bundle包含核心模块
      const baseModules = [];
      // 插件Bundle包含可选模块
      const pluginModules = [];
      
      // 分离核心模块和插件模块
      for (const module of graph.dependencies.values()) {
        const modulePath = module.path;
        
        // 核心模块判断
        if (
          modulePath.includes('react-native') ||
          modulePath.includes('react-navigation') ||
          modulePath.includes('/src/components/') ||
          modulePath.includes('/src/utils/') ||
          modulePath.includes('/src/specs/')
        ) {
          baseModules.push(module);
        }
        // 插件模块判断
        else if (
          modulePath.includes('/src/plugins/') ||
          modulePath.includes('/src/screens/')
        ) {
          pluginModules.push(module);
        }
        // 默认归入基础模块
        else {
          baseModules.push(module);
        }
      }
      
      // 使用默认序列化器
      const {processModules} = require('metro/src/DeltaBundler/Serializers/baseJSBundle');
      return processModules(
        [...preModules, ...baseModules],
        {
          ...options,
          runBeforeMainModule: [
            // 插件加载器
            require.resolve('./src/utils/PluginLoader.js'),
          ],
        }
      );
    },
  },
  
  // 监视器配置
  watcher: {
    // 额外监视目录
    additionalExts: ['ts', 'tsx'],
    // 忽略模式
    ignorePattern: /(__tests__|node_modules|ios\/build|android\/build)/,
  },
  
  // 缓存配置
  cacheStores: [
    {
      name: 'FileStore',
      options: {
        root: path.join(__dirname, '.metro-cache'),
      },
    },
  ],
  
  // 项目根目录
  projectRoot: __dirname,
  
  // 监视文件夹
  watchFolders: [
    path.resolve(__dirname, 'src'),
    path.resolve(__dirname, 'ios'),
  ],
};

module.exports = mergeConfig(getDefaultConfig(__dirname), config);