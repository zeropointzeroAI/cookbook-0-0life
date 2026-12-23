import Avatar from './Avatar.jsx'
import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { useI18n } from '../lib/i18n.jsx'
import { imgUrl } from '../lib/api.js'
import { VerifiedIcon, StarIcon } from './Icons.jsx'

// 作者署名：有新站账号用账号资料，否则用迁移来的 byline
export function Byline({ item, small }) {
  const { t } = useI18n()
  const name = item.author?.display_name || item.byline?.name || '0.0LIFE'
  const avatar = imgUrl(item.author?.avatar_url || item.byline?.avatar_url)
  const verified = item.byline?.verified ?? !item.author
  const size = small ? 'w-7 h-7 text-[11px]' : 'w-9 h-9 text-xs'
  return (
    <span className="inline-flex items-center gap-2 text-muted text-[15px]">
      {item.author
        ? <Avatar user={item.author} size={small ? 28 : 36} />
        : avatar
          ? <img src={avatar} alt="" className={`${size} rounded-full object-cover bg-line`} loading="lazy" />
          : <span className={`${size} rounded-full bg-ink text-white grid place-items-center font-semibold`}>0.0</span>}
      <span className="truncate">{t('card.by')} {name}</span>
      {verified && <VerifiedIcon className="text-primary shrink-0" />}
    </span>
  )
}

export function Meta({ recipe }) {
  const { t } = useI18n()
  if (!recipe) return null
  const parts = [
    recipe.minutes && `${recipe.minutes} min`,
    recipe.difficulty && t(`difficulty.${recipe.difficulty}`),
    recipe.servings && `${t('card.serves')} ${recipe.servings}`,
  ].filter(Boolean)
  return <p className="font-mono text-[13px] sm:text-[14px] text-muted tracking-tight">{parts.join(' · ')}</p>
}

export function CategoryLabel({ item }) {
  const { pick } = useI18n()
  const c = item.categories?.find((x) => x.type === item.type) ?? item.categories?.[0]
  const text = c ? pick(c.name) : item.recipe?.cuisine
  return text ? <p className="eyebrow">{text}</p> : null
}

// 鼠标悬停时卡片轻微 3D 倾斜（触屏和"减少动态效果"时不启用）
function useTilt() {
  const ref = useRef(null)
  const fine = typeof window !== 'undefined' && window.matchMedia?.('(hover: hover) and (pointer: fine)').matches
    && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (!fine) return { ref }
  return {
    ref,
    onPointerMove: (e) => {
      const el = ref.current; if (!el) return
      const r = el.getBoundingClientRect()
      const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5
      el.style.transform = `perspective(900px) rotateX(${(-y * 5).toFixed(2)}deg) rotateY(${(x * 6).toFixed(2)}deg) translateY(-2px)`
    },
    onPointerLeave: () => { if (ref.current) ref.current.style.transform = '' },
  }
}

export function RecipeCard({ item, hot = false }) {
  const { pick, t } = useI18n()
  const tilt = useTilt()
  const cover = imgUrl(item.cover_url)
  return (
    <Link to={`/recipes/${item.id}`} {...tilt} className="group block card overflow-hidden transition-[transform,box-shadow] duration-200 hover:shadow-lg will-change-transform">
      <div className="relative">
        {cover && <img src={cover} alt="" loading="lazy" className="w-full aspect-[16/9] object-cover" />}
        {hot && <span className="absolute top-12 sm:top-14 left-0 z-10 inline-flex items-center h-7 pl-3 pr-5 bg-primary text-white text-[13px] font-bold tracking-[0.06em] [clip-path:polygon(0_0,100%_0,calc(100%-8px)_50%,100%_100%,0_100%)]">Hot</span>}
        <div className={`${cover ? 'absolute top-3 left-3 sm:top-4 sm:left-4' : 'px-3 pt-3 sm:px-8 sm:pt-6'} flex gap-1.5`}>
          {item.featured && <span className="px-2.5 py-0.5 rounded-full bg-primary text-white text-[12px] sm:text-[14px]">{t('ra.recommended')}</span>}
          {item.status && item.status !== 'published' && <span className="px-2.5 py-0.5 rounded-full bg-ink text-white text-[12px] sm:text-[14px]">{t('ra.hidden')}</span>}
        </div>
      </div>
      <div className="p-3 sm:p-8 grid gap-1.5 sm:gap-3">
        <CategoryLabel item={item} />
        <h3 className="font-serif text-[18px] sm:text-[34px] leading-[1.15] tracking-[-0.01em]">{pick(item.title)}</h3>
        {pick(item.summary) && <p className="hidden sm:block text-muted text-[17px] leading-relaxed line-clamp-4">{pick(item.summary)}</p>}
        <Meta recipe={item.recipe} />
        <div className="mt-1 hidden sm:block"><Byline item={item} /></div>
      </div>
    </Link>
  )
}

export function Price({ product }) {
  const { lang } = useI18n()
  if (product?.price == null || Number(product.price) === 0) return null
  const cur = product.currency || 'KRW'
  const fmt = new Intl.NumberFormat(lang === 'zh' ? 'zh-CN' : lang, { style: 'currency', currency: cur, maximumFractionDigits: cur === 'KRW' ? 0 : 2 })
  return <span className="font-medium">{fmt.format(Number(product.price))}</span>
}

export function Rating({ value }) {
  if (!value) return null
  return <span className="inline-flex items-center gap-1 text-muted"><StarIcon className="text-primary" width={15} height={15} />{Number(value).toFixed(1)}</span>
}

export function ProductCard({ item }) {
  const { pick } = useI18n()
  const tilt = useTilt()
  const cover = imgUrl(item.cover_url)
  const brand = item.product?.brand
  return (
    <Link to={`/products/${item.id}`} {...tilt} className="group flex flex-col card overflow-hidden transition-[transform,box-shadow] duration-200 hover:shadow-lg will-change-transform">
      {cover
        ? <img src={cover} alt="" loading="lazy" className="w-full aspect-square object-cover bg-white" />
        : <div className="w-full aspect-[4/3] bg-bg grid place-items-center font-serif text-4xl text-muted">{(brand || pick(item.title)).slice(0, 2).toUpperCase()}</div>}
      <div className="p-3 sm:p-5 grid gap-1.5 sm:gap-2 flex-1 content-start">
        {brand && <p className="eyebrow">{brand}</p>}
        <h3 className="font-serif text-[17px] sm:text-[22px] leading-[1.2] line-clamp-3">{pick(item.title)}</h3>
        {pick(item.summary) && <p className="hidden sm:block text-muted text-[15px] leading-relaxed line-clamp-3">{pick(item.summary)}</p>}
        <div className="mt-2 hidden sm:block"><Byline item={item} small /></div>
        <div className="flex items-center justify-between mt-1 text-[15px]"><Price product={item.product} /><Rating value={item.product?.rating} /></div>
      </div>
    </Link>
  )
}

export function ItemCard({ item }) {
  return item.type === 'recipe' ? <RecipeCard item={item} /> : <ProductCard item={item} />
}

// 瀑布流：CSS 多列布局，卡片高低不一自然错落
export function Masonry({ items, cols = 'columns-2 lg:columns-3', below }) {
  return (
    <div className={`${cols} gap-3 sm:gap-6 [&>*]:mb-3 sm:[&>*]:mb-6 [&>*]:break-inside-avoid`}>
      {items.map((it) => (
        <div key={it.id}>
          <div className={it.status && it.status !== 'published' ? 'opacity-50' : ''}><ItemCard item={it} /></div>
          {below?.(it)}
        </div>
      ))}
    </div>
  )
}
