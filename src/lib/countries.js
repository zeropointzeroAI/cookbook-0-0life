// 个人资料里可选的国家 / 地区（代码 = ISO 3166-1 两位字母，也用来找国旗）
export const COUNTRIES = [
  ['KR', '韩国', 'South Korea', '대한민국'], ['CN', '中国', 'China', '중국'], ['TW', '中国台湾', 'Taiwan', '대만'], ['HK', '中国香港', 'Hong Kong', '홍콩'],
  ['MO', '中国澳门', 'Macau', '마카오'], ['JP', '日本', 'Japan', '일본'], ['SG', '新加坡', 'Singapore', '싱가포르'], ['MY', '马来西亚', 'Malaysia', '말레이시아'],
  ['TH', '泰国', 'Thailand', '태국'], ['VN', '越南', 'Vietnam', '베트남'], ['PH', '菲律宾', 'Philippines', '필리핀'], ['ID', '印度尼西亚', 'Indonesia', '인도네시아'],
  ['IN', '印度', 'India', '인도'], ['US', '美国', 'United States', '미국'], ['CA', '加拿大', 'Canada', '캐나다'], ['MX', '墨西哥', 'Mexico', '멕시코'],
  ['BR', '巴西', 'Brazil', '브라질'], ['GB', '英国', 'United Kingdom', '영국'], ['IE', '爱尔兰', 'Ireland', '아일랜드'], ['FR', '法国', 'France', '프랑스'],
  ['DE', '德国', 'Germany', '독일'], ['IT', '意大利', 'Italy', '이탈리아'], ['ES', '西班牙', 'Spain', '스페인'], ['NL', '荷兰', 'Netherlands', '네덜란드'],
  ['CH', '瑞士', 'Switzerland', '스위스'], ['SE', '瑞典', 'Sweden', '스웨덴'], ['NO', '挪威', 'Norway', '노르웨이'], ['DK', '丹麦', 'Denmark', '덴마크'],
  ['FI', '芬兰', 'Finland', '핀란드'], ['RU', '俄罗斯', 'Russia', '러시아'], ['TR', '土耳其', 'Türkiye', '튀르키예'], ['AE', '阿联酋', 'United Arab Emirates', '아랍에미리트'],
  ['AU', '澳大利亚', 'Australia', '호주'], ['NZ', '新西兰', 'New Zealand', '뉴질랜드'], ['ZA', '南非', 'South Africa', '남아프리카 공화국'],
]
export const countryName = (code, lang) => {
  const c = COUNTRIES.find((x) => x[0] === code)
  return c ? c[lang === 'en' ? 2 : lang === 'ko' ? 3 : 1] : code || ''
}
