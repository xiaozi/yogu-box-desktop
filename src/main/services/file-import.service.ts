import { dialog, app } from 'electron';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import sharp from 'sharp';
import { dbManager } from '../database';
import { aiService } from './ai.service';

/**
 * 文件导入服务
 * 负责处理文件选择、导入和元数据提取
 */
class FileImportService {
    private thumbnailsDir: string;

    constructor() {
        // 缩略图存储目录
        const userDataPath = app.getPath('userData');
        this.thumbnailsDir = path.join(userDataPath, 'thumbnails');

        // 确保缩略图目录存在
        if (!fs.existsSync(this.thumbnailsDir)) {
            fs.mkdirSync(this.thumbnailsDir, { recursive: true });
        }
    }

    /**
     * 打开文件选择对话框
     */
    async selectFiles(): Promise<string[]> {
        const result = await dialog.showOpenDialog({
            properties: ['openFile', 'multiSelections'],
            filters: [
                { name: '图片', extensions: ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'svg'] },
                { name: '视频', extensions: ['mp4', 'mov', 'avi', 'mkv', 'webm'] },
                { name: '音频', extensions: ['mp3', 'wav', 'aac', 'flac', 'ogg'] },
                { name: 'PDF', extensions: ['pdf'] },
                { name: '文档', extensions: ['doc', 'docx', 'txt', 'md'] },
                { name: '所有文件', extensions: ['*'] },
            ],
        });

        if (result.canceled) {
            return [];
        }

        return result.filePaths;
    }

    /**
     * 导入文件到数据库
     */
    async importFiles(filePaths: string[]): Promise<{
        success: number;
        failed: number;
        errors: Array<{ file: string; error: string }>;
    }> {
        let success = 0;
        let failed = 0;
        const errors: Array<{ file: string; error: string }> = [];

        for (const filePath of filePaths) {
            try {
                await this.importSingleFile(filePath);
                success++;
            } catch (error) {
                failed++;
                errors.push({
                    file: path.basename(filePath),
                    error: error instanceof Error ? error.message : '未知错误',
                });
                console.error(`Failed to import file ${filePath}:`, error);
            }
        }

        return { success, failed, errors };
    }

    /**
     * 导入单个文件
     */
    private async importSingleFile(filePath: string): Promise<void> {
        // 检查文件是否存在
        if (!fs.existsSync(filePath)) {
            throw new Error('文件不存在');
        }

        // 获取文件信息
        const stats = fs.statSync(filePath);
        const fileName = path.basename(filePath);
        const fileExtension = path.extname(filePath).toLowerCase();
        const fileSize = stats.size;

        // 计算文件哈希
        const hash = await this.calculateFileHash(filePath);

        // 检查文件是否已导入
        if (this.isFileImported(hash)) {
            throw new Error('文件已存在');
        }

        // 确定资源类型
        const assetType = this.determineAssetType(fileExtension);
        const mimeType = this.getMimeType(fileExtension);

        // 生成 UUID
        const uuid = crypto.randomUUID();

        // 获取时间戳
        const now = Math.floor(Date.now() / 1000);

        // 根据资源类型提取元数据和生成缩略图
        let metadata: any = {};
        let thumbnailPath: string | null = null;

        if (assetType === 'image') {
            const imageData = await this.processImage(filePath, uuid);
            metadata = imageData.metadata;
            thumbnailPath = imageData.thumbnailPath;
        }

        // 插入到数据库
        const assetId = this.insertAssetToDatabase({
            uuid,
            assetType,
            title: path.parse(fileName).name,
            description: null,
            filePath,
            fileName,
            fileExtension,
            fileSize,
            mimeType,
            hash,
            thumbnailPath,
            createdAt: now,
            updatedAt: now,
            importedAt: now,
            metadata,
        });

        // AI 处理（生成 caption 和 embedding）
        if (assetType === 'image') {
            // 异步执行，不等待完成
            this.processAssetAI(assetId, filePath, fileName);
        }
    }

    /**
     * 处理所有等待 AI 处理的资源
     */
    async processPendingAssets(): Promise<void> {
        try {
            const pendingAssets = dbManager.getAssetsPendingAIProcessing();
            if (pendingAssets.length > 0) {
                console.log(`Found ${pendingAssets.length} assets pending AI processing`);

                for (const asset of pendingAssets) {
                    // 异步处理每个资源，不阻塞循环
                    this.processAssetAI(asset.id, asset.file_path, asset.file_name);
                }
            }
        } catch (error) {
            console.error('Error processing pending assets:', error);
        }
    }

    /**
     * 异步处理资源 AI 任务（生成 caption 和 embedding）
     */
    public async processAssetAI(assetId: number, filePath: string, fileName: string): Promise<void> {
        let caption: string | null = null;

        // 步骤 1: 生成 caption
        try {
            console.log(`Generating caption for ${fileName}...`);
            caption = await aiService.generateImageCaption(filePath);

            // 更新描述
            dbManager.updateDescription(assetId, caption);
            console.log(`Caption generated successfully for ${fileName}`);
        } catch (error) {
            console.error(`Caption generation failed for ${fileName}:`, error);
            // caption 生成失败不影响资源导入和缩略图，仅记录错误
            // 继续尝试生成 embedding（如果有 title 的话）
        }

        // 步骤 2: 生成 embedding
        if (caption) {
            try {
                console.log(`Generating embedding for ${fileName}...`);
                const embedding = await aiService.generateTextEmbedding(caption);

                // 插入向量
                dbManager.insertEmbedding(assetId, embedding, 'text-embedding-v4');
                console.log(`Embedding generated successfully for ${fileName}`);
            } catch (error) {
                console.error(`Embedding generation failed for ${fileName}:`, error);
                // embedding 生成失败不影响 caption，仅记录错误
            }
        }

        console.log(`AI processing completed for ${fileName}`);
    }

    /**
     * 处理图片：提取元数据和生成缩略图
     */
    private async processImage(filePath: string, uuid: string): Promise<{
        metadata: {
            width: number;
            height: number;
            aspectRatio: number;
            colorSpace?: string;
            hasAlpha?: number;
        };
        thumbnailPath: string;
    }> {
        try {
            // 读取图片元数据
            const image = sharp(filePath);
            const imageMetadata = await image.metadata();

            const width = imageMetadata.width || 0;
            const height = imageMetadata.height || 0;
            const aspectRatio = height > 0 ? width / height : 0;

            // 生成缩略图
            const thumbnailFileName = `${uuid}.webp`;
            const thumbnailPath = path.join(this.thumbnailsDir, thumbnailFileName);

            // 生成 400px 宽度的缩略图（保持宽高比）
            await image
                .resize(400, null, {
                    fit: 'inside',
                    withoutEnlargement: true,
                })
                .webp({ quality: 80 })
                .toFile(thumbnailPath);

            return {
                metadata: {
                    width,
                    height,
                    aspectRatio,
                    colorSpace: imageMetadata.space,
                    hasAlpha: imageMetadata.hasAlpha ? 1 : 0,
                },
                thumbnailPath,
            };
        } catch (error) {
            console.error('Error processing image:', error);
            throw new Error('图片处理失败');
        }
    }

    /**
     * 计算文件哈希值
     */
    private async calculateFileHash(filePath: string): Promise<string> {
        return new Promise((resolve, reject) => {
            const hash = crypto.createHash('sha256');
            const stream = fs.createReadStream(filePath);

            stream.on('data', (data) => hash.update(data));
            stream.on('end', () => resolve(hash.digest('hex')));
            stream.on('error', reject);
        });
    }

    /**
     * 检查文件是否已导入
     */
    private isFileImported(hash: string): boolean {
        return dbManager.isFileImported(hash);
    }

    /**
     * 确定资源类型
     */
    private determineAssetType(extension: string): string {
        const imageExts = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp', '.svg'];
        const videoExts = ['.mp4', '.mov', '.avi', '.mkv', '.webm'];
        const audioExts = ['.mp3', '.wav', '.aac', '.flac', '.ogg'];
        const pdfExts = ['.pdf'];
        const docExts = ['.doc', '.docx', '.txt', '.md'];

        if (imageExts.includes(extension)) return 'image';
        if (videoExts.includes(extension)) return 'video';
        if (audioExts.includes(extension)) return 'audio';
        if (pdfExts.includes(extension)) return 'pdf';
        if (docExts.includes(extension)) return 'document';

        return 'document';
    }

    /**
     * 获取 MIME 类型
     */
    private getMimeType(extension: string): string {
        const mimeTypes: Record<string, string> = {
            '.jpg': 'image/jpeg',
            '.jpeg': 'image/jpeg',
            '.png': 'image/png',
            '.gif': 'image/gif',
            '.webp': 'image/webp',
            '.bmp': 'image/bmp',
            '.svg': 'image/svg+xml',
            '.mp4': 'video/mp4',
            '.mov': 'video/quicktime',
            '.avi': 'video/x-msvideo',
            '.mkv': 'video/x-matroska',
            '.webm': 'video/webm',
            '.mp3': 'audio/mpeg',
            '.wav': 'audio/wav',
            '.aac': 'audio/aac',
            '.flac': 'audio/flac',
            '.ogg': 'audio/ogg',
            '.pdf': 'application/pdf',
            '.doc': 'application/msword',
            '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            '.txt': 'text/plain',
            '.md': 'text/markdown',
        };

        return mimeTypes[extension] || 'application/octet-stream';
    }

    /**
     * 插入资源到数据库
     */
    private insertAssetToDatabase(data: {
        uuid: string;
        assetType: string;
        title: string;
        description: string | null;
        filePath: string;
        fileName: string;
        fileExtension: string;
        fileSize: number;
        mimeType: string;
        hash: string;
        thumbnailPath: string | null;
        createdAt: number;
        updatedAt: number;
        importedAt: number;
        metadata: any;
    }): number {
        return dbManager.insertAsset(data);
    }
}

// 导出单例实例
export const fileImportService = new FileImportService();
