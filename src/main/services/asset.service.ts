import { dbManager } from '../database';
import { aiService } from './ai.service';

/**
 * 获取图片选项接口
 */
export interface GetImagesOptions {
    limit?: number;
    offset?: number;
    orderBy?: 'created_at' | 'updated_at' | 'rating' | 'title';
    order?: 'ASC' | 'DESC';
    isFavorite?: boolean;
}

/**
 * 资源图片信息
 */
export interface AssetImage {
    id: number;
    uuid: string;
    title: string;
    description: string;
    file_path: string;
    thumbnail_path: string;
    is_favorite: number;
    rating: number;
    created_at: number;
    width: number;
    height: number;
    aspect_ratio: number;
}

/**
 * 资源详情信息
 */
export interface AssetDetail {
    id: number;
    uuid: string;
    asset_type: string;
    title: string;
    description: string;
    file_path: string;
    file_name: string;
    file_extension: string;
    file_size: number;
    mime_type: string;
    hash: string;
    thumbnail_path: string;
    is_favorite: number;
    rating: number;
    created_at: number;
    updated_at: number;
    imported_at: number;
    width?: number;
    height?: number;
    aspect_ratio?: number;
    color_space?: string;
    has_alpha?: number;
    exif_data?: string;
    camera_make?: string;
    camera_model?: string;
    taken_at?: number;
}

/**
 * 搜索结果
 */
export interface SearchResult {
    id: number;
    uuid: string;
    asset_type: string;
    title: string;
    description: string;
    file_path: string;
    thumbnail_path: string;
    is_favorite: number;
    rating: number;
    created_at: number;
}

/**
 * 统计信息
 */
export interface Stats {
    totalAssets: number;
    totalImages: number;
    totalVideos: number;
    totalFavorites: number;
}

/**
 * 资源服务类
 * 封装所有与资源相关的业务逻辑
 */
class AssetService {
    /**
     * 获取图片列表
     */
    async getImages(options?: GetImagesOptions): Promise<AssetImage[]> {
        try {
            const images = dbManager.getImages(options);
            return images as AssetImage[];
        } catch (error) {
            console.error('[AssetService] Error getting images:', error);
            throw new Error('Failed to get images');
        }
    }

    /**
     * 获取所有类型的资源列表
     */
    async getAllAssets(options?: GetImagesOptions & { assetType?: string }): Promise<AssetImage[]> {
        try {
            const assets = dbManager.getAllAssets(options);
            return assets as AssetImage[];
        } catch (error) {
            console.error('[AssetService] Error getting all assets:', error);
            throw new Error('Failed to get all assets');
        }
    }

    /**
     * 根据 ID 获取资源详情
     */
    async getAssetById(id: number): Promise<AssetDetail | null> {
        try {
            if (!id || id <= 0) {
                throw new Error('Invalid asset ID');
            }

            const asset = dbManager.getAssetById(id);
            return asset as AssetDetail | null;
        } catch (error) {
            console.error('[AssetService] Error getting asset by ID:', error);
            throw new Error('Failed to get asset');
        }
    }

    /**
     * 搜索资源
     */
    async searchAssets(query: string, assetType?: string, threshold: number = 0.68): Promise<SearchResult[]> {
        try {
            if (!query || query.trim().length === 0) {
                return [];
            }

            try {
                // 尝试使用向量搜索
                console.log(`Generating embedding for search query: ${query}`);
                const embedding = await aiService.generateTextEmbedding(query);

                // 向量相似度搜索
                const results = dbManager.searchSimilarAssets(embedding, 20, threshold);
                console.log(results);
                let finalResults = results as SearchResult[];

                // 内存中过滤资源类型（如果需要）
                if (assetType) {
                    finalResults = finalResults.filter(r => r.asset_type === assetType);
                }

                return finalResults;
            } catch (aiError) {
                console.warn('[AssetService] Vector search failed, falling back to keyword search:', aiError);
                // 降级到关键字搜索
                const results = dbManager.searchAssets(query.trim(), assetType);
                return results as SearchResult[];
            }
        } catch (error) {
            console.error('[AssetService] Error searching assets:', error);
            throw new Error('Failed to search assets');
        }
    }

    /**
     * 切换资源收藏状态
     */
    async toggleFavorite(id: number): Promise<void> {
        try {
            if (!id || id <= 0) {
                throw new Error('Invalid asset ID');
            }

            dbManager.toggleFavorite(id);
        } catch (error) {
            console.error('[AssetService] Error toggling favorite:', error);
            throw new Error('Failed to toggle favorite');
        }
    }

    /**
     * 更新资源评分
     */
    async updateRating(id: number, rating: number): Promise<void> {
        try {
            if (!id || id <= 0) {
                throw new Error('Invalid asset ID');
            }

            if (rating < 0 || rating > 5) {
                throw new Error('Rating must be between 0 and 5');
            }

            dbManager.updateRating(id, rating);
        } catch (error) {
            console.error('[AssetService] Error updating rating:', error);
            throw new Error('Failed to update rating');
        }
    }

    /**
     * 获取统计信息
     */
    async getStats(): Promise<Stats> {
        try {
            const stats = dbManager.getStats();
            return stats;
        } catch (error) {
            console.error('[AssetService] Error getting stats:', error);
            throw new Error('Failed to get stats');
        }
    }

    /**
     * 获取所有资源计数
     */
    async countAllAssets(): Promise<number> {
        try {
            return dbManager.countAllAssets();
        } catch (error) {
            console.error('[AssetService] Error counting all assets:', error);
            throw new Error('Failed to count all assets');
        }
    }

    /**
     * 获取未分类资源计数
     */
    async countUncategorizedAssets(): Promise<number> {
        try {
            return dbManager.countUncategorizedAssets();
        } catch (error) {
            console.error('[AssetService] Error counting uncategorized assets:', error);
            throw new Error('Failed to count uncategorized assets');
        }
    }

    /**
     * 获取未标签资源计数
     */
    async countUntaggedAssets(): Promise<number> {
        try {
            return dbManager.countUntaggedAssets();
        } catch (error) {
            console.error('[AssetService] Error counting untagged assets:', error);
            throw new Error('Failed to count untagged assets');
        }
    }

    /**
     * 获取回收站资源计数
     */
    async countDeletedAssets(): Promise<number> {
        try {
            return dbManager.countDeletedAssets();
        } catch (error) {
            console.error('[AssetService] Error counting deleted assets:', error);
            throw new Error('Failed to count deleted assets');
        }
    }

    /**
     * 删除资源
     */
    async deleteAsset(id: number): Promise<void> {
        try {
            if (!id || id <= 0) {
                throw new Error('Invalid asset ID');
            }

            dbManager.deleteAsset(id);
        } catch (error) {
            console.error('[AssetService] Error deleting asset:', error);
            throw new Error('Failed to delete asset');
        }
    }

    /**
     * 获取已删除的资源列表
     */
    async getDeletedAssets(options?: GetImagesOptions): Promise<AssetImage[]> {
        try {
            const assets = dbManager.getDeletedAssets(options);
            return assets as AssetImage[];
        } catch (error) {
            console.error('[AssetService] Error getting deleted assets:', error);
            throw new Error('Failed to get deleted assets');
        }
    }

    /**
     * 永久删除资源（从回收站彻底删除）
     */
    async permanentlyDeleteAsset(id: number): Promise<void> {
        try {
            if (!id || id <= 0) {
                throw new Error('Invalid asset ID');
            }

            // 从数据库中删除并获取文件路径
            const { filePath, thumbnailPath } = dbManager.permanentlyDeleteAsset(id);

            // 删除物理文件
            const fs = await import('fs/promises');
            const path = await import('path');

            try {
                // 删除原始文件
                if (filePath) {
                    await fs.unlink(filePath);
                    console.log(`[AssetService] Deleted file: ${filePath}`);
                }
            } catch (error) {
                console.warn(`[AssetService] Failed to delete file: ${filePath}`, error);
            }

            try {
                // 删除缩略图
                if (thumbnailPath) {
                    await fs.unlink(thumbnailPath);
                    console.log(`[AssetService] Deleted thumbnail: ${thumbnailPath}`);
                }
            } catch (error) {
                console.warn(`[AssetService] Failed to delete thumbnail: ${thumbnailPath}`, error);
            }
        } catch (error) {
            console.error('[AssetService] Error permanently deleting asset:', error);
            throw new Error('Failed to permanently delete asset');
        }
    }

    /**
     * 从 URL 下载文件
     */
    async downloadFromUrl(url: string): Promise<string> {
        try {
            if (!url || typeof url !== 'string') {
                throw new Error('Invalid URL');
            }

            // 验证 URL 格式
            let parsedUrl: URL;
            try {
                parsedUrl = new URL(url);
            } catch (error) {
                throw new Error('Invalid URL format');
            }

            // 只允许 http 和 https 协议
            if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
                throw new Error('Only HTTP and HTTPS URLs are supported');
            }

            console.log(`[AssetService] Downloading from URL: ${url}`);

            // 动态导入所需模块
            const https = await import('https');
            const http = await import('http');
            const fs = await import('fs/promises');
            const path = await import('path');
            const { app } = await import('electron');
            const crypto = await import('crypto');

            // 创建临时目录
            const tempDir = path.join(app.getPath('temp'), 'yogu-box-downloads');
            await fs.mkdir(tempDir, { recursive: true });

            // 生成临时文件名
            const urlHash = crypto.createHash('md5').update(url).digest('hex');
            const timestamp = Date.now();

            // 从 URL 中提取文件扩展名
            const urlPath = parsedUrl.pathname;
            const urlExtension = path.extname(urlPath);
            const fileName = `download_${timestamp}_${urlHash}${urlExtension || ''}`;
            const filePath = path.join(tempDir, fileName);

            // 下载文件
            return new Promise((resolve, reject) => {
                const client = parsedUrl.protocol === 'https:' ? https : http;

                const request = client.get(url, (response) => {
                    // 处理重定向
                    if (response.statusCode === 301 || response.statusCode === 302) {
                        const redirectUrl = response.headers.location;
                        if (redirectUrl) {
                            console.log(`[AssetService] Redirecting to: ${redirectUrl}`);
                            this.downloadFromUrl(redirectUrl).then(resolve).catch(reject);
                            return;
                        }
                    }

                    // 检查响应状态
                    if (response.statusCode !== 200) {
                        reject(new Error(`Failed to download: HTTP ${response.statusCode}`));
                        return;
                    }

                    // 如果没有扩展名，尝试从 Content-Type 推断
                    if (!urlExtension) {
                        const contentType = response.headers['content-type'];
                        if (contentType) {
                            const ext = this.getExtensionFromMimeType(contentType);
                            if (ext) {
                                const newFilePath = `${filePath}${ext}`;
                                const fileStream = require('fs').createWriteStream(newFilePath);

                                response.pipe(fileStream);

                                fileStream.on('finish', () => {
                                    fileStream.close();
                                    console.log(`[AssetService] Downloaded to: ${newFilePath}`);
                                    resolve(newFilePath);
                                });

                                fileStream.on('error', (error: Error) => {
                                    require('fs').unlink(newFilePath, () => { });
                                    reject(error);
                                });
                                return;
                            }
                        }
                    }

                    // 写入文件
                    const fileStream = require('fs').createWriteStream(filePath);

                    response.pipe(fileStream);

                    fileStream.on('finish', () => {
                        fileStream.close();
                        console.log(`[AssetService] Downloaded to: ${filePath}`);
                        resolve(filePath);
                    });

                    fileStream.on('error', (error: Error) => {
                        require('fs').unlink(filePath, () => { });
                        reject(error);
                    });
                });

                request.on('error', (error: Error) => {
                    reject(error);
                });

                request.setTimeout(30000, () => {
                    request.destroy();
                    reject(new Error('Download timeout'));
                });
            });
        } catch (error) {
            console.error('[AssetService] Error downloading from URL:', error);
            throw new Error(`Failed to download from URL: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }

    /**
     * 从 MIME 类型获取文件扩展名
     */
    private getExtensionFromMimeType(mimeType: string): string | null {
        const mimeMap: Record<string, string> = {
            'image/jpeg': '.jpg',
            'image/jpg': '.jpg',
            'image/png': '.png',
            'image/gif': '.gif',
            'image/webp': '.webp',
            'image/svg+xml': '.svg',
            'image/bmp': '.bmp',
            'image/tiff': '.tiff',
            'video/mp4': '.mp4',
            'video/webm': '.webm',
            'video/quicktime': '.mov',
            'video/x-msvideo': '.avi',
        };

        // 移除可能的参数（如 charset）
        const cleanMimeType = mimeType.split(';')[0].trim().toLowerCase();
        return mimeMap[cleanMimeType] || null;
    }
}


// 导出单例实例
export const assetService = new AssetService();
