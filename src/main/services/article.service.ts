import { dbManager } from '../database';
import * as crypto from 'crypto';
import { aiService } from './ai.service';

/**
 * 文章数据接口
 */
export interface ArticleData {
    title: string;
    content: string;
    jsonContent: any;
}

/**
 * 文章详情接口
 */
export interface ArticleDetail {
    id: number;
    uuid: string;
    title: string;
    description: string;
    content: string;
    jsonContent: any;
    wordCount: number;
    created_at: number;
    updated_at: number;
    is_favorite: number;
    rating: number;
}

/**
 * 文章服务类
 * 封装所有与文章相关的业务逻辑
 */
class ArticleService {
    /**
     * 创建文章
     */
    async createArticle(articleData: ArticleData): Promise<{ success: boolean; data?: ArticleDetail; error?: string }> {
        try {
            const { title, content, jsonContent } = articleData;

            // 验证输入
            if (!title || title.trim().length === 0) {
                return { success: false, error: '文章标题不能为空' };
            }

            if (!content || content.trim().length === 0) {
                return { success: false, error: '文章内容不能为空' };
            }

            // 生成 UUID
            const uuid = crypto.randomUUID();

            // 计算内容哈希（用于去重）
            const hash = crypto.createHash('sha256').update(content).digest('hex');

            // 计算字数（简单统计，去除 HTML 标签）
            const textContent = content.replace(/<[^>]*>/g, '');
            const wordCount = textContent.length;

            // 生成描述（取前 200 个字符）
            const description = textContent.substring(0, 200) + (textContent.length > 200 ? '...' : '');

            const now = Math.floor(Date.now() / 1000);

            // 插入到 assets 表
            const assetId = dbManager.insertAsset({
                uuid,
                assetType: 'article',
                title,
                description,
                filePath: '', // 文章没有文件路径
                fileName: `${title}.html`,
                fileExtension: '.html',
                fileSize: Buffer.byteLength(content, 'utf8'),
                mimeType: 'text/html',
                hash,
                thumbnailPath: null,
                createdAt: now,
                updatedAt: now,
                importedAt: now,
            });

            // 插入到文章元数据表
            const db = dbManager.getDb();
            const insertArticleStmt = db.prepare(`
                INSERT INTO asset_articles (
                    asset_id, content, json_content, word_count, created_at, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?)
            `);

            insertArticleStmt.run(
                assetId,
                content,
                JSON.stringify(jsonContent),
                wordCount,
                now,
                now
            );

            // 返回创建的文章详情
            const article: ArticleDetail = {
                id: assetId,
                uuid,
                title,
                description,
                content,
                jsonContent,
                wordCount,
                created_at: now,
                updated_at: now,
                is_favorite: 0,
                rating: 0,
            };

            console.log(`[ArticleService] Article created successfully: ${title} (ID: ${assetId})`);

            // 异步生成 embedding
            this.updateArticleEmbedding(assetId, title, content);

            return { success: true, data: article };
        } catch (error) {
            console.error('[ArticleService] Error creating article:', error);
            return { success: false, error: error instanceof Error ? error.message : '创建文章失败' };
        }
    }

    /**
     * 根据 ID 获取文章详情
     */
    async getArticleById(id: number): Promise<{ success: boolean; data?: ArticleDetail; error?: string }> {
        try {
            if (!id || id <= 0) {
                return { success: false, error: '无效的文章 ID' };
            }

            const db = dbManager.getDb();
            const stmt = db.prepare(`
                SELECT 
                    a.id,
                    a.uuid,
                    a.title,
                    a.description,
                    a.is_favorite,
                    a.rating,
                    a.created_at,
                    a.updated_at,
                    aa.content,
                    aa.json_content,
                    aa.word_count
                FROM assets a
                LEFT JOIN asset_articles aa ON a.id = aa.asset_id
                WHERE a.id = ? AND a.asset_type = 'article' AND a.is_deleted = 0
            `);

            const row = stmt.get(id) as any;

            if (!row) {
                return { success: false, error: '文章不存在' };
            }

            const article: ArticleDetail = {
                id: row.id,
                uuid: row.uuid,
                title: row.title,
                description: row.description,
                content: row.content,
                jsonContent: JSON.parse(row.json_content || '{}'),
                wordCount: row.word_count,
                created_at: row.created_at,
                updated_at: row.updated_at,
                is_favorite: row.is_favorite,
                rating: row.rating,
            };

            return { success: true, data: article };
        } catch (error) {
            console.error('[ArticleService] Error getting article:', error);
            return { success: false, error: error instanceof Error ? error.message : '获取文章失败' };
        }
    }

    /**
     * 更新文章
     */
    async updateArticle(id: number, articleData: Partial<ArticleData>): Promise<{ success: boolean; error?: string }> {
        try {
            if (!id || id <= 0) {
                return { success: false, error: '无效的文章 ID' };
            }

            const db = dbManager.getDb();
            const now = Math.floor(Date.now() / 1000);

            // 更新 assets 表
            if (articleData.title) {
                const updateAssetStmt = db.prepare(`
                    UPDATE assets 
                    SET title = ?, updated_at = ?
                    WHERE id = ? AND asset_type = 'article'
                `);
                updateAssetStmt.run(articleData.title, now, id);
            }

            // 更新文章内容
            if (articleData.content || articleData.jsonContent) {
                const content = articleData.content || '';
                const jsonContent = articleData.jsonContent || {};

                // 计算字数
                const textContent = content.replace(/<[^>]*>/g, '');
                const wordCount = textContent.length;

                const updateArticleStmt = db.prepare(`
                    UPDATE asset_articles 
                    SET content = ?, json_content = ?, word_count = ?, updated_at = ?
                    WHERE asset_id = ?
                `);
                updateArticleStmt.run(
                    content,
                    JSON.stringify(jsonContent),
                    wordCount,
                    now,
                    id
                );
            }

            console.log(`[ArticleService] Article updated successfully (ID: ${id})`);

            // 异步更新 embedding
            if (articleData.title || articleData.content) {
                // 如果只更新了标题或内容，需要获取完整信息来生成 embedding
                // 这里简单起见，如果有内容更新就重新生成，如果只有标题更新也重新生成
                // 为了获取完整文本，可能需要查询数据库，或者如果前端传了完整内容最好
                // 假设 updateArticle 传入的是部分更新，我们需要获取当前完整内容

                // 获取最新文章详情
                const article = await this.getArticleById(id);
                if (article.success && article.data) {
                    this.updateArticleEmbedding(id, article.data.title, article.data.content);
                }
            }

            return { success: true };
        } catch (error) {
            console.error('[ArticleService] Error updating article:', error);
            return { success: false, error: error instanceof Error ? error.message : '更新文章失败' };
        }
    }

    /**
     * 删除文章（软删除）
     */
    async deleteArticle(id: number): Promise<{ success: boolean; error?: string }> {
        try {
            if (!id || id <= 0) {
                return { success: false, error: '无效的文章 ID' };
            }

            dbManager.deleteAsset(id);

            console.log(`[ArticleService] Article deleted successfully (ID: ${id})`);

            return { success: true };
        } catch (error) {
            console.error('[ArticleService] Error deleting article:', error);
            return { success: false, error: error instanceof Error ? error.message : '删除文章失败' };
        }
    }

    /**
     * 获取所有文章列表
     */
    async getAllArticles(): Promise<{ success: boolean; data?: ArticleDetail[]; error?: string }> {
        try {
            const db = dbManager.getDb();
            const stmt = db.prepare(`
                SELECT 
                    a.id,
                    a.uuid,
                    a.title,
                    a.description,
                    a.is_favorite,
                    a.rating,
                    a.created_at,
                    a.updated_at,
                    aa.content,
                    aa.json_content,
                    aa.word_count
                FROM assets a
                LEFT JOIN asset_articles aa ON a.id = aa.asset_id
                WHERE a.asset_type = 'article' AND a.is_deleted = 0
                ORDER BY a.created_at DESC
            `);

            const rows = stmt.all() as any[];

            const articles: ArticleDetail[] = rows.map(row => ({
                id: row.id,
                uuid: row.uuid,
                title: row.title,
                description: row.description,
                content: row.content,
                jsonContent: JSON.parse(row.json_content || '{}'),
                wordCount: row.word_count,
                created_at: row.created_at,
                updated_at: row.updated_at,
                is_favorite: row.is_favorite,
                rating: row.rating,
            }));

            return { success: true, data: articles };
        } catch (error) {
            console.error('[ArticleService] Error getting articles:', error);
            return { success: false, error: error instanceof Error ? error.message : '获取文章列表失败' };
        }
    }
    /**
     * 更新文章向量
     */
    private async updateArticleEmbedding(assetId: number, title: string, content: string): Promise<void> {
        try {
            // 组合标题和内容，并去除 HTML 标签
            const textContent = content.replace(/<[^>]*>/g, '');
            const textToEmbed = `${title}\n\n${textContent}`.trim();

            if (!textToEmbed) return;

            console.log(`[ArticleService] Generating embedding for article ${assetId}...`);

            // 生成 embedding
            const embedding = await aiService.generateTextEmbedding(textToEmbed);

            // 保存到数据库
            dbManager.insertEmbedding(assetId, embedding, 'text-embedding-v4');

            console.log(`[ArticleService] Embedding generated and saved for article ${assetId}`);
        } catch (error) {
            console.error(`[ArticleService] Error generating embedding for article ${assetId}:`, error);
        }
    }
}

// 导出单例实例
export const articleService = new ArticleService();
