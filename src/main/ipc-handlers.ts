import { ipcMain, shell, nativeTheme } from 'electron';
import { assetService } from './services/asset.service';
import { fileImportService } from './services/file-import.service';
import { collectionService } from './services/collection.service';
import { tagService } from './services/tag.service';
import { settingsService } from './services/settings.service';
import { aiService } from './services/ai.service';
import { articleService } from './services/article.service';
import { getMainWindow } from './main';

/**
 * 注册所有 IPC 处理器
 */
export function registerIpcHandlers() {
    // 获取图片列表
    ipcMain.handle('asset:getImages', async (_, options) => {
        try {
            const data = await assetService.getImages(options);
            return {
                success: true,
                data,
            };
        } catch (error) {
            console.error('[IPC] Error getting images:', error);
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error',
            };
        }
    });

    // 获取所有类型的资源列表
    ipcMain.handle('asset:getAll', async (_, options) => {
        try {
            const data = await assetService.getAllAssets(options);
            return {
                success: true,
                data,
            };
        } catch (error) {
            console.error('[IPC] Error getting all assets:', error);
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error',
            };
        }
    });

    // 根据 ID 获取资源
    ipcMain.handle('asset:getById', async (_, id: number) => {
        try {
            const data = await assetService.getAssetById(id);
            return {
                success: true,
                data,
            };
        } catch (error) {
            console.error('[IPC] Error getting asset:', error);
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error',
            };
        }
    });

    // 搜索资源
    ipcMain.handle('asset:search', async (_, query: string, assetType?: string) => {
        try {
            const data = await assetService.searchAssets(query, assetType);
            return {
                success: true,
                data,
            };
        } catch (error) {
            console.error('[IPC] Error searching assets:', error);
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error',
            };
        }
    });

    // 切换收藏状态
    ipcMain.handle('asset:toggleFavorite', async (_, id: number) => {
        try {
            await assetService.toggleFavorite(id);
            return {
                success: true,
            };
        } catch (error) {
            console.error('[IPC] Error toggling favorite:', error);
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error',
            };
        }
    });

    // 更新评分
    ipcMain.handle('asset:updateRating', async (_, id: number, rating: number) => {
        try {
            await assetService.updateRating(id, rating);
            return {
                success: true,
            };
        } catch (error) {
            console.error('[IPC] Error updating rating:', error);
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error',
            };
        }
    });

    // 获取统计信息
    ipcMain.handle('asset:getStats', async () => {
        try {
            const data = await assetService.getStats();
            return {
                success: true,
                data,
            };
        } catch (error) {
            console.error('[IPC] Error getting stats:', error);
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error',
            };
        }
    });

    // 获取所有资源计数
    ipcMain.handle('asset:countAll', async () => {
        try {
            const count = await assetService.countAllAssets();
            return {
                success: true,
                data: count,
            };
        } catch (error) {
            console.error('[IPC] Error counting all assets:', error);
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error',
            };
        }
    });

    // 获取未分类资源计数
    ipcMain.handle('asset:countUncategorized', async () => {
        try {
            const count = await assetService.countUncategorizedAssets();
            return {
                success: true,
                data: count,
            };
        } catch (error) {
            console.error('[IPC] Error counting uncategorized assets:', error);
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error',
            };
        }
    });

    // 获取未标签资源计数
    ipcMain.handle('asset:countUntagged', async () => {
        try {
            const count = await assetService.countUntaggedAssets();
            return {
                success: true,
                data: count,
            };
        } catch (error) {
            console.error('[IPC] Error counting untagged assets:', error);
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error',
            };
        }
    });

    // 获取回收站资源计数
    ipcMain.handle('asset:countDeleted', async () => {
        try {
            const count = await assetService.countDeletedAssets();
            return {
                success: true,
                data: count,
            };
        } catch (error) {
            console.error('[IPC] Error counting deleted assets:', error);
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error',
            };
        }
    });

    // 选择文件
    ipcMain.handle('file:select', async () => {
        try {
            const filePaths = await fileImportService.selectFiles();
            return {
                success: true,
                data: filePaths,
            };
        } catch (error) {
            console.error('[IPC] Error selecting files:', error);
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error',
            };
        }
    });

    // 导入文件
    ipcMain.handle('file:import', async (_, filePaths: string[]) => {
        try {
            const result = await fileImportService.importFiles(filePaths);
            return {
                success: true,
                data: result,
            };
        } catch (error) {
            console.error('[IPC] Error importing files:', error);
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error',
            };
        }
    });

    // 删除资源
    ipcMain.handle('asset:delete', async (_, id: string) => {
        try {
            const numericId = parseInt(id, 10);
            if (isNaN(numericId)) {
                throw new Error('Invalid asset ID');
            }
            await assetService.deleteAsset(numericId);
            return {
                success: true,
            };
        } catch (error) {
            console.error('[IPC] Error deleting asset:', error);
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error',
            };
        }
    });

    // 获取已删除的资源列表
    ipcMain.handle('asset:getDeleted', async (_, options) => {
        try {
            const data = await assetService.getDeletedAssets(options);
            return {
                success: true,
                data,
            };
        } catch (error) {
            console.error('[IPC] Error getting deleted assets:', error);
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error',
            };
        }
    });

    // 永久删除资源（从回收站彻底删除）
    ipcMain.handle('asset:permanentlyDelete', async (_, id: string) => {
        try {
            const numericId = parseInt(id, 10);
            if (isNaN(numericId)) {
                throw new Error('Invalid asset ID');
            }
            await assetService.permanentlyDeleteAsset(numericId);
            return {
                success: true,
            };
        } catch (error) {
            console.error('[IPC] Error permanently deleting asset:', error);
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error',
            };
        }
    });

    // 从 URL 下载并导入资源
    ipcMain.handle('asset:downloadFromUrl', async (_, url: string) => {
        try {
            // 下载文件
            const filePath = await assetService.downloadFromUrl(url);

            // 导入文件
            const result = await fileImportService.importFiles([filePath]);

            return {
                success: true,
                data: result,
            };
        } catch (error) {
            console.error('[IPC] Error downloading from URL:', error);
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error',
            };
        }
    });

    // --- 集合相关 ---

    // 创建集合
    ipcMain.handle('collection:create', async (_, data) => {
        try {
            const result = await collectionService.createCollection(data);
            return { success: true, data: result };
        } catch (error) {
            console.error('[IPC] Error creating collection:', error);
            return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
        }
    });

    // 获取所有集合
    ipcMain.handle('collection:getAll', async () => {
        try {
            const data = await collectionService.getCollections();
            return { success: true, data };
        } catch (error) {
            console.error('[IPC] Error getting collections:', error);
            return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
        }
    });

    // 获取集合详情
    ipcMain.handle('collection:getById', async (_, id: number) => {
        try {
            const data = await collectionService.getCollectionById(id);
            return { success: true, data };
        } catch (error) {
            console.error('[IPC] Error getting collection:', error);
            return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
        }
    });

    // 更新集合
    ipcMain.handle('collection:update', async (_, data) => {
        try {
            await collectionService.updateCollection(data);
            return { success: true };
        } catch (error) {
            console.error('[IPC] Error updating collection:', error);
            return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
        }
    });

    // 删除集合
    ipcMain.handle('collection:delete', async (_, id: number) => {
        try {
            await collectionService.deleteCollection(id);
            return { success: true };
        } catch (error) {
            console.error('[IPC] Error deleting collection:', error);
            return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
        }
    });

    // 添加资源到集合
    ipcMain.handle('collection:addAssets', async (_, collectionId: number, assetIds: number[]) => {
        try {
            await collectionService.addAssetsToCollection(collectionId, assetIds);
            return { success: true };
        } catch (error) {
            console.error('[IPC] Error adding assets to collection:', error);
            return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
        }
    });

    // 从集合移除资源
    ipcMain.handle('collection:removeAssets', async (_, collectionId: number, assetIds: number[]) => {
        try {
            await collectionService.removeAssetsFromCollection(collectionId, assetIds);
            return { success: true };
        } catch (error) {
            console.error('[IPC] Error removing assets from collection:', error);
            return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
        }
    });

    // 获取集合中的资源
    ipcMain.handle('collection:getAssets', async (_, collectionId: number, options) => {
        try {
            const data = await collectionService.getCollectionAssets(collectionId, options);
            return { success: true, data };
        } catch (error) {
            console.error('[IPC] Error getting collection assets:', error);
            return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
        }
    });

    // --- 文章相关 ---

    // 创建文章
    ipcMain.handle('article:create', async (_, articleData) => {
        try {
            const result = await articleService.createArticle(articleData);
            return result;
        } catch (error) {
            console.error('[IPC] Error creating article:', error);
            return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
        }
    });

    // 根据 ID 获取文章
    ipcMain.handle('article:getById', async (_, id: number) => {
        try {
            const result = await articleService.getArticleById(id);
            return result;
        } catch (error) {
            console.error('[IPC] Error getting article:', error);
            return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
        }
    });

    // 更新文章
    ipcMain.handle('article:update', async (_, id: number, articleData) => {
        try {
            const result = await articleService.updateArticle(id, articleData);
            return result;
        } catch (error) {
            console.error('[IPC] Error updating article:', error);
            return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
        }
    });

    // 删除文章
    ipcMain.handle('article:delete', async (_, id: number) => {
        try {
            const result = await articleService.deleteArticle(id);
            return result;
        } catch (error) {
            console.error('[IPC] Error deleting article:', error);
            return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
        }
    });

    // 获取所有文章
    ipcMain.handle('article:getAll', async () => {
        try {
            const result = await articleService.getAllArticles();
            return result;
        } catch (error) {
            console.error('[IPC] Error getting all articles:', error);
            return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
        }
    });

    // --- 标签相关 ---
    tagService.registerHandlers();

    // --- 设置相关 ---

    // 获取所有设置
    ipcMain.handle('settings:getAll', async () => {
        try {
            const data = settingsService.getAll();
            return { success: true, data };
        } catch (error) {
            console.error('[IPC] Error getting settings:', error);
            return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
        }
    });

    // 获取单个设置
    ipcMain.handle('settings:get', async (_, key: string) => {
        try {
            const data = settingsService.get(key);
            return { success: true, data };
        } catch (error) {
            console.error('[IPC] Error getting setting:', error);
            return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
        }
    });

    // 设置单个值
    ipcMain.handle('settings:set', async (_, key: string, value: any) => {
        try {
            settingsService.set(key, value);
            // 如果是 API Key，更新 AI 服务
            if (key === 'dashScopeApiKey') {
                aiService.updateApiKey();
            }
            return { success: true };
        } catch (error) {
            console.error('[IPC] Error setting value:', error);
            return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
        }
    });

    // 批量设置
    ipcMain.handle('settings:setMultiple', async (_, values: Record<string, any>) => {
        try {
            settingsService.setMultiple(values);
            // 如果包含 API Key，更新 AI 服务
            if ('dashScopeApiKey' in values) {
                aiService.updateApiKey();
            }
            return { success: true };
        } catch (error) {
            console.error('[IPC] Error setting multiple values:', error);
            return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
        }
    });

    // --- Shell 相关 ---

    // 在系统默认浏览器中打开外部链接
    ipcMain.handle('shell:openExternal', async (_, url: string) => {
        try {
            // 验证 URL 格式
            if (!url || typeof url !== 'string') {
                throw new Error('Invalid URL');
            }
            // 只允许 http 和 https 协议
            if (!url.startsWith('http://') && !url.startsWith('https://')) {
                throw new Error('Only HTTP and HTTPS URLs are allowed');
            }
            await shell.openExternal(url);
            return { success: true };
        } catch (error) {
            console.error('[IPC] Error opening external URL:', error);
            return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
        }
    });

    // --- 窗口主题相关 ---

    // 更新标题栏颜色（根据主题）
    ipcMain.handle('window:updateTheme', async (_, theme: 'light' | 'dark') => {
        try {
            const mainWindow = getMainWindow();
            if (!mainWindow) {
                throw new Error('Main window not found');
            }

            const symbolColor = theme === 'dark' ? 'white' : 'black';
            if (typeof mainWindow.setTitleBarOverlay === 'function') {
                mainWindow.setTitleBarOverlay({
                    color: 'rgba(0,0,0,0)',
                    height: 40,
                    symbolColor
                });
            }

            return { success: true };
        } catch (error) {
            console.error('[IPC] Error updating window theme:', error);
            return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
        }
    });

    console.log('[IPC] Asset handlers registered');
}
