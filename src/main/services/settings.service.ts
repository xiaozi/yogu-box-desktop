import { app } from 'electron';
import * as fs from 'fs';
import * as path from 'path';

/**
 * 设置服务类
 * 管理应用配置，包括 API Key 等敏感信息
 */
class SettingsService {
    private settingsPath: string;
    private settings: Record<string, any> = {};

    constructor() {
        // 设置文件存储在用户数据目录
        const userDataPath = app.getPath('userData');
        this.settingsPath = path.join(userDataPath, 'settings.json');
        this.loadSettings();
    }

    /**
     * 加载设置
     */
    private loadSettings() {
        try {
            if (fs.existsSync(this.settingsPath)) {
                const data = fs.readFileSync(this.settingsPath, 'utf-8');
                this.settings = JSON.parse(data);
                console.log('[SettingsService] Settings loaded');
            } else {
                console.log('[SettingsService] No settings file found, using defaults');
                this.settings = {};
            }
        } catch (error) {
            console.error('[SettingsService] Error loading settings:', error);
            this.settings = {};
        }
    }

    /**
     * 保存设置
     */
    private saveSettings() {
        try {
            fs.writeFileSync(this.settingsPath, JSON.stringify(this.settings, null, 2), 'utf-8');
            console.log('[SettingsService] Settings saved');
        } catch (error) {
            console.error('[SettingsService] Error saving settings:', error);
            throw new Error('Failed to save settings');
        }
    }

    /**
     * 获取设置值
     */
    get(key: string): any {
        return this.settings[key];
    }

    /**
     * 获取所有设置
     */
    getAll(): Record<string, any> {
        return { ...this.settings };
    }

    /**
     * 设置值
     */
    set(key: string, value: any): void {
        this.settings[key] = value;
        this.saveSettings();
    }

    /**
     * 批量设置
     */
    setMultiple(values: Record<string, any>): void {
        Object.assign(this.settings, values);
        this.saveSettings();
    }

    /**
     * 删除设置
     */
    delete(key: string): void {
        delete this.settings[key];
        this.saveSettings();
    }

    /**
     * 获取 DashScope API Key
     */
    getDashScopeApiKey(): string {
        return this.settings.dashScopeApiKey || '';
    }

    /**
     * 设置 DashScope API Key
     */
    setDashScopeApiKey(apiKey: string): void {
        this.set('dashScopeApiKey', apiKey);
    }
}

// 导出单例实例
export const settingsService = new SettingsService();
