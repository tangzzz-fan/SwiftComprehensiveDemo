#!/usr/bin/env node
/**
 * 插件Bundle构建脚本
 * 用于将插件打包成独立的Bundle文件，支持动态加载
 * @author SwiftUI Module Team
 * @version 1.0.0
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// 配置
const CONFIG = {
  // 插件源码目录
  pluginsDir: path.resolve(__dirname, '../src/plugins'),
  // Bundle输出目录
  outputDir: path.resolve(__dirname, '../dist/plugins'),
  // Metro配置文件
  metroConfig: path.resolve(__dirname, '../metro.config.js'),
  // 临时目录
  tempDir: path.resolve(__dirname, '../temp'),
  // 支持的插件文件扩展名
  supportedExtensions: ['.js', '.jsx', '.ts', '.tsx'],
};

/**
 * 插件构建器类
 */
class PluginBuilder {
  constructor() {
    this.plugins = [];
    this.buildResults = [];
  }

  /**
   * 构建所有插件
   */
  async buildAll() {
    console.log('🚀 开始构建插件Bundle...');
    
    try {
      // 扫描插件
      await this.scanPlugins();
      
      // 准备构建环境
      await this.prepareBuildEnvironment();
      
      // 构建每个插件
      for (const plugin of this.plugins) {
        await this.buildPlugin(plugin);
      }
      
      // 生成插件清单
      await this.generateManifest();
      
      // 清理临时文件
      await this.cleanup();
      
      console.log('✅ 插件Bundle构建完成!');
      this.printBuildSummary();
      
    } catch (error) {
      console.error('❌ 插件Bundle构建失败:', error);
      process.exit(1);
    }
  }

  /**
   * 扫描插件目录
   */
  async scanPlugins() {
    console.log('📂 扫描插件目录...');
    
    if (!fs.existsSync(CONFIG.pluginsDir)) {
      throw new Error(`插件目录不存在: ${CONFIG.pluginsDir}`);
    }
    
    const files = fs.readdirSync(CONFIG.pluginsDir);
    
    for (const file of files) {
      const filePath = path.join(CONFIG.pluginsDir, file);
      const stat = fs.statSync(filePath);
      
      if (stat.isFile() && this.isSupportedFile(file)) {
        const plugin = await this.parsePlugin(filePath);
        if (plugin) {
          this.plugins.push(plugin);
          console.log(`  ✓ 发现插件: ${plugin.name} (${plugin.id})`);
        }
      }
    }
    
    console.log(`📦 共发现 ${this.plugins.length} 个插件`);
  }

  /**
   * 检查文件是否为支持的插件文件
   */
  isSupportedFile(filename) {
    return CONFIG.supportedExtensions.some(ext => filename.endsWith(ext));
  }

  /**
   * 解析插件文件
   */
  async parsePlugin(filePath) {
    try {
      const content = fs.readFileSync(filePath, 'utf8');
      
      // 简单的插件信息提取（实际项目中可能需要更复杂的解析）
      const pluginIdMatch = content.match(/id:\s*['"]([^'"]+)['"]/);  
      const pluginNameMatch = content.match(/name:\s*['"]([^'"]+)['"]/);  
      const pluginVersionMatch = content.match(/version:\s*['"]([^'"]+)['"]/);  
      
      if (!pluginIdMatch || !pluginNameMatch) {
        console.warn(`⚠️  跳过无效插件文件: ${path.basename(filePath)}`);
        return null;
      }
      
      return {
        id: pluginIdMatch[1],
        name: pluginNameMatch[1],
        version: pluginVersionMatch ? pluginVersionMatch[1] : '1.0.0',
        filePath,
        filename: path.basename(filePath),
        outputPath: null, // 将在构建时设置
      };
    } catch (error) {
      console.error(`❌ 解析插件文件失败: ${filePath}`, error);
      return null;
    }
  }

  /**
   * 准备构建环境
   */
  async prepareBuildEnvironment() {
    console.log('🔧 准备构建环境...');
    
    // 创建输出目录
    if (!fs.existsSync(CONFIG.outputDir)) {
      fs.mkdirSync(CONFIG.outputDir, { recursive: true });
    }
    
    // 创建临时目录
    if (!fs.existsSync(CONFIG.tempDir)) {
      fs.mkdirSync(CONFIG.tempDir, { recursive: true });
    }
    
    console.log(`  ✓ 输出目录: ${CONFIG.outputDir}`);
    console.log(`  ✓ 临时目录: ${CONFIG.tempDir}`);
  }

  /**
   * 构建单个插件
   */
  async buildPlugin(plugin) {
    console.log(`🔨 构建插件: ${plugin.name}...`);
    
    try {
      // 设置输出路径
      plugin.outputPath = path.join(CONFIG.outputDir, `${plugin.id}.bundle.js`);
      
      // 创建临时入口文件
      const tempEntryPath = path.join(CONFIG.tempDir, `${plugin.id}.entry.js`);
      const entryContent = this.generateEntryContent(plugin);
      fs.writeFileSync(tempEntryPath, entryContent);
      
      // 使用Metro构建Bundle
      const buildCommand = [
        'npx', 'react-native', 'bundle',
        '--platform', 'ios',
        '--dev', 'false',
        '--entry-file', tempEntryPath,
        '--bundle-output', plugin.outputPath,
        '--assets-dest', path.dirname(plugin.outputPath),
        '--config', CONFIG.metroConfig,
        '--reset-cache'
      ].join(' ');
      
      console.log(`  📦 执行构建命令: ${buildCommand}`);
      execSync(buildCommand, { 
        stdio: 'pipe',
        cwd: path.resolve(__dirname, '..'),
      });
      
      // 验证构建结果
      if (fs.existsSync(plugin.outputPath)) {
        const stats = fs.statSync(plugin.outputPath);
        console.log(`  ✅ 构建成功: ${plugin.outputPath} (${this.formatFileSize(stats.size)})`);
        
        this.buildResults.push({
          ...plugin,
          success: true,
          size: stats.size,
          buildTime: new Date().toISOString(),
        });
      } else {
        throw new Error('Bundle文件未生成');
      }
      
    } catch (error) {
      console.error(`  ❌ 构建失败: ${plugin.name}`, error.message);
      
      this.buildResults.push({
        ...plugin,
        success: false,
        error: error.message,
        buildTime: new Date().toISOString(),
      });
    }
  }

  /**
   * 生成插件入口文件内容
   */
  generateEntryContent(plugin) {
    return `
// 插件Bundle入口文件 - ${plugin.name}
// 自动生成，请勿手动修改

import plugin from '${plugin.filePath}';

// 导出插件
if (typeof global !== 'undefined') {
  global.__PLUGIN_${plugin.id.toUpperCase().replace(/[^A-Z0-9]/g, '_')}__ = plugin;
}

export default plugin;
`;
  }

  /**
   * 生成插件清单文件
   */
  async generateManifest() {
    console.log('📋 生成插件清单...');
    
    const manifest = {
      version: '1.0.0',
      buildTime: new Date().toISOString(),
      plugins: this.buildResults.filter(result => result.success).map(result => ({
        id: result.id,
        name: result.name,
        version: result.version,
        bundleUrl: `./plugins/${result.id}.bundle.js`,
        size: result.size,
        buildTime: result.buildTime,
      })),
      buildSummary: {
        total: this.plugins.length,
        success: this.buildResults.filter(r => r.success).length,
        failed: this.buildResults.filter(r => !r.success).length,
      }
    };
    
    const manifestPath = path.join(CONFIG.outputDir, 'manifest.json');
    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
    
    console.log(`  ✓ 清单文件: ${manifestPath}`);
  }

  /**
   * 清理临时文件
   */
  async cleanup() {
    console.log('🧹 清理临时文件...');
    
    if (fs.existsSync(CONFIG.tempDir)) {
      fs.rmSync(CONFIG.tempDir, { recursive: true, force: true });
      console.log(`  ✓ 已清理: ${CONFIG.tempDir}`);
    }
  }

  /**
   * 打印构建摘要
   */
  printBuildSummary() {
    console.log('\n📊 构建摘要:');
    console.log(`  总插件数: ${this.plugins.length}`);
    console.log(`  构建成功: ${this.buildResults.filter(r => r.success).length}`);
    console.log(`  构建失败: ${this.buildResults.filter(r => !r.success).length}`);
    
    const successResults = this.buildResults.filter(r => r.success);
    if (successResults.length > 0) {
      console.log('\n✅ 成功构建的插件:');
      successResults.forEach(result => {
        console.log(`  • ${result.name} (${this.formatFileSize(result.size)})`);
      });
    }
    
    const failedResults = this.buildResults.filter(r => !r.success);
    if (failedResults.length > 0) {
      console.log('\n❌ 构建失败的插件:');
      failedResults.forEach(result => {
        console.log(`  • ${result.name}: ${result.error}`);
      });
    }
  }

  /**
   * 格式化文件大小
   */
  formatFileSize(bytes) {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }
}

// 主函数
async function main() {
  const builder = new PluginBuilder();
  await builder.buildAll();
}

// 如果直接运行此脚本
if (require.main === module) {
  main().catch(error => {
    console.error('构建脚本执行失败:', error);
    process.exit(1);
  });
}

module.exports = { PluginBuilder, CONFIG };