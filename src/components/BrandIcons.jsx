// 像素风品牌图标（12×12 手绘，和网站的像素图标同一风格）
const P = {
  wechat: ['#07C160', '#FFFFFF', 'M1 0h10v1h-10zM0 1h12v1h-12zM0 2h2v1h-2zM7 2h5v1h-5zM0 3h1v1h-1zM8 3h4v1h-4zM0 4h1v1h-1zM2 4h1v1h-1zM6 4h1v1h-1zM8 4h4v1h-4zM0 5h1v1h-1zM8 5h4v1h-4zM0 6h1v1h-1zM7 6h1v1h-1zM11 6h1v1h-1zM0 7h2v1h-2zM6 7h1v1h-1zM0 8h2v1h-2zM3 8h3v1h-3zM8 8h1v1h-1zM10 8h1v1h-1zM0 9h6v1h-6zM0 10h7v1h-7zM11 10h1v1h-1zM1 11h8v1h-8zM10 11h1v1h-1z', 'M2 2h5v1h-5zM1 3h7v1h-7zM1 4h1v1h-1zM3 4h3v1h-3zM7 4h1v1h-1zM1 5h7v1h-7zM1 6h6v1h-6zM8 6h3v1h-3zM2 7h4v1h-4zM7 7h5v1h-5zM2 8h1v1h-1zM6 8h2v1h-2zM9 8h1v1h-1zM11 8h1v1h-1zM6 9h6v1h-6zM7 10h4v1h-4zM9 11h1v1h-1z'],
  kakao: ['#FFCD00', '#3C1E1E', 'M1 0h10v1h-10zM0 1h12v1h-12zM0 2h3v1h-3zM9 2h3v1h-3zM0 3h2v1h-2zM10 3h2v1h-2zM0 4h1v1h-1zM11 4h1v1h-1zM0 5h1v1h-1zM11 5h1v1h-1zM0 6h1v1h-1zM11 6h1v1h-1zM0 7h2v1h-2zM10 7h2v1h-2zM0 8h3v1h-3zM9 8h3v1h-3zM0 9h3v1h-3zM5 9h7v1h-7zM0 10h12v1h-12zM1 11h10v1h-10z', 'M3 2h6v1h-6zM2 3h8v1h-8zM1 4h10v1h-10zM1 5h10v1h-10zM1 6h10v1h-10zM2 7h8v1h-8zM3 8h6v1h-6zM3 9h2v1h-2z'],
  facebook: ['#0866FF', '#FFFFFF', 'M1 0h10v1h-10zM0 1h12v1h-12zM0 2h6v1h-6zM10 2h2v1h-2zM0 3h5v1h-5zM10 3h2v1h-2zM0 4h5v1h-5zM7 4h5v1h-5zM0 5h3v1h-3zM10 5h2v1h-2zM0 6h5v1h-5zM7 6h5v1h-5zM0 7h5v1h-5zM7 7h5v1h-5zM0 8h5v1h-5zM7 8h5v1h-5zM0 9h5v1h-5zM7 9h5v1h-5zM0 10h5v1h-5zM7 10h5v1h-5zM1 11h4v1h-4zM7 11h4v1h-4z', 'M6 2h4v1h-4zM5 3h5v1h-5zM5 4h2v1h-2zM3 5h7v1h-7zM5 6h2v1h-2zM5 7h2v1h-2zM5 8h2v1h-2zM5 9h2v1h-2zM5 10h2v1h-2zM5 11h2v1h-2z'],
  x: ['#000000', '#FFFFFF', 'M1 0h10v1h-10zM0 1h12v1h-12zM0 2h2v1h-2zM4 2h4v1h-4zM10 2h2v1h-2zM0 3h3v1h-3zM5 3h2v1h-2zM9 3h3v1h-3zM0 4h4v1h-4zM8 4h4v1h-4zM0 5h5v1h-5zM7 5h5v1h-5zM0 6h4v1h-4zM8 6h4v1h-4zM0 7h3v1h-3zM5 7h2v1h-2zM9 7h3v1h-3zM0 8h2v1h-2zM4 8h4v1h-4zM10 8h2v1h-2zM0 9h12v1h-12zM0 10h12v1h-12zM1 11h10v1h-10z', 'M2 2h2v1h-2zM8 2h2v1h-2zM3 3h2v1h-2zM7 3h2v1h-2zM4 4h4v1h-4zM5 5h2v1h-2zM4 6h4v1h-4zM3 7h2v1h-2zM7 7h2v1h-2zM2 8h2v1h-2zM8 8h2v1h-2z'],
}
export function BrandIcon({ name, size = 20 }) {
  const [bg, fg, a, b] = P[name]
  return (
    <svg width={size} height={size} viewBox="0 0 12 12" shapeRendering="crispEdges" aria-hidden="true" style={{ flex: '0 0 auto' }}>
      <path d={a} fill={bg} /><path d={b} fill={fg} />
    </svg>
  )
}
