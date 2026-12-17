// 视频链接 → 可以嵌入播放的地址 + 缩略图
// 支持 YouTube（含 Shorts）、Bilibili、Vimeo、直接的 .mp4/.webm；其他网站（小红书、抖音等）显示「打开视频」
export function parseVideo(raw) {
  const url = String(raw || '').trim()
  let m
  if ((m = url.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})/))) {
    const id = m[1]
    const t = url.match(/[?&]t=(\d+)/)?.[1]
    return { kind: 'youtube', url, embed: `https://www.youtube.com/embed/${id}?rel=0&playsinline=1&origin=${encodeURIComponent(location.origin)}${t ? `&start=${t}` : ''}`, thumb: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`, vertical: /shorts\//.test(url) }
  }
  if ((m = url.match(/bilibili\.com\/video\/(BV[\w]+)/i))) {
    const p = url.match(/[?&]p=(\d+)/)?.[1] || 1
    return { kind: 'bilibili', url, embed: `https://player.bilibili.com/player.html?bvid=${m[1]}&page=${p}&autoplay=0&high_quality=1`, thumb: null }
  }
  if ((m = url.match(/vimeo\.com\/(?:video\/)?(\d+)/))) {
    return { kind: 'vimeo', url, embed: `https://player.vimeo.com/video/${m[1]}`, thumb: null }
  }
  if (/\.(mp4|webm|mov)(\?|$)/i.test(url)) return { kind: 'file', url, embed: url, thumb: null }
  if (/^https?:\/\//.test(url)) return { kind: 'link', url, embed: null, thumb: null }
  return null
}
