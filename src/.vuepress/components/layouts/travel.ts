// 旅游相册与足迹地图共用此列表。新增照片时，同时填写所在省份和经纬度即可自动点亮地图。
export interface TravelItem {
  city: string;
  image?: string;
  additionalImages?: string[];
  description: string;
  province: string;
  coordinates: [number, number];
}

const liveImages = new Set(["Travel/石家庄-河北博物院.jpg","Travel/石家庄-湾里庙步行街.jpg","Travel/石家庄.jpg","Travel/上海.jpg","Travel/乌鲁木齐-国际大巴扎.jpg","Travel/乌鲁木齐.jpg","Travel/北京-中国海关博物馆.jpg","Travel/北京-军事博物馆.jpg","Travel/北京-古北水镇.jpg","Travel/北京-司马台长城.jpg","Travel/北京-天坛.jpg","Travel/北京-景山公园.jpg","Travel/北京-雁栖湖.jpg","Travel/北京-雍和宫.jpg","Travel/北京-颐和园.jpg","Travel/北京.jpg","Travel/南京-中山陵.jpg","Travel/南京-南京博物院.jpg","Travel/南京-古鸡鸣寺.jpg","Travel/南京-夫子庙.jpg","Travel/南京-总统府.jpg","Travel/南京-明孝陵.jpg","Travel/南京-梧桐大道.jpg","Travel/南京-玄武湖.jpg","Travel/南京-秦淮河.jpg","Travel/南京-美龄宫.jpg","Travel/南京-音乐台.jpg","Travel/南京.jpg","Travel/博乐.jpg","Travel/咸阳-咸阳湖.jpg","Travel/咸阳-福园巷子.jpg","Travel/咸阳.jpg","Travel/天津-瓷房子.jpg","Travel/天津.jpg","Travel/太原.jpg","Travel/威海-国际海水浴场.jpg","Travel/威海-火炬八街.jpg","Travel/威海-金海湾栈桥.jpg","Travel/威海.jpg","Travel/成都-成都博物馆.jpg","Travel/成都.jpg","Travel/昌吉.jpg","Travel/杭州-城市阳台.jpg","Travel/杭州-雷峰塔.jpg","Travel/榆林.jpg","Travel/济南-曲水亭街.jpg","Travel/济南-趵突泉.jpg","Travel/济南.jpg","Travel/烟台-养马岛.jpg","Travel/烟台-渔人码头.jpg","Travel/烟台-烟台山.jpg","Travel/烟台.jpg","Travel/芮城.jpg","Travel/西安-后海.jpg","Travel/西安-大唐不夜城.jpg","Travel/西安-汉城湖.jpg","Travel/西安.jpg","Travel/运城.jpg","Travel/青岛-小红楼美术馆.jpg","Travel/青岛-小麦岛.jpg","Travel/青岛-教堂.jpg","Travel/青岛-青岛海底世界.jpg","Travel/青岛.jpg"]);
export const travelVideo = (image: string): string | undefined => liveImages.has(image) ? image.replace(/\.jpe?g$/i, ".mp4") : undefined;
export const travelList: TravelItem[] = [
  { city: "北京", image: "Travel/北京.jpg", additionalImages: ["Travel/北京-中国海关博物馆.jpg","Travel/北京-什刹海.jpg","Travel/北京-军事博物馆.jpg","Travel/北京-古北水镇.jpg","Travel/北京-司马台长城.jpg","Travel/北京-天坛.jpg","Travel/北京-景山公园.jpg","Travel/北京-雁栖湖.jpg","Travel/北京-雍和宫.jpg","Travel/北京-颐和园.jpg"], description: "古都北京，历史与现代在这里相遇。", province: "北京市", coordinates: [116.4074, 39.9042] },
  { city: "石家庄", image: "Travel/石家庄.jpg", additionalImages: ["Travel/石家庄-河北博物院.jpg", "Travel/石家庄-湾里庙步行街.jpg"], description: "走进石家庄，探寻城市里的历史与烟火。", province: "河北省", coordinates: [114.5149, 38.0428] },
  { city: "上海", image: "Travel/上海.jpg", description: "漫步上海，感受摩登都市的昼与夜。", province: "上海市", coordinates: [121.4737, 31.2304] },
  { city: "南京", image: "Travel/南京.jpg", additionalImages: ["Travel/南京-中山陵.jpg","Travel/南京-南京博物院.jpg","Travel/南京-古鸡鸣寺.jpg","Travel/南京-夫子庙.jpg","Travel/南京-总统府.jpg","Travel/南京-明孝陵.jpg","Travel/南京-梧桐大道.jpg","Travel/南京-玄武湖.jpg","Travel/南京-秦淮河.jpg","Travel/南京-美龄宫.jpg","Travel/南京-音乐台.jpg"], description: "行走南京，遇见古鸡鸣寺的悠然与古韵。", province: "江苏省", coordinates: [118.7969, 32.0603] },
  { city: "天津", image: "Travel/天津.jpg", additionalImages: ["Travel/天津-瓷房子.jpg"], description: "海河之畔，遇见天津独特的城市风情。", province: "天津市", coordinates: [117.2000, 39.1333] },
  { city: "呼和浩特", description: "走进呼和浩特，感受青城的风景与人文。", province: "内蒙古自治区", coordinates: [111.7492, 40.8426] },
  { city: "杭州", image: "Travel/杭州.jpeg", additionalImages: ["Travel/杭州-城市阳台.jpg","Travel/杭州-雷峰塔.jpg"], description: "山水杭州，一城诗意半城湖。", province: "浙江省", coordinates: [120.1551, 30.2741] },
  { city: "济南", image: "Travel/济南.jpg", additionalImages: ["Travel/济南-曲水亭街.jpg","Travel/济南-趵突泉.jpg"], description: "泉城济南，寻访街巷里的清泉与烟火。", province: "山东省", coordinates: [117.1201, 36.6512] },
  { city: "青岛", image: "Travel/青岛.jpg", additionalImages: ["Travel/青岛-小红楼美术馆.jpg","Travel/青岛-小麦岛.jpg","Travel/青岛-教堂.jpg","Travel/青岛-青岛海底世界.jpg"], description: "吹过海风，收藏青岛的碧海与红瓦。", province: "山东省", coordinates: [120.3826, 36.0671] },
  { city: "烟台", image: "Travel/烟台.jpg", additionalImages: ["Travel/烟台-养马岛.jpg","Travel/烟台-月亮湾.jpg","Travel/烟台-渔人码头.jpg","Travel/烟台-烟台山.jpg"], description: "漫游烟台，在山海之间遇见浪漫与惬意。", province: "山东省", coordinates: [121.4479, 37.4638] },
  { city: "威海", image: "Travel/威海.jpg", additionalImages: ["Travel/威海-国际海水浴场.jpg","Travel/威海-火炬八街.jpg","Travel/威海-金海湾栈桥.jpg"], description: "行至威海，收藏海岸线上的清风与蔚蓝。", province: "山东省", coordinates: [122.1204, 37.5131] },
  { city: "太原", image: "Travel/太原.jpg", description: "走进太原，感受厚重悠长的晋阳文化。", province: "山西省", coordinates: [112.5489, 37.8706] },
  { city: "运城", image: "Travel/运城.jpg", description: "在河东大地，遇见运城的人文与风景。", province: "山西省", coordinates: [111.0075, 35.0264] },
  { city: "芮城", image: "Travel/芮城.jpg", description: "行至芮城，记录黄河岸边的古老故事。", province: "山西省", coordinates: [110.6942, 34.6936] },
  { city: "西安", image: "Travel/西安.jpg", additionalImages: ["Travel/西安-后海.jpg","Travel/西安-大唐不夜城.jpg","Travel/西安-汉城湖.jpg"], description: "长安一梦，穿行在古城墙与市井之间。", province: "陕西省", coordinates: [108.9398, 34.3416] },
  { city: "咸阳", image: "Travel/咸阳.jpg", additionalImages: ["Travel/咸阳-咸阳湖.jpg","Travel/咸阳-福园巷子.jpg"], description: "渭水之滨，探寻咸阳深厚的历史印记。", province: "陕西省", coordinates: [108.7089, 34.3296] },
  { city: "榆林", image: "Travel/榆林.jpg", description: "塞上榆林，感受大漠边城的辽阔。", province: "陕西省", coordinates: [109.7341, 38.2852] },
  { city: "成都", image: "Travel/成都.jpg", additionalImages: ["Travel/成都-成都博物馆.jpg"], description: "在成都，把日子过成悠闲的旅行。", province: "四川省", coordinates: [104.0665, 30.5728] },
  { city: "乌鲁木齐", image: "Travel/乌鲁木齐.jpg", additionalImages: ["Travel/乌鲁木齐-国际大巴扎.jpg"], description: "从乌鲁木齐出发，看见天山脚下的辽阔。", province: "新疆维吾尔自治区", coordinates: [87.6168, 43.8256] },
  { city: "昌吉", image: "Travel/昌吉.jpg", description: "走过昌吉，收藏新疆明亮而热烈的风景。", province: "新疆维吾尔自治区", coordinates: [87.3082, 44.0112] },
  { city: "博乐", image: "Travel/博乐.jpg", description: "抵达博乐，奔赴雪山、草原与湖泊。", province: "新疆维吾尔自治区", coordinates: [82.0511, 44.8539] },
];
