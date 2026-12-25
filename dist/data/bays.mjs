// What a shop sells follows its sign, so a noodle place has a noodle counter.
const TRADE=[['shop_food',/麵|豆花|米糕|小吃|食堂|早餐|小館|米食|雞排|滷味|便當|餐|腸|蛋餅|串燒|炸物|地瓜|小食|餅/],['shop_garage',/五金|機車|電器|水電|鎖/],['shop_grocer',/果|花|商店|超商|便利|百貨|麻薏|補給/],['shop_boutique',/服|選物|眼鏡|鐘錶|洗衣|布|皮鞋|設計|照相|空拍|西服/]];
export const tradeOf=sign=>TRADE.find(t=>t[1].test(sign||''))?.[0]||'shop_glass';
// Three bays: the trade itself, then a mix of glass fronts, shutters and neighbours.
export function shopBays(v){const own=tradeOf(v.sign),q=v.id%7,side=['shop_shutter','shop_glass','shop_boutique','shop_grocer','shop_shutter','shop_glass','shop_garage'],one=own==='shop_glass'?'shop_boutique':'shop_glass',a=v.shop?'shop_shutter':side[q]===own?'shop_shutter':side[q],b=side[(q*3+2)%7],c=b===own||b===a?one:b;return v.id%2?[a,own,c]:[own,v.shop?'shop_glass':c,a]}
