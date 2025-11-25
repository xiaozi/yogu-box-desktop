/**
 * 从图片中提取主色调
 * @param imageUrl 图片 URL
 * @param colorCount 要提取的颜色数量，默认 7
 * @returns Promise<string[]> 颜色数组，格式为 hex 颜色值
 */
export async function extractDominantColors(
  imageUrl: string,
  colorCount: number = 7
): Promise<string[]> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas')
        const ctx = canvas.getContext('2d')
        
        if (!ctx) {
          reject(new Error('无法创建 Canvas 上下文'))
          return
        }
        
        // 设置 canvas 尺寸（为了性能，可以缩小图片）
        const maxSize = 200
        const scale = Math.min(maxSize / img.width, maxSize / img.height, 1)
        canvas.width = img.width * scale
        canvas.height = img.height * scale
        
        // 绘制图片到 canvas
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
        
        // 获取像素数据
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
        const pixels = imageData.data
        
        // 使用 K-means 聚类算法提取主色调
        const colors = kMeansColorExtraction(pixels, colorCount)
        
        // 转换为 hex 格式
        const hexColors = colors.map(color => rgbToHex(color.r, color.g, color.b))
        
        resolve(hexColors)
      } catch (error) {
        reject(error)
      }
    }
    
    img.onerror = () => {
      reject(new Error('图片加载失败'))
    }
    
    img.src = imageUrl
  })
}

/**
 * 使用简化的 K-means 算法提取主色调
 */
function kMeansColorExtraction(
  pixels: Uint8ClampedArray,
  k: number
): Array<{ r: number; g: number; b: number }> {
  // 采样像素（每 10 个像素采样一次，提高性能）
  const sampleStep = 10
  const samples: Array<{ r: number; g: number; b: number }> = []
  
  for (let i = 0; i < pixels.length; i += 4 * sampleStep) {
    const r = pixels[i]
    const g = pixels[i + 1]
    const b = pixels[i + 2]
    // 跳过接近透明的像素
    if (pixels[i + 3] > 128) {
      samples.push({ r, g, b })
    }
  }
  
  if (samples.length === 0) {
    return Array(k).fill({ r: 128, g: 128, b: 128 })
  }
  
  // 初始化聚类中心（随机选择）
  const centers: Array<{ r: number; g: number; b: number }> = []
  for (let i = 0; i < k; i++) {
    const randomIndex = Math.floor(Math.random() * samples.length)
    centers.push({ ...samples[randomIndex] })
  }
  
  // 迭代优化（简化版，只迭代几次）
  const maxIterations = 10
  for (let iter = 0; iter < maxIterations; iter++) {
    // 分配每个样本到最近的聚类中心
    const clusters: Array<Array<{ r: number; g: number; b: number }>> = Array(k)
      .fill(null)
      .map(() => [])
    
    samples.forEach(sample => {
      let minDist = Infinity
      let nearestCluster = 0
      
      centers.forEach((center, index) => {
        const dist = colorDistance(sample, center)
        if (dist < minDist) {
          minDist = dist
          nearestCluster = index
        }
      })
      
      clusters[nearestCluster].push(sample)
    })
    
    // 更新聚类中心
    let changed = false
    clusters.forEach((cluster, index) => {
      if (cluster.length > 0) {
        const avgR = Math.round(cluster.reduce((sum, p) => sum + p.r, 0) / cluster.length)
        const avgG = Math.round(cluster.reduce((sum, p) => sum + p.g, 0) / cluster.length)
        const avgB = Math.round(cluster.reduce((sum, p) => sum + p.b, 0) / cluster.length)
        
        if (centers[index].r !== avgR || centers[index].g !== avgG || centers[index].b !== avgB) {
          changed = true
        }
        
        centers[index] = { r: avgR, g: avgG, b: avgB }
      }
    })
    
    if (!changed) break
  }
  
  // 按亮度排序，确保颜色顺序一致
  centers.sort((a, b) => {
    const brightnessA = (a.r + a.g + a.b) / 3
    const brightnessB = (b.r + b.g + b.b) / 3
    return brightnessB - brightnessA
  })
  
  return centers
}

/**
 * 计算两个颜色之间的距离
 */
function colorDistance(
  c1: { r: number; g: number; b: number },
  c2: { r: number; g: number; b: number }
): number {
  const dr = c1.r - c2.r
  const dg = c1.g - c2.g
  const db = c1.b - c2.b
  return dr * dr + dg * dg + db * db
}

/**
 * RGB 转 Hex
 */
function rgbToHex(r: number, g: number, b: number): string {
  return '#' + [r, g, b].map(x => {
    const hex = x.toString(16)
    return hex.length === 1 ? '0' + hex : hex
  }).join('')
}

