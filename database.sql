-- ============================================
-- Yogu Box - 多媒体资源管理系统数据库结构
-- ============================================
-- 支持图片、视频、音频、PDF、文档等多种资源类型
-- 创建时间: 2025-11-23
-- ============================================

-- ============================================
-- 1. 资源主表
-- ============================================
CREATE TABLE assets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  uuid TEXT NOT NULL UNIQUE,              -- 全局唯一标识符
  asset_type TEXT NOT NULL,               -- 资源类型（image/video/audio/pdf/document）
  title TEXT,                             -- 资源标题
  description TEXT,                       -- 资源描述
  file_path TEXT NOT NULL,                -- 本地文件路径
  file_name TEXT NOT NULL,                -- 文件名
  file_extension TEXT NOT NULL,           -- 文件扩展名（.jpg, .mp4, .pdf 等）
  file_size INTEGER NOT NULL,             -- 文件大小（字节）
  mime_type TEXT NOT NULL,                -- MIME 类型
  hash TEXT,                              -- 文件哈希值（SHA-256，用于去重）
  thumbnail_path TEXT,                    -- 缩略图/封面路径
  preview_path TEXT,                      -- 预览文件路径（如视频预览图）
  created_at INTEGER NOT NULL,            -- 文件创建时间（Unix 时间戳）
  updated_at INTEGER NOT NULL,            -- 文件修改时间（Unix 时间戳）
  imported_at INTEGER NOT NULL,           -- 导入时间（Unix 时间戳）
  is_favorite INTEGER DEFAULT 0,          -- 是否收藏（0/1）
  is_deleted INTEGER DEFAULT 0,           -- 软删除标记（0/1）
  deleted_at INTEGER,                     -- 删除时间（Unix 时间戳）
  rating INTEGER DEFAULT 0,               -- 评分（0-5）
  view_count INTEGER DEFAULT 0,           -- 查看次数
  last_viewed_at INTEGER,                 -- 最后查看时间（Unix 时间戳）
  source_url TEXT,                        -- 来源 URL（如果是下载的）
  metadata TEXT                           -- 通用元数据（JSON 格式）
);

-- 资源主表索引
CREATE INDEX idx_assets_uuid ON assets(uuid);
CREATE INDEX idx_assets_type ON assets(asset_type);
CREATE INDEX idx_assets_hash ON assets(hash);
CREATE INDEX idx_assets_created_at ON assets(created_at DESC);
CREATE INDEX idx_assets_imported_at ON assets(imported_at DESC);
CREATE INDEX idx_assets_is_favorite ON assets(is_favorite);
CREATE INDEX idx_assets_is_deleted ON assets(is_deleted);
CREATE INDEX idx_assets_rating ON assets(rating DESC);
CREATE INDEX idx_assets_file_extension ON assets(file_extension);

-- ============================================
-- 2. 图片专属元数据表
-- ============================================
CREATE TABLE asset_images (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  asset_id INTEGER NOT NULL UNIQUE,       -- 关联资源 ID
  width INTEGER NOT NULL,                 -- 图片宽度（像素）
  height INTEGER NOT NULL,                -- 图片高度（像素）
  aspect_ratio REAL,                      -- 宽高比
  color_space TEXT,                       -- 色彩空间（RGB/CMYK/Grayscale）
  bit_depth INTEGER,                      -- 位深度
  has_alpha INTEGER DEFAULT 0,            -- 是否有透明通道（0/1）
  orientation INTEGER DEFAULT 1,          -- 方向（EXIF 标准）
  exif_data TEXT,                         -- EXIF 数据（JSON 格式）
  camera_make TEXT,                       -- 相机制造商
  camera_model TEXT,                      -- 相机型号
  lens_model TEXT,                        -- 镜头型号
  focal_length REAL,                      -- 焦距（mm）
  aperture REAL,                          -- 光圈值（f-number）
  iso INTEGER,                            -- ISO 感光度
  shutter_speed TEXT,                     -- 快门速度
  taken_at INTEGER,                       -- 拍摄时间（Unix 时间戳）
  gps_latitude REAL,                      -- GPS 纬度
  gps_longitude REAL,                     -- GPS 经度
  gps_altitude REAL,                      -- GPS 海拔（米）
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  FOREIGN KEY (asset_id) REFERENCES assets(id) ON DELETE CASCADE
);

-- 图片元数据索引
CREATE INDEX idx_asset_images_asset_id ON asset_images(asset_id);
CREATE INDEX idx_asset_images_dimensions ON asset_images(width, height);
CREATE INDEX idx_asset_images_taken_at ON asset_images(taken_at);
CREATE INDEX idx_asset_images_camera ON asset_images(camera_make, camera_model);

-- ============================================
-- 3. 视频专属元数据表
-- ============================================
CREATE TABLE asset_videos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  asset_id INTEGER NOT NULL UNIQUE,       -- 关联资源 ID
  duration INTEGER NOT NULL,              -- 时长（秒）
  width INTEGER NOT NULL,                 -- 视频宽度（像素）
  height INTEGER NOT NULL,                -- 视频高度（像素）
  aspect_ratio REAL,                      -- 宽高比
  frame_rate REAL,                        -- 帧率（fps）
  bit_rate INTEGER,                       -- 比特率（bps）
  codec_name TEXT,                        -- 视频编解码器
  codec_profile TEXT,                     -- 编解码器配置
  audio_codec TEXT,                       -- 音频编解码器
  audio_channels INTEGER,                 -- 音频声道数
  audio_sample_rate INTEGER,              -- 音频采样率（Hz）
  has_audio INTEGER DEFAULT 1,            -- 是否有音频（0/1）
  has_subtitles INTEGER DEFAULT 0,        -- 是否有字幕（0/1）
  rotation INTEGER DEFAULT 0,             -- 旋转角度（0/90/180/270）
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  FOREIGN KEY (asset_id) REFERENCES assets(id) ON DELETE CASCADE
);

-- 视频元数据索引
CREATE INDEX idx_asset_videos_asset_id ON asset_videos(asset_id);
CREATE INDEX idx_asset_videos_duration ON asset_videos(duration);
CREATE INDEX idx_asset_videos_dimensions ON asset_videos(width, height);

-- ============================================
-- 4. 音频专属元数据表
-- ============================================
CREATE TABLE asset_audios (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  asset_id INTEGER NOT NULL UNIQUE,       -- 关联资源 ID
  duration INTEGER NOT NULL,              -- 时长（秒）
  bit_rate INTEGER,                       -- 比特率（bps）
  sample_rate INTEGER,                    -- 采样率（Hz）
  channels INTEGER,                       -- 声道数
  codec_name TEXT,                        -- 编解码器
  artist TEXT,                            -- 艺术家
  album TEXT,                             -- 专辑
  album_artist TEXT,                      -- 专辑艺术家
  track_number INTEGER,                   -- 曲目编号
  track_total INTEGER,                    -- 总曲目数
  disc_number INTEGER,                    -- 光盘编号
  genre TEXT,                             -- 流派
  year INTEGER,                           -- 年份
  composer TEXT,                          -- 作曲家
  lyrics TEXT,                            -- 歌词
  bpm INTEGER,                            -- 每分钟节拍数
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  FOREIGN KEY (asset_id) REFERENCES assets(id) ON DELETE CASCADE
);

-- 音频元数据索引
CREATE INDEX idx_asset_audios_asset_id ON asset_audios(asset_id);
CREATE INDEX idx_asset_audios_artist ON asset_audios(artist);
CREATE INDEX idx_asset_audios_album ON asset_audios(album);
CREATE INDEX idx_asset_audios_genre ON asset_audios(genre);
CREATE INDEX idx_asset_audios_year ON asset_audios(year);

-- ============================================
-- 5. 文档专属元数据表
-- ============================================
CREATE TABLE asset_documents (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  asset_id INTEGER NOT NULL UNIQUE,       -- 关联资源 ID
  page_count INTEGER,                     -- 页数
  word_count INTEGER,                     -- 字数
  author TEXT,                            -- 作者
  creator TEXT,                           -- 创建程序
  producer TEXT,                          -- 生成程序
  subject TEXT,                           -- 主题
  keywords TEXT,                          -- 关键词
  language TEXT,                          -- 语言
  is_encrypted INTEGER DEFAULT 0,         -- 是否加密（0/1）
  has_annotations INTEGER DEFAULT 0,      -- 是否有批注（0/1）
  has_forms INTEGER DEFAULT 0,            -- 是否有表单（0/1）
  pdf_version TEXT,                       -- PDF 版本
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  FOREIGN KEY (asset_id) REFERENCES assets(id) ON DELETE CASCADE
);

-- 文档元数据索引
CREATE INDEX idx_asset_documents_asset_id ON asset_documents(asset_id);
CREATE INDEX idx_asset_documents_author ON asset_documents(author);
CREATE INDEX idx_asset_documents_page_count ON asset_documents(page_count);

-- ============================================
-- 6. 文章专属元数据表
-- ============================================
CREATE TABLE asset_articles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  asset_id INTEGER NOT NULL UNIQUE,       -- 关联资源 ID
  content TEXT NOT NULL,                  -- 文章 HTML 内容
  json_content TEXT,                      -- 文章 JSON 内容（Tiptap 格式）
  word_count INTEGER DEFAULT 0,           -- 字数
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  FOREIGN KEY (asset_id) REFERENCES assets(id) ON DELETE CASCADE
);

-- 文章元数据索引
CREATE INDEX idx_asset_articles_asset_id ON asset_articles(asset_id);
CREATE INDEX idx_asset_articles_word_count ON asset_articles(word_count);

-- ============================================
-- 6. 资源主色调表
-- ============================================
CREATE TABLE asset_colors (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  asset_id INTEGER NOT NULL,              -- 关联资源 ID
  color_hex TEXT NOT NULL,                -- 颜色十六进制值（#RRGGBB）
  color_rgb TEXT NOT NULL,                -- RGB 值（JSON: {"r":255,"g":0,"b":0}）
  color_hsl TEXT,                         -- HSL 值（JSON: {"h":0,"s":100,"l":50}）
  percentage REAL NOT NULL,               -- 该颜色占比（0-100）
  position INTEGER NOT NULL,              -- 排序位置（1-N）
  created_at INTEGER NOT NULL,
  FOREIGN KEY (asset_id) REFERENCES assets(id) ON DELETE CASCADE
);

-- 资源颜色索引
CREATE INDEX idx_asset_colors_asset_id ON asset_colors(asset_id);
CREATE INDEX idx_asset_colors_color_hex ON asset_colors(color_hex);

-- ============================================
-- 7. 集合/文件夹表
-- ============================================
CREATE TABLE collections (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  uuid TEXT NOT NULL UNIQUE,              -- 全局唯一标识符
  name TEXT NOT NULL,                     -- 集合名称
  description TEXT,                       -- 集合描述
  parent_id INTEGER,                      -- 父集合 ID（支持嵌套）
  cover_asset_id INTEGER,                 -- 封面资源 ID
  asset_type_filter TEXT,                 -- 资源类型过滤（JSON 数组）
  sort_order INTEGER DEFAULT 0,           -- 排序顺序
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  is_smart INTEGER DEFAULT 0,             -- 是否为智能集合（0/1）
  smart_rules TEXT,                       -- 智能集合规则（JSON 格式）
  FOREIGN KEY (parent_id) REFERENCES collections(id) ON DELETE CASCADE,
  FOREIGN KEY (cover_asset_id) REFERENCES assets(id) ON DELETE SET NULL
);

-- 集合索引
CREATE INDEX idx_collections_uuid ON collections(uuid);
CREATE INDEX idx_collections_parent_id ON collections(parent_id);
CREATE INDEX idx_collections_sort_order ON collections(sort_order);

-- ============================================
-- 8. 集合与资源关联表
-- ============================================
CREATE TABLE collection_assets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  collection_id INTEGER NOT NULL,         -- 集合 ID
  asset_id INTEGER NOT NULL,              -- 资源 ID
  sort_order INTEGER DEFAULT 0,           -- 在集合中的排序
  added_at INTEGER NOT NULL,              -- 添加到集合的时间（Unix 时间戳）
  FOREIGN KEY (collection_id) REFERENCES collections(id) ON DELETE CASCADE,
  FOREIGN KEY (asset_id) REFERENCES assets(id) ON DELETE CASCADE,
  UNIQUE(collection_id, asset_id)         -- 防止重复添加
);

-- 集合资源关联索引
CREATE INDEX idx_collection_assets_collection_id ON collection_assets(collection_id);
CREATE INDEX idx_collection_assets_asset_id ON collection_assets(asset_id);
CREATE INDEX idx_collection_assets_sort_order ON collection_assets(sort_order);

-- ============================================
-- 9. 标签表
-- ============================================
CREATE TABLE tags (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,              -- 标签名称
  color TEXT,                             -- 标签颜色（十六进制）
  description TEXT,                       -- 标签描述
  category TEXT,                          -- 标签分类
  usage_count INTEGER DEFAULT 0,          -- 使用次数
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

-- 标签索引
CREATE INDEX idx_tags_name ON tags(name);
CREATE INDEX idx_tags_category ON tags(category);
CREATE INDEX idx_tags_usage_count ON tags(usage_count DESC);

-- ============================================
-- 10. 资源标签关联表
-- ============================================
CREATE TABLE asset_tags (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  asset_id INTEGER NOT NULL,              -- 资源 ID
  tag_id INTEGER NOT NULL,                -- 标签 ID
  created_at INTEGER NOT NULL,
  FOREIGN KEY (asset_id) REFERENCES assets(id) ON DELETE CASCADE,
  FOREIGN KEY (tag_id) REFERENCES tags(id) ON DELETE CASCADE,
  UNIQUE(asset_id, tag_id)                -- 防止重复标签
);

-- 资源标签关联索引
CREATE INDEX idx_asset_tags_asset_id ON asset_tags(asset_id);
CREATE INDEX idx_asset_tags_tag_id ON asset_tags(tag_id);

-- ============================================
-- 11. 资源向量嵌入表
-- ============================================
CREATE TABLE asset_embeddings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  asset_id INTEGER NOT NULL UNIQUE,       -- 关联资源 ID
  embedding_type TEXT NOT NULL,           -- 嵌入类型（visual/audio/text）
  embedding BLOB NOT NULL,                -- 向量数据（二进制）
  model_name TEXT NOT NULL,               -- 模型名称
  embedding_dim INTEGER NOT NULL,         -- 向量维度
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  FOREIGN KEY (asset_id) REFERENCES assets(id) ON DELETE CASCADE
);

-- 资源嵌入索引
CREATE INDEX idx_asset_embeddings_asset_id ON asset_embeddings(asset_id);
CREATE INDEX idx_asset_embeddings_type ON asset_embeddings(embedding_type);

-- ============================================
-- 12. AI 自动标注表
-- ============================================
CREATE TABLE ai_annotations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  asset_id INTEGER NOT NULL,              -- 关联资源 ID
  annotation_type TEXT NOT NULL,          -- 类型（caption/objects/scene/ocr/transcript/summary）
  content TEXT NOT NULL,                  -- 标注内容（JSON 格式）
  confidence REAL,                        -- 置信度（0-1）
  model_name TEXT NOT NULL,               -- 使用的模型名称
  language TEXT,                          -- 语言（用于转录、OCR）
  created_at INTEGER NOT NULL,
  FOREIGN KEY (asset_id) REFERENCES assets(id) ON DELETE CASCADE
);

-- AI 标注索引
CREATE INDEX idx_ai_annotations_asset_id ON ai_annotations(asset_id);
CREATE INDEX idx_ai_annotations_type ON ai_annotations(annotation_type);

-- ============================================
-- 13. 搜索历史表
-- ============================================
CREATE TABLE search_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  query TEXT NOT NULL,                    -- 搜索查询
  search_type TEXT NOT NULL,              -- 搜索类型（text/color/similar/advanced）
  asset_type_filter TEXT,                 -- 资源类型过滤（JSON 数组）
  result_count INTEGER DEFAULT 0,         -- 结果数量
  created_at INTEGER NOT NULL             -- 搜索时间（Unix 时间戳）
);

-- 搜索历史索引
CREATE INDEX idx_search_history_created_at ON search_history(created_at DESC);
CREATE INDEX idx_search_history_query ON search_history(query);

-- ============================================
-- 14. 播放历史表
-- ============================================
CREATE TABLE playback_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  asset_id INTEGER NOT NULL,              -- 关联资源 ID
  playback_position INTEGER DEFAULT 0,    -- 播放位置（秒）
  playback_duration INTEGER DEFAULT 0,    -- 播放时长（秒）
  completed INTEGER DEFAULT 0,            -- 是否播放完成（0/1）
  last_played_at INTEGER NOT NULL,        -- 最后播放时间（Unix 时间戳）
  FOREIGN KEY (asset_id) REFERENCES assets(id) ON DELETE CASCADE
);

-- 播放历史索引
CREATE INDEX idx_playback_history_asset_id ON playback_history(asset_id);
CREATE INDEX idx_playback_history_last_played ON playback_history(last_played_at DESC);

-- ============================================
-- 15. 应用设置表
-- ============================================
CREATE TABLE app_settings (
  key TEXT PRIMARY KEY,                   -- 设置键
  value TEXT NOT NULL,                    -- 设置值（JSON 格式）
  value_type TEXT NOT NULL,               -- 值类型（string/number/boolean/json）
  description TEXT,                       -- 设置描述
  category TEXT,                          -- 设置分类
  updated_at INTEGER NOT NULL             -- 更新时间（Unix 时间戳）
);


-- ============================================
-- 数据库版本信息
-- ============================================
INSERT INTO app_settings (key, value, value_type, description, category, updated_at)
VALUES ('db_version', '"1.0.0"', 'string', '数据库版本', 'system', strftime('%s', 'now'));

INSERT INTO app_settings (key, value, value_type, description, category, updated_at)
VALUES ('db_created_at', 'strftime("%s", "now")', 'number', '数据库创建时间', 'system', strftime('%s', 'now'));
