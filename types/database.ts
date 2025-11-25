/**
 * 资源类型
 */
export type AssetType = 'image' | 'video' | 'audio' | 'pdf' | 'document';

/**
 * 资源基础信息
 */
export interface Asset {
    id: number;
    uuid: string;
    asset_type: AssetType;
    title: string | null;
    description: string | null;
    file_path: string;
    file_name: string;
    file_extension: string;
    file_size: number;
    mime_type: string;
    hash: string | null;
    thumbnail_path: string | null;
    preview_path: string | null;
    created_at: number;
    updated_at: number;
    imported_at: number;
    is_favorite: number;
    is_deleted: number;
    deleted_at: number | null;
    rating: number;
    view_count: number;
    last_viewed_at: number | null;
    source_url: string | null;
    metadata: string | null;
}

/**
 * 图片资源
 */
export interface ImageAsset extends Asset {
    width: number;
    height: number;
    aspect_ratio: number;
    color_space?: string;
    has_alpha?: number;
    exif_data?: string;
    camera_make?: string;
    camera_model?: string;
    taken_at?: number;
}

/**
 * 视频资源
 */
export interface VideoAsset extends Asset {
    duration: number;
    width: number;
    height: number;
    aspect_ratio: number;
    frame_rate?: number;
    bit_rate?: number;
    codec_name?: string;
    has_audio?: number;
}

/**
 * 音频资源
 */
export interface AudioAsset extends Asset {
    duration: number;
    bit_rate?: number;
    sample_rate?: number;
    channels?: number;
    artist?: string;
    album?: string;
    genre?: string;
    year?: number;
}

/**
 * 文档资源
 */
export interface DocumentAsset extends Asset {
    page_count?: number;
    word_count?: number;
    author?: string;
    subject?: string;
    language?: string;
}

/**
 * 数据库统计信息
 */
export interface DatabaseStats {
    totalAssets: number;
    totalImages: number;
    totalVideos: number;
    totalFavorites: number;
}

/**
 * 查询选项
 */
export interface QueryOptions {
    limit?: number;
    offset?: number;
    orderBy?: 'created_at' | 'updated_at' | 'rating' | 'title';
    order?: 'ASC' | 'DESC';
    isFavorite?: boolean;
}

/**
 * API 响应
 */
export interface ApiResponse<T = any> {
    success: boolean;
    data?: T;
    error?: string;
}
