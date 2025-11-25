import Database from 'better-sqlite3';
import { VectorIndexManager } from './vector-index';
import { app } from 'electron';
import path from 'node:path';
import fs from 'node:fs';

/**
 * 数据库管理器
 * 负责初始化和管理 SQLite 数据库连接
 */
class DatabaseManager {
    private db: Database.Database | null = null;
    private dbPath: string;
    private vectorIndex: VectorIndexManager;

    constructor() {
        // 数据库文件路径（存储在用户数据目录）
        const userDataPath = app.getPath('userData');
        this.dbPath = path.join(userDataPath, 'yogu-box.db');
        this.vectorIndex = new VectorIndexManager();

        console.log('Database path:', this.dbPath);
    }

    /**
     * 获取数据库实例
     */
    getDb(): Database.Database {
        if (!this.db) throw new Error('Database not initialized');
        return this.db;
    }

    /**
     * 初始化数据库
     */
    initialize(): void {
        try {
            // 检查数据库文件是否存在
            const dbExists = fs.existsSync(this.dbPath);

            // 创建数据库连接
            this.db = new Database(this.dbPath, {
                verbose: console.log, // 开发环境下打印 SQL 语句
            });

            // 启用外键约束
            this.db.pragma('foreign_keys = ON');

            // 如果是新数据库，执行初始化脚本
            if (!dbExists) {
                console.log('Creating new database...');
                this.createTables();
            }

            // 确保必要的表存在（用于旧数据库迁移）
            this.ensureTablesExist();

            // 初始化向量索引
            this.vectorIndex.initialize(1024); // text-embedding-v4 的默认维度

            // 如果索引为空，从数据库重建
            this.rebuildVectorIndexIfNeeded();

            console.log('Database initialized successfully');
        } catch (error) {
            console.error('Failed to initialize database:', error);
            throw error;
        }
    }

    /**
     * 创建数据库表结构
     */
    private createTables(): void {
        if (!this.db) throw new Error('Database not initialized');

        // 读取 SQL 文件
        const sqlFilePath = path.join(__dirname, '../../database.sql');

        try {
            const sql = fs.readFileSync(sqlFilePath, 'utf-8');

            // 执行 SQL 语句
            this.db.exec(sql);

            console.log('Database tables created successfully');
        } catch (error) {
            console.error('Failed to create tables:', error);
            throw error;
        }
    }

    /**
     * 确保必要的表存在（用于数据库迁移）
     */
    private ensureTablesExist(): void {
        if (!this.db) throw new Error('Database not initialized');

        // 检查 asset_embeddings 表是否存在
        const embeddingsTableExists = this.db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='asset_embeddings'").get();

        if (!embeddingsTableExists) {
            console.log('Creating asset_embeddings table...');
            this.db.exec(`
                CREATE TABLE asset_embeddings (
                  id INTEGER PRIMARY KEY AUTOINCREMENT,
                  asset_id INTEGER NOT NULL UNIQUE,
                  embedding_type TEXT NOT NULL,
                  embedding BLOB NOT NULL,
                  model_name TEXT NOT NULL,
                  embedding_dim INTEGER NOT NULL,
                  created_at INTEGER NOT NULL,
                  updated_at INTEGER NOT NULL,
                  FOREIGN KEY (asset_id) REFERENCES assets(id) ON DELETE CASCADE
                );
                CREATE INDEX idx_asset_embeddings_asset_id ON asset_embeddings(asset_id);
                CREATE INDEX idx_asset_embeddings_type ON asset_embeddings(embedding_type);
            `);
        }

        // 检查 asset_articles 表是否存在
        const articlesTableExists = this.db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='asset_articles'").get();

        if (!articlesTableExists) {
            console.log('Creating asset_articles table...');
            this.db.exec(`
                CREATE TABLE asset_articles (
                  id INTEGER PRIMARY KEY AUTOINCREMENT,
                  asset_id INTEGER NOT NULL UNIQUE,
                  content TEXT NOT NULL,
                  json_content TEXT,
                  word_count INTEGER DEFAULT 0,
                  created_at INTEGER NOT NULL,
                  updated_at INTEGER NOT NULL,
                  FOREIGN KEY (asset_id) REFERENCES assets(id) ON DELETE CASCADE
                );
                CREATE INDEX idx_asset_articles_asset_id ON asset_articles(asset_id);
                CREATE INDEX idx_asset_articles_word_count ON asset_articles(word_count);
            `);
        }
    }

    /**
     * 获取所有图片资源
     * @deprecated 使用 getAllAssets({ assetType: 'image' }) 代替
     */
    getImages(options?: {
        limit?: number;
        offset?: number;
        orderBy?: 'created_at' | 'updated_at' | 'rating' | 'title';
        order?: 'ASC' | 'DESC';
        isFavorite?: boolean;
    }) {
        // 直接调用 getAllAssets，指定 assetType 为 'image'
        return this.getAllAssets({
            ...options,
            assetType: 'image'
        });
    }

    /**
     * 获取所有类型的资源（包括图片、文章等）
     */
    getAllAssets(options?: {
        limit?: number;
        offset?: number;
        orderBy?: 'created_at' | 'updated_at' | 'rating' | 'title';
        order?: 'ASC' | 'DESC';
        isFavorite?: boolean;
        assetType?: string;
    }) {
        if (!this.db) throw new Error('Database not initialized');

        const {
            limit = 50,
            offset = 0,
            orderBy = 'created_at',
            order = 'DESC',
            isFavorite,
            assetType,
        } = options || {};

        let sql = `
      SELECT 
        a.id,
        a.uuid,
        a.asset_type,
        a.title,
        a.description,
        a.file_path,
        a.thumbnail_path,
        a.is_favorite,
        a.rating,
        a.created_at,
        a.updated_at,
        i.width,
        i.height,
        i.aspect_ratio
      FROM assets a
      LEFT JOIN asset_images i ON a.id = i.asset_id
      WHERE a.is_deleted = 0
    `;

        const params: any[] = [];

        if (assetType) {
            sql += ' AND a.asset_type = ?';
            params.push(assetType);
        }

        if (isFavorite !== undefined) {
            sql += ' AND a.is_favorite = ?';
            params.push(isFavorite ? 1 : 0);
        }

        sql += ` ORDER BY a.${orderBy} ${order}`;
        sql += ' LIMIT ? OFFSET ?';
        params.push(limit, offset);

        const stmt = this.db.prepare(sql);
        return stmt.all(...params);
    }

    /**
     * 根据 ID 获取资源详情
     */
    getAssetById(id: number) {
        if (!this.db) throw new Error('Database not initialized');

        const stmt = this.db.prepare(`
      SELECT 
        a.*,
        i.width,
        i.height,
        i.aspect_ratio,
        i.color_space,
        i.has_alpha,
        i.exif_data,
        i.camera_make,
        i.camera_model,
        i.taken_at
      FROM assets a
      LEFT JOIN asset_images i ON a.id = i.asset_id
      WHERE a.id = ? AND a.is_deleted = 0
    `);

        return stmt.get(id);
    }

    /**
     * 搜索资源
     */
    searchAssets(query: string, assetType?: string) {
        if (!this.db) throw new Error('Database not initialized');

        let sql = `
      SELECT 
        a.id,
        a.uuid,
        a.asset_type,
        a.title,
        a.description,
        a.file_path,
        a.thumbnail_path,
        a.is_favorite,
        a.rating,
        a.created_at,
        i.width,
        i.height
      FROM assets a
      LEFT JOIN asset_images i ON a.id = i.asset_id
      WHERE a.is_deleted = 0
        AND (a.title LIKE ? OR a.description LIKE ?)
    `;

        const params: any[] = [`%${query}%`, `%${query}%`];

        if (assetType) {
            sql += ' AND a.asset_type = ?';
            params.push(assetType);
        }

        sql += ' ORDER BY a.created_at DESC LIMIT 100';

        const stmt = this.db.prepare(sql);
        return stmt.all(...params);
    }

    /**
     * 更新资源收藏状态
     */
    toggleFavorite(id: number) {
        if (!this.db) throw new Error('Database not initialized');

        const stmt = this.db.prepare(`
      UPDATE assets 
      SET is_favorite = CASE WHEN is_favorite = 1 THEN 0 ELSE 1 END,
          updated_at = ?
      WHERE id = ?
    `);

        const now = Math.floor(Date.now() / 1000);
        return stmt.run(now, id);
    }

    /**
     * 更新资源评分
     */
    updateRating(id: number, rating: number) {
        if (!this.db) throw new Error('Database not initialized');

        if (rating < 0 || rating > 5) {
            throw new Error('Rating must be between 0 and 5');
        }

        const stmt = this.db.prepare(`
      UPDATE assets 
      SET rating = ?,
          updated_at = ?
      WHERE id = ?
    `);

        const now = Math.floor(Date.now() / 1000);
        return stmt.run(rating, now, id);
    }

    /**
     * 更新资源描述
     */
    updateDescription(id: number, description: string) {
        if (!this.db) throw new Error('Database not initialized');

        const stmt = this.db.prepare(`
            UPDATE assets 
            SET description = ?,
                updated_at = ?
            WHERE id = ?
        `);

        const now = Math.floor(Date.now() / 1000);
        return stmt.run(description, now, id);
    }

    /**
     * 获取数据库统计信息
     */
    getStats() {
        if (!this.db) throw new Error('Database not initialized');

        const totalAssets = this.db.prepare('SELECT COUNT(*) as count FROM assets WHERE is_deleted = 0').get() as { count: number };
        const totalImages = this.db.prepare('SELECT COUNT(*) as count FROM assets WHERE asset_type = "image" AND is_deleted = 0').get() as { count: number };
        const totalVideos = this.db.prepare('SELECT COUNT(*) as count FROM assets WHERE asset_type = "video" AND is_deleted = 0').get() as { count: number };
        const totalFavorites = this.db.prepare('SELECT COUNT(*) as count FROM assets WHERE is_favorite = 1 AND is_deleted = 0').get() as { count: number };

        return {
            totalAssets: totalAssets.count,
            totalImages: totalImages.count,
            totalVideos: totalVideos.count,
            totalFavorites: totalFavorites.count,
        };
    }

    /**
     * 获取所有资源计数
     */
    countAllAssets(): number {
        if (!this.db) throw new Error('Database not initialized');
        const result = this.db.prepare('SELECT COUNT(*) as count FROM assets WHERE is_deleted = 0').get() as { count: number };
        return result.count;
    }

    /**
     * 获取未分类资源计数（不在任何集合中的资源）
     */
    countUncategorizedAssets(): number {
        if (!this.db) throw new Error('Database not initialized');
        const result = this.db.prepare(`
            SELECT COUNT(*) as count 
            FROM assets a
            WHERE a.is_deleted = 0
            AND NOT EXISTS (
                SELECT 1 FROM collection_assets ca 
                WHERE ca.asset_id = a.id
            )
        `).get() as { count: number };
        return result.count;
    }

    /**
     * 获取未标签资源计数（没有任何标签的资源）
     */
    countUntaggedAssets(): number {
        if (!this.db) throw new Error('Database not initialized');
        const result = this.db.prepare(`
            SELECT COUNT(*) as count 
            FROM assets a
            WHERE a.is_deleted = 0
            AND NOT EXISTS (
                SELECT 1 FROM asset_tags at 
                WHERE at.asset_id = a.id
            )
        `).get() as { count: number };
        return result.count;
    }

    /**
     * 获取回收站资源计数（已删除的资源）
     */
    countDeletedAssets(): number {
        if (!this.db) throw new Error('Database not initialized');
        const result = this.db.prepare('SELECT COUNT(*) as count FROM assets WHERE is_deleted = 1').get() as { count: number };
        return result.count;
    }

    /**
     * 获取已删除的资源列表（回收站）
     */
    getDeletedAssets(options?: {
        limit?: number;
        offset?: number;
        orderBy?: 'created_at' | 'updated_at' | 'rating' | 'title';
        order?: 'ASC' | 'DESC';
    }) {
        if (!this.db) throw new Error('Database not initialized');

        const {
            limit = 50,
            offset = 0,
            orderBy = 'updated_at',
            order = 'DESC',
        } = options || {};

        const sql = `
      SELECT 
        a.id,
        a.uuid,
        a.title,
        a.description,
        a.file_path,
        a.thumbnail_path,
        a.is_favorite,
        a.rating,
        a.created_at,
        i.width,
        i.height,
        i.aspect_ratio
      FROM assets a
      LEFT JOIN asset_images i ON a.id = i.asset_id
      WHERE a.is_deleted = 1
      ORDER BY a.${orderBy} ${order}
      LIMIT ? OFFSET ?
    `;

        const stmt = this.db.prepare(sql);
        return stmt.all(limit, offset);
    }

    /**
     * 检查文件是否已导入（通过哈希值）
     */
    isFileImported(hash: string): boolean {
        if (!this.db) throw new Error('Database not initialized');

        const stmt = this.db.prepare('SELECT COUNT(*) as count FROM assets WHERE hash = ? AND is_deleted = 0');
        const result = stmt.get(hash) as { count: number };
        return result.count > 0;
    }

    /**
     * 获取等待 AI 处理的资源
     */
    getAssetsPendingAIProcessing() {
        if (!this.db) throw new Error('Database not initialized');

        const stmt = this.db.prepare(`
            SELECT id, file_path, file_name
            FROM assets a
            WHERE asset_type = 'image' 
              AND is_deleted = 0
              AND (
                description IS NULL 
                OR description = '' 
                OR NOT EXISTS (
                  SELECT 1 FROM asset_embeddings ae 
                  WHERE ae.asset_id = a.id 
                  AND ae.model_name = 'text-embedding-v4'
                )
              )
        `);

        return stmt.all() as { id: number; file_path: string; file_name: string }[];
    }

    /**
     * 插入资产到数据库
     */
    insertAsset(data: {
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
        metadata?: {
            width?: number;
            height?: number;
            aspectRatio?: number;
            colorSpace?: string;
            hasAlpha?: number;
        };
    }): number {
        if (!this.db) throw new Error('Database not initialized');

        const transaction = this.db.transaction(() => {
            // 插入资源记录
            const insertAssetStmt = this.db!.prepare(`
                INSERT INTO assets (
                    uuid, asset_type, title, description, file_path, file_name,
                    file_extension, file_size, mime_type, hash, thumbnail_path,
                    created_at, updated_at, imported_at, is_favorite, rating
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0)
            `);

            const result = insertAssetStmt.run(
                data.uuid,
                data.assetType,
                data.title,
                data.description,
                data.filePath,
                data.fileName,
                data.fileExtension,
                data.fileSize,
                data.mimeType,
                data.hash,
                data.thumbnailPath,
                data.createdAt,
                data.updatedAt,
                data.importedAt
            );

            const assetId = result.lastInsertRowid as number;

            // 如果是图片，插入图片元数据
            if (data.assetType === 'image' && data.metadata) {
                const insertImageStmt = this.db!.prepare(`
                    INSERT INTO asset_images (
                        asset_id, width, height, aspect_ratio, color_space,
                        has_alpha, created_at, updated_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                `);

                insertImageStmt.run(
                    assetId,
                    data.metadata.width || 0,
                    data.metadata.height || 0,
                    data.metadata.aspectRatio || 0,
                    data.metadata.colorSpace || 'RGB',
                    data.metadata.hasAlpha || 0,
                    data.createdAt,
                    data.updatedAt
                );
            }

            return assetId;
        });

        return transaction();
    }

    /**
     * 删除资源（软删除）
     */
    deleteAsset(id: number): void {
        if (!this.db) throw new Error('Database not initialized');

        const stmt = this.db.prepare(`
            UPDATE assets 
            SET is_deleted = 1,
                updated_at = ?
            WHERE id = ?
        `);

        const now = Math.floor(Date.now() / 1000);
        stmt.run(now, id);
    }

    /**
     * 永久删除资源（硬删除）
     * 从数据库中彻底删除资源记录，包括关联的图片元数据、标签、集合关系等
     */
    permanentlyDeleteAsset(id: number): { filePath: string | null; thumbnailPath: string | null } {
        if (!this.db) throw new Error('Database not initialized');

        // 首先获取文件路径，以便后续删除物理文件
        const asset = this.db.prepare('SELECT file_path, thumbnail_path FROM assets WHERE id = ?').get(id) as { file_path: string; thumbnail_path: string | null } | undefined;

        if (!asset) {
            throw new Error('Asset not found');
        }

        const transaction = this.db.transaction(() => {
            // 删除图片元数据（如果存在）
            this.db!.prepare('DELETE FROM asset_images WHERE asset_id = ?').run(id);

            // 删除资源的标签关联
            this.db!.prepare('DELETE FROM asset_tags WHERE asset_id = ?').run(id);

            // 删除资源的集合关联
            this.db!.prepare('DELETE FROM collection_assets WHERE asset_id = ?').run(id);

            // 删除资源的向量数据
            this.db!.prepare('DELETE FROM asset_embeddings WHERE asset_id = ?').run(id);

            // 最后删除资源本身
            this.db!.prepare('DELETE FROM assets WHERE id = ?').run(id);
        });

        transaction();

        // 从向量索引中删除
        try {
            this.vectorIndex.removeVector(id);
            this.vectorIndex.save();
        } catch (error) {
            console.error('Failed to remove vector from Faiss index:', error);
        }

        return {
            filePath: asset.file_path,
            thumbnailPath: asset.thumbnail_path
        };
    }

    /**
     * 插入资源向量
     */
    insertEmbedding(assetId: number, embedding: number[], modelName: string): void {
        if (!this.db) throw new Error('Database not initialized');

        const stmt = this.db.prepare(`
            INSERT OR REPLACE INTO asset_embeddings (
                asset_id, embedding_type, embedding, model_name, 
                embedding_dim, created_at, updated_at
            ) VALUES (?, 'text', ?, ?, ?, ?, ?)
        `);

        const buffer = Buffer.from(new Float32Array(embedding).buffer);
        const now = Math.floor(Date.now() / 1000);

        stmt.run(
            assetId,
            buffer,
            modelName,
            embedding.length,
            now,
            now
        );

        // 添加到 Faiss 索引
        try {
            this.vectorIndex.addVector(assetId, embedding);
            this.vectorIndex.save();
        } catch (error) {
            console.error('Failed to add vector to Faiss index:', error);
        }
    }

    /**
     * 向量相似度搜索
     */
    searchSimilarAssets(embedding: number[], limit: number = 20, threshold: number = 0.5) {
        if (!this.db) throw new Error('Database not initialized');

        // 使用 Faiss 搜索
        const results = this.vectorIndex.search(embedding, limit * 2); // 获取更多结果以便过滤

        // 过滤掉距离大于阈值的结果
        // 注意：Faiss 返回的是 L2 距离，需要转换为相似度
        // L2 距离越小越相似，我们设置一个最大距离阈值
        const maxDistance = threshold * 2; // 调整阈值以适应 L2 距离

        const filteredResults = results
            .filter(r => r.distance < maxDistance)
            .slice(0, limit);

        if (filteredResults.length === 0) {
            return [];
        }

        // 从数据库获取资源详情
        const assetIds = filteredResults.map(r => r.assetId);
        const placeholders = assetIds.map(() => '?').join(',');

        const stmt = this.db.prepare(`
            SELECT 
                a.id,
                a.uuid,
                a.asset_type,
                a.title,
                a.description,
                a.file_path,
                a.thumbnail_path,
                a.is_favorite,
                a.rating,
                a.created_at,
                i.width,
                i.height
            FROM assets a
            LEFT JOIN asset_images i ON a.id = i.asset_id
            WHERE a.id IN (${placeholders}) AND a.is_deleted = 0
        `);

        const assets = stmt.all(...assetIds) as any[];

        // 合并距离信息
        return assets.map(asset => {
            const result = filteredResults.find(r => r.assetId === asset.id);
            return {
                ...asset,
                distance: result?.distance || 0
            };
        }).sort((a, b) => a.distance - b.distance);
    }

    /**
     * 关闭数据库连接
     */
    close(): void {
        if (this.db) {
            // 保存向量索引
            try {
                this.vectorIndex.save();
            } catch (error) {
                console.error('Failed to save vector index:', error);
            }

            this.db.close();
            this.db = null;
            console.log('Database connection closed');
        }
    }

    /**
     * 如果需要，重建向量索引
     */
    private rebuildVectorIndexIfNeeded(): void {
        if (!this.db) throw new Error('Database not initialized');

        try {
            // 只加载维度为 1024 的向量（text-embedding-v4）
            const stmt = this.db.prepare(`
                SELECT asset_id, embedding 
                FROM asset_embeddings
                WHERE embedding_dim = 1024
            `);

            const rows = stmt.all() as Array<{ asset_id: number; embedding: Buffer }>;

            if (rows.length === 0) {
                console.log('No 1024-dim embeddings found, skipping index rebuild');
                return;
            }

            const embeddings = rows.map(row => {
                // 正确处理 Buffer 到 Float32Array 的转换
                const buffer = row.embedding;
                const float32Array = new Float32Array(
                    buffer.buffer,
                    buffer.byteOffset,
                    buffer.byteLength / Float32Array.BYTES_PER_ELEMENT
                );
                return {
                    assetId: row.asset_id,
                    embedding: Array.from(float32Array)
                };
            });

            console.log(`Rebuilding vector index with ${embeddings.length} embeddings (1024-dim)`);
            this.vectorIndex.rebuild(embeddings);
        } catch (error) {
            console.error('Error rebuilding vector index:', error);
        }
    }
}

// 导出单例实例
export const dbManager = new DatabaseManager();
