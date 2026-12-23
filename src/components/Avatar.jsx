import { imgUrl } from '../lib/api.js'
import { isPixel, pixelSVG } from '../lib/pixelAvatar.js'

// 头像：像素头像（pixel:…）→ 画出来；上传 / 登录带来的照片 → 照片；都没有 → 按 id 固定的水果
export default function Avatar({ user, size = 36, className = '' }) {
  const u = user?.avatar_url
  const src = u && !isPixel(u) ? imgUrl(u) : pixelSVG(u, user?.id)
  const pixel = !u || isPixel(u)
  return <img src={src} alt="" width={size} height={size} loading="lazy"
    className={`rounded-full object-cover bg-[#F6F1EA] shrink-0 ${className}`}
    style={{ width: size, height: size, imageRendering: pixel ? 'pixelated' : undefined }} />
}
