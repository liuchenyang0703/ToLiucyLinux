<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from "vue";
import { useSiteData } from "vuepress/client";
import { Layout, useDarkMode } from "vuepress-theme-hope/client";
import { travelList, travelVideo } from "./travel.js";
import type { ECharts } from "echarts";

const site = useSiteData();
const { isDarkMode } = useDarkMode();
const assetPath = (path: string): string => `${site.value.base}${path}`;
const photoPage = (image: string): string => {
  const video = travelVideo(image);
  return video ? `${assetPath("travel-photo.html")}?${new URLSearchParams({ image, video })}` : assetPath(image);
};
const mapElement = ref<HTMLDivElement>();
const albumElement = ref<HTMLDivElement>();
const mapError = ref(false);
const selectedCity = ref(travelList[0]?.city ?? "");
const selectedImage = ref<string>();
const playingImage = ref<string>();
const toggleLive = (image: string): void => { playingImage.value = playingImage.value === image ? undefined : image; };
const selectedTravel = computed(() => travelList.find((item) => item.city === selectedCity.value));
const selectedPlace = computed(() => {
  const city = selectedTravel.value?.city ?? "";
  const filename = selectedImage.value?.split("/").pop()?.replace(/\.[^.]+$/, "") ?? "";
  return filename.startsWith(`${city}-`) ? filename.slice(city.length + 1) : city;
});
const photoList = travelList.flatMap((item) => [item.image, ...(item.additionalImages ?? [])].filter((image): image is string => Boolean(image)).map((image) => ({ ...item, image })));
const albumCity = ref("");
const visiblePhotos = computed(() => albumCity.value ? photoList.filter((item) => item.city === albumCity.value) : photoList);
const provinceCount = new Set(travelList.map((item) => item.province)).size;
const northernmost = travelList.reduce((result, item) => item.coordinates[1] > result.coordinates[1] ? item : result, travelList[0]);
const southernmost = travelList.reduce((result, item) => item.coordinates[1] < result.coordinates[1] ? item : result, travelList[0]);
let chart: ECharts | undefined;
let resizeObserver: ResizeObserver | undefined;
let echartsModule: typeof import("echarts") | undefined;

const selectCity = (city: string, image?: string): void => {
  selectedCity.value = city;
  selectedImage.value = image;
  playingImage.value = undefined;
  renderMap();
};

const moveAlbum = (direction: number): void => {
  albumElement.value?.scrollBy({ left: direction * albumElement.value.clientWidth * 0.8, behavior: "smooth" });
};

const filterAlbum = (city: string): void => {
  albumCity.value = city;
  if (city) selectCity(city);
  else playingImage.value = undefined;
  nextTick(() => { if (albumElement.value) albumElement.value.scrollLeft = 0; });
};

const renderMap = (): void => {
  if (!chart || !echartsModule) return;
  const visited = [...new Set(travelList.map((item) => item.province))];
  chart.setOption({
    backgroundColor: "transparent",
    tooltip: {
      trigger: "item",
      formatter: (params: { name: string; seriesType: string }) => {
        if (params.seriesType === "effectScatter") return params.name;
        const cities = travelList.filter((item) => item.province === params.name).map((item) => item.city);
        return cities.length ? `${params.name}<br/>${cities.join("、")}` : params.name;
      },
    },
    geo: {
      map: "travel-china",
      roam: true,
      scaleLimit: { min: 1, max: 5 },
      layoutCenter: ["50%", "52%"],
      layoutSize: "94%",
      itemStyle: {
        areaColor: "#1c3150",
        borderColor: "#526c88",
        borderWidth: 1,
      },
      emphasis: { itemStyle: { areaColor: "#345572" }, label: { show: false } },
    },
    series: [
      {
        type: "lines",
        coordinateSystem: "geo",
        silent: true,
        z: 2,
        data: selectedTravel.value ? travelList.filter((item) => item.city !== selectedCity.value).map((item) => ({ coords: [selectedTravel.value!.coordinates, item.coordinates] })) : [],
        lineStyle: { color: "#69c9d0", width: 1, opacity: 0.3, curveness: 0.22 },
        effect: { show: true, period: 6, trailLength: 0.15, symbol: "circle", symbolSize: 3, color: "#b9f4ee" },
      },
      {
        type: "map",
        geoIndex: 0,
        data: visited.map((name) => ({
          name,
          itemStyle: { areaColor: "#294c68" },
        })),
        silent: false,
      },
      {
        type: "effectScatter",
        showEffectOn: "render",
        rippleEffect: { scale: 2.5, brushType: "stroke" },
        coordinateSystem: "geo",
        data: travelList.map((item) => ({ name: item.city, value: item.coordinates })),
        symbolSize: (value: number[], params: { dataIndex: number }) =>
          travelList[params.dataIndex]?.city === selectedCity.value ? 16 : 10,
        itemStyle: { color: "#83e0da", borderColor: "#fff", borderWidth: 2, shadowBlur: 12, shadowColor: "#69d8d5" },
        emphasis: { scale: 1.4 },
        z: 3,
      },
    ],
  }, true);
};

onMounted(async () => {
  document.body.setAttribute("data-type", "travel-map");
  try {
    const [echarts, response] = await Promise.all([
      import("echarts"),
      // 边界数据来自 https://geo.datav.aliyun.com/areas_v3/bound/100000_full.json，已保存为站点静态资源。
      fetch(assetPath("travel-china.json")),
    ]);
    if (!response.ok) throw new Error(`地图数据请求失败：${response.status}`);
    const geoJson = await response.json();
    if (!mapElement.value) return;
    echartsModule = echarts;
    echarts.registerMap("travel-china", geoJson);
    await nextTick();
    if (!mapElement.value) return;
    chart = echarts.init(mapElement.value);
    renderMap();
    chart.on("click", (params: { seriesType?: string; name: string }) => {
      if (params.seriesType === "effectScatter") selectCity(params.name);
      else {
        const item = travelList.find((travel) => travel.province === params.name);
        if (item) selectCity(item.city);
      }
    });
    resizeObserver = new ResizeObserver(() => chart?.resize());
    resizeObserver.observe(mapElement.value);
  } catch (error) {
    console.error("旅行地图加载失败", error);
    mapError.value = true;
  }
});

watch(isDarkMode, renderMap);

onUnmounted(() => {
  document.body.removeAttribute("data-type");
  resizeObserver?.disconnect();
  chart?.dispose();
});
</script>

<template>
  <Layout>
    <template #default>
      <main id="main-content" class="vp-page travel-map-page">
        <div class="travel-map-shell">
          <header class="travel-map-heading">
            <div>
              <h1>去过的地方</h1>
            </div>
            <div class="travel-map-stats" aria-label="旅行统计">
              <span><strong>{{ travelList.length }}</strong> 座城市</span>
              <span><strong>{{ provinceCount }}</strong> 个省级地区</span>
            </div>
          </header>

          <div class="travel-map-content">
            <section class="travel-map-panel" aria-label="中国旅行足迹地图">
              <div class="map-title"><h2><span class="map-icon" aria-hidden="true">⌖</span>足迹地图 <em>the map</em></h2><div class="map-statistics"><span class="map-count"><strong>{{ travelList.length }}</strong> 座城市</span><button v-if="northernmost" class="map-count map-city" type="button" @click="selectCity(northernmost.city)"><strong>{{ northernmost.city }}</strong> 最北</button><button v-if="southernmost" class="map-count map-city" type="button" @click="selectCity(southernmost.city)"><strong>{{ southernmost.city }}</strong> 最南</button></div></div>
              <div v-if="mapError" class="travel-map-error" role="status">地图暂时无法加载，请稍后重试。下方仍可浏览全部旅行地点。</div>
              <div ref="mapElement" class="travel-map-canvas" role="img" aria-label="已到访省份和城市的交互式中国地图" />
            </section>

            <aside v-if="selectedTravel" class="travel-map-detail" aria-live="polite">
              <h2 class="postcard-title"><span class="postcard-icon" aria-hidden="true">✎</span>明信片 <em>postcard</em></h2>
              <Transition name="city-switch" mode="out-in">
                <div :key="selectedImage || selectedTravel.city" class="city-card">
                  <div class="postcard-photo"><template v-if="selectedImage || selectedTravel.image"><a :href="photoPage((selectedImage || selectedTravel.image)!)" target="_blank" rel="noopener noreferrer"><video v-if="playingImage === (selectedImage || selectedTravel.image) && travelVideo((selectedImage || selectedTravel.image)!)" :src="assetPath(travelVideo((selectedImage || selectedTravel.image)!)!)" :poster="assetPath((selectedImage || selectedTravel.image)!)" autoplay muted playsinline @ended="playingImage = undefined" /><img v-else :src="assetPath((selectedImage || selectedTravel.image)!)" :alt="`${selectedTravel.city}旅行照片`" /></a><button v-if="travelVideo((selectedImage || selectedTravel.image)!)" type="button" class="map-live-badge" :aria-pressed="playingImage === (selectedImage || selectedTravel.image)" aria-label="播放或停止实况照片" @click="toggleLive((selectedImage || selectedTravel.image)!)">◎ LIVE</button></template><div v-else class="postcard-empty"><strong>{{ selectedTravel.city }}</strong><span>暂无照片</span></div><span class="postcard-stamp">{{ selectedTravel.city }}</span></div>
                  <div class="travel-map-detail-body">
                    <span>{{ selectedTravel.coordinates[1].toFixed(2) }}°N · {{ selectedTravel.coordinates[0].toFixed(2) }}°E</span>
                    <h2>{{ selectedPlace }}</h2>
                    <p v-if="selectedPlace === selectedTravel.city">{{ selectedTravel.description }}</p>
                    <p v-else>{{ selectedTravel.city }}</p>
                  </div>
                </div>
              </Transition>
            </aside>
          </div>

          <section class="travel-map-album" aria-label="旅途相册">
            <div class="album-heading">
              <h2><span class="section-icon" aria-hidden="true">✧</span>{{ albumCity ? `${albumCity}相册` : '旅途相册' }} <em>{{ visiblePhotos.length }} snapshots</em></h2>
              <div class="album-controls"><button type="button" aria-label="向左浏览相册" @click="moveAlbum(-1)">←</button><button type="button" aria-label="向右浏览相册" @click="moveAlbum(1)">→</button></div>
            </div>
            <div ref="albumElement" class="album-scroll">
              <div v-for="item in visiblePhotos" :key="item.image" class="album-card" :data-city="item.city" :class="{ active: selectedCity === item.city && (selectedImage || selectedTravel?.image) === item.image }">
                <button type="button" class="album-open" :aria-pressed="selectedCity === item.city && (selectedImage || selectedTravel?.image) === item.image" @click="selectCity(item.city, item.image)"><video v-if="playingImage === item.image && travelVideo(item.image)" :src="assetPath(travelVideo(item.image)!)" :poster="assetPath(item.image)" autoplay muted playsinline @ended="playingImage = undefined" /><img v-else :src="assetPath(item.image)" :alt="`${item.city}旅行照片`" loading="lazy" /><span>{{ item.image.split('/').pop()?.replace(/\.[^.]+$/, '').replace('-', ' · ') || item.city }}</span></button>
                <button v-if="travelVideo(item.image)" type="button" class="map-live-badge" :aria-pressed="playingImage === item.image" aria-label="播放或停止实况照片" @click="toggleLive(item.image)">◎ LIVE</button>
              </div>
            </div>
            <p v-if="!visiblePhotos.length" class="album-empty">暂无照片</p>
          </section>

          <section class="travel-map-places" aria-label="已点亮的目的地">
            <div class="travel-map-places-heading">
              <h2><span class="section-icon" aria-hidden="true">⌖</span>城市索引 <em>all {{ travelList.length }} cities</em></h2>
            </div>
            <div class="travel-map-chips">
              <button type="button" :class="{ active: !albumCity }" :aria-pressed="!albumCity" @click="filterAlbum('')">全部</button>
              <button v-for="item in travelList" :key="item.city" type="button" :class="{ active: albumCity === item.city }" :aria-pressed="albumCity === item.city" @click="filterAlbum(item.city)"><span v-if="item.image" class="stamp-camera" aria-hidden="true">●</span>{{ item.city }}</button>
            </div>
          </section>
        </div>
      </main>
    </template>
  </Layout>
</template>

<style lang="scss">
.travel-map-page { box-sizing: border-box; width: 100%; max-width: none; min-height: 100vh; padding: calc(var(--navbar-height) + 2rem) 1.25rem 4rem; background: var(--vp-c-bg); }
.theme-container.no-sidebar .vp-page.travel-map-page { max-width: none; }
.travel-map-shell { max-width: 1240px; margin: auto; }
.travel-map-heading { display: flex; align-items: end; justify-content: space-between; gap: 2rem; margin-bottom: 1.75rem; }
.travel-map-eyebrow { color: var(--vp-c-accent); font-size: .72rem; font-weight: 700; letter-spacing: .2em; }
.travel-map-heading h1 { margin: .4rem 0 .6rem; border: 0; font-size: clamp(2.2rem, 5vw, 3.5rem); }
.travel-map-heading p { margin: 0; color: var(--vp-c-text-mute); }
.travel-map-stats { display: flex; gap: 1.2rem; white-space: nowrap; }
.travel-map-stats span { display: flex; flex-direction: column; color: var(--vp-c-text-mute); font-size: .8rem; }
.travel-map-stats strong { color: var(--vp-c-accent); font-size: 1.8rem; line-height: 1.2; }
.travel-map-content { display: grid; grid-template-columns: minmax(0, 1fr) 280px; gap: 1.25rem; }
.travel-map-panel, .travel-map-detail, .travel-map-places { overflow: hidden; background: var(--vp-c-bg-alt); border: 1px solid var(--vp-c-border); border-radius: 22px; }
.travel-map-panel { position: relative; min-width: 0; }
.travel-map-canvas { width: 100%; height: 520px; }
.travel-map-hint { position: absolute; bottom: .9rem; left: 1.2rem; margin: 0; color: var(--vp-c-text-mute); font-size: .75rem; pointer-events: none; }
.travel-map-error { position: absolute; z-index: 2; inset: 0; display: grid; place-items: center; padding: 1.5rem; color: var(--vp-c-text-mute); text-align: center; }
.travel-map-detail { align-self: stretch; }
.travel-map-detail > img { display: block; width: 100%; height: 285px; object-fit: cover; }
.travel-map-detail-body { padding: 1.3rem; }
.travel-map-detail-body span { color: var(--vp-c-accent); font-size: .75rem; font-weight: 700; }
.travel-map-detail-body h2 { margin: .35rem 0; border: 0; font-size: 1.8rem; }
.travel-map-detail-body p { min-height: 3.5em; margin: .5rem 0 1rem; color: var(--vp-c-text-mute); font-size: .9rem; line-height: 1.7; }
.travel-map-detail-body a { font-size: .85rem; font-weight: 600; }
.travel-map-places { margin-top: 1.25rem; padding: 1.25rem 1.5rem 1.5rem; }
.travel-map-places-heading { display: flex; align-items: baseline; justify-content: space-between; gap: 1rem; }
.travel-map-places h2 { margin: 0 0 1rem; border: 0; font-size: 1.2rem; }
.travel-map-places-heading span { color: var(--vp-c-text-mute); font-size: .8rem; }
.travel-map-chips { display: flex; flex-wrap: wrap; gap: .65rem; }
.travel-map-chips button { display: inline-flex; align-items: center; gap: .5rem; padding: .5rem .85rem; color: var(--vp-c-text); background: var(--vp-c-bg); border: 1px solid var(--vp-c-border); border-radius: 999px; cursor: pointer; transition: border-color .2s, background .2s; }
.travel-map-chips button:hover, .travel-map-chips button.active { background: var(--vp-c-bg-elv); border-color: var(--vp-c-accent); }
.travel-map-dot { width: .5rem; height: .5rem; background: #ec7752; border-radius: 50%; }
@media (max-width: 900px) { .travel-map-content { grid-template-columns: 1fr; } .travel-map-detail { display: grid; grid-template-columns: minmax(0, 220px) 1fr; } .travel-map-detail > img { height: 100%; min-height: 220px; } }
@media (max-width: 600px) { .travel-map-page { padding: calc(var(--navbar-height) + 1.2rem) .8rem 2.5rem; } .travel-map-heading { display: block; } .travel-map-stats { margin-top: 1.3rem; } .travel-map-canvas { height: 400px; } .travel-map-detail { display: block; } .travel-map-detail > img { height: 240px; } .travel-map-detail-body p { min-height: 0; } .travel-map-hint { font-size: .68rem; } }
.travel-map-page { padding-top: calc(var(--navbar-height) + 3rem); }
.travel-map-shell { max-width: 1320px; }
.travel-map-heading { margin-bottom: 2rem; }
.travel-map-heading h1 { margin: 0; font-size: clamp(2.5rem, 5vw, 4rem); letter-spacing: -.04em; }
.travel-map-stats { gap: 2rem; }
.travel-map-stats strong { color: var(--vp-c-text); }
.travel-map-content { grid-template-columns: minmax(0, 2fr) minmax(260px, 1fr); gap: 1rem; }
.travel-map-panel { padding: 1.5rem 1.5rem .5rem; background: #111e35; border: 0; }
.map-title { display: flex; justify-content: space-between; align-items: center; color: #a9c3d0; }
.map-title h2 { margin: 0; border: 0; color: #f4f9fa; font-size: 1.2rem; }
.map-title span { font-size: .8rem; }
.travel-map-canvas { height: 500px; }
.travel-map-detail { padding: .8rem; }
.city-card { height: 100%; }
.travel-map-detail .city-card { padding-top: 2.5rem; box-sizing: border-box; }
.city-card > a { display: block; overflow: hidden; height: 340px; border-radius: 15px; }
.city-card img { display: block; width: 100%; height: 100%; object-fit: cover; transition: transform .7s ease; }
.city-card > a:hover img { transform: scale(1.05); }
.travel-map-detail-body { padding: 1.4rem .6rem; }
.travel-map-detail-body span { color: var(--vp-c-text-mute); }
.travel-map-detail-body h2 { font-size: 2.1rem; }
.city-switch-enter-active, .city-switch-leave-active { transition: opacity .2s ease, transform .2s ease; }
.city-switch-enter-from, .city-switch-leave-to { opacity: 0; transform: translateY(8px); }
.travel-map-album { margin-top: 1rem; padding: 1.5rem; background: var(--vp-c-bg-alt); border: 1px solid var(--vp-c-border); border-radius: 22px; }
.travel-map-album h2 { margin: 0; border: 0; font-size: 1.2rem; }
.album-scroll { display: flex; gap: 1rem; overflow-x: auto; padding: 1.2rem 0 .6rem; scroll-snap-type: x proximity; }
.album-card { flex: 0 0 155px; padding: 0; overflow: hidden; background: var(--vp-c-bg); color: var(--vp-c-text); border: 2px solid transparent; border-radius: 14px; cursor: pointer; scroll-snap-align: start; transition: transform .25s ease, border-color .25s ease; }
.album-card:hover { transform: translateY(-5px); }
.album-card.active { border-color: #5fb9b4; }
.album-card img { display: block; width: 100%; aspect-ratio: 3 / 4; object-fit: cover; }
.album-card span { display: block; padding: .75rem; font-size: .95rem; font-weight: 600; text-align: left; }
.travel-map-places { margin-top: 1rem; }
.travel-map-chips button.active { background: #1f4a55; color: white; border-color: #1f4a55; }
.album-card:focus-visible, .travel-map-chips button:focus-visible { outline: 3px solid #5fb9b4; outline-offset: 3px; }
@media (max-width: 900px) { .travel-map-content { grid-template-columns: 1fr; } .travel-map-detail { display: block; } .city-card { display: grid; grid-template-columns: minmax(0, 40%) 1fr; } .travel-map-detail .city-card { padding-top: 0; } .city-card > a { height: 240px; } .travel-map-detail-body { padding: 1rem 1.3rem; } }
@media (max-width: 600px) { .travel-map-page { padding-top: calc(var(--navbar-height) + 1.5rem); } .travel-map-canvas { height: 350px; } .travel-map-panel { padding: 1.2rem .6rem .5rem; } .map-title { padding: 0 .6rem; } .city-card > a { height: 190px; } .travel-map-detail-body h2 { font-size: 1.6rem; } .travel-map-detail-body p { min-height: 0; } .album-card { flex-basis: 130px; } }
.travel-map-album, .travel-map-places { padding: 2rem; }
.album-heading { display: flex; align-items: center; justify-content: space-between; gap: 1rem; }
.album-heading h2 span { margin-left: .4rem; color: var(--vp-c-text-mute); font-size: .8rem; font-weight: 400; }
.album-controls { display: flex; gap: .5rem; }
.album-controls button { display: grid; width: 38px; height: 38px; place-items: center; border: 1px solid var(--vp-c-border); border-radius: 50%; background: var(--vp-c-bg); color: var(--vp-c-text); font-size: 1.1rem; cursor: pointer; transition: background .2s, transform .2s; }
.album-controls button:hover { background: var(--vp-c-bg-elv); transform: scale(1.08); }
.album-scroll { position: relative; gap: 1rem; padding: 1.4rem 0 .7rem; scrollbar-width: thin; scrollbar-color: var(--vp-c-border) transparent; }
.album-card { position: relative; flex-basis: 200px; aspect-ratio: 3 / 4; border: 0; background: #182c3c; text-align: left; isolation: isolate; }
.album-card::after { position: absolute; inset: 35% 0 0; z-index: 0; content: ""; background: linear-gradient(transparent, rgba(6, 20, 30, .8)); pointer-events: none; }
.album-card img { height: 100%; aspect-ratio: auto; transition: transform .6s cubic-bezier(.2,.7,.2,1); }
.album-card:hover img { transform: scale(1.07); }
.album-card:hover { transform: translateY(-4px); }
.album-card.active { box-shadow: inset 0 0 0 3px #8ce0d8; }
.album-card.active::before { position: absolute; z-index: 2; inset: 0; border: 3px solid #8ce0d8; border-radius: inherit; content: ""; pointer-events: none; }
.album-card span { position: absolute; z-index: 1; right: 0; bottom: 0; left: 0; padding: 1rem; color: white; font-size: 1.25rem; }
.album-card small { display: block; margin-top: .2rem; color: rgba(255,255,255,.72); font-size: .72rem; font-weight: 400; }
.travel-map-places h2 { margin-bottom: 1.4rem; }
.city-groups { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0 2rem; }
.city-group { display: grid; grid-template-columns: 6.2em minmax(0, 1fr); align-items: start; gap: .75rem; padding: .8rem 0; border-top: 1px solid var(--vp-c-border); }
.city-group-name { padding-top: .45rem; color: var(--vp-c-text-mute); font-size: .8rem; }
.travel-map-chips { gap: .35rem; }
.travel-map-chips button { padding: .4rem .7rem; border: 0; border-radius: 8px; background: transparent; font-size: .9rem; transition: color .2s, background .2s, transform .2s; }
.travel-map-chips button:hover { background: var(--vp-c-bg); transform: translateY(-2px); }
.travel-map-chips button.active, .travel-map-chips button.active:hover { background: #1f4a55; color: #fff; }
@media (max-width: 900px) { .city-groups { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 600px) { .travel-map-album, .travel-map-places { padding: 1.25rem; } .album-card { flex-basis: 155px; } .city-groups { grid-template-columns: 1fr; } }
.travel-map-album, .travel-map-places { padding: 1.75rem; border: 2px solid rgba(39, 52, 83, .09); border-radius: 30px; color: #1b294b; }
.travel-map-album { background: #f7e3e5; }
.travel-map-places { background: #e4ebf6; }
.album-heading h2, .travel-map-places h2 { display: flex; align-items: center; gap: .7rem; margin: 0; color: #1b294b; font-size: 1.35rem; }
.section-icon { display: grid; flex: 0 0 44px; height: 44px; place-items: center; background: rgba(255,255,255,.72); border-radius: 14px; font-family: sans-serif; font-size: 1.65rem; }
.album-heading h2 em, .travel-map-places h2 em { color: #d65560; font-family: cursive; font-size: .85rem; font-weight: 600; white-space: nowrap; }
.album-controls button { width: 34px; height: 34px; background: rgba(255,255,255,.7); border-color: transparent; color: #1b294b; }
.album-scroll { gap: 1.2rem; padding: 1.5rem .4rem 1rem; scrollbar-color: #a79fa1 rgba(255,255,255,.6); }
.album-empty { margin: .5rem 0 0; color: #6f788b; }
.album-card { flex-basis: 174px; aspect-ratio: auto; padding: 8px 8px 12px; overflow: visible; background: #fff; border: 0; border-radius: 9px; box-shadow: 0 8px 18px rgba(69, 43, 52, .13); transform: rotate(-2deg); }
.album-card:nth-child(even) { transform: rotate(2deg); }
.album-card:hover, .album-card:nth-child(even):hover { transform: translateY(-6px) rotate(0); }
.album-card img { width: 100%; height: 210px; border-radius: 4px; object-fit: cover; }
.album-card:hover img { transform: none; }
.album-card::after { display: none; }
.album-card.active { box-shadow: 0 0 0 3px #dc6670, 0 10px 20px rgba(69,43,52,.16); }
.album-card.active::before { display: none; }
.album-card span { position: static; padding: .55rem 0 0; color: #1b294b; font-size: 1.05rem; font-weight: 700; text-align: center; }
.travel-map-places-heading { margin-bottom: 1.4rem; }
.travel-map-chips { gap: .8rem; }
.travel-map-chips button { --stamp: #db5660; gap: .45rem; padding: .5rem .85rem; color: var(--stamp); background: rgba(255,255,255,.5); border: 2px dashed var(--stamp); border-radius: 10px; font-size: 1rem; font-weight: 700; transform: rotate(-2deg); }
.travel-map-chips button:nth-child(5n + 2) { --stamp: #26365e; transform: rotate(2deg); }
.travel-map-chips button:nth-child(5n + 3) { --stamp: #699b56; }
.travel-map-chips button:nth-child(5n + 4) { --stamp: #c88e3d; transform: rotate(2deg); }
.travel-map-chips button:nth-child(5n) { --stamp: #8062a6; }
.travel-map-chips button:hover { background: #fff; transform: translateY(-3px) rotate(0); }
.travel-map-chips button.active, .travel-map-chips button.active:hover { color: #fff; background: #d6545f; border-color: #d6545f; transform: rotate(0); }
.stamp-camera { display: grid; width: 16px; height: 12px; place-items: center; color: white; background: currentColor; border-radius: 3px; font-size: 0; }
.stamp-camera::after { width: 6px; height: 6px; background: #fff; border-radius: 50%; content: ""; }
.travel-map-chips button .stamp-camera { background: var(--stamp); }
.travel-map-chips button.active .stamp-camera { background: rgba(255,255,255,.4); }
.travel-map-panel { padding: 1.6rem 1.6rem .8rem; background: #192342; border-radius: 30px; }
.map-title h2, .postcard-title { display: flex; align-items: center; gap: .65rem; margin: 0; border: 0; font-size: 1.35rem; }
.map-title h2 { color: #fff; }
.map-icon, .postcard-icon { display: grid; width: 46px; height: 46px; flex: 0 0 46px; place-items: center; border-radius: 14px; font-family: sans-serif; font-size: 1.7rem; }
.map-icon { background: rgba(255,255,255,.1); }
.map-title em, .postcard-title em { color: #dc5864; font-family: cursive; font-size: .85rem; white-space: nowrap; }
.map-count { padding: .5rem .85rem; background: rgba(255,255,255,.1); border-radius: 999px; color: #d3d9e8; white-space: nowrap; }
.map-count strong { color: #d7eb7e; font-size: 1.2rem; }
.map-statistics { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: .4rem; }
.map-city { border: 0; cursor: pointer; font: inherit; transition: background .2s; }
.map-city:hover { background: rgba(255,255,255,.2); }
.map-city:focus-visible { outline: 2px solid #d7eb7e; outline-offset: 2px; }
@media (max-width: 600px) { .map-title { align-items: flex-start; flex-direction: column; gap: .8rem; } .map-statistics { justify-content: flex-start; } .map-count { padding: .4rem .65rem; } .map-count strong { font-size: 1rem; } }
.travel-map-detail { padding: 1.6rem; background: #fbf4df; border: 2px solid #eee6d3; border-radius: 30px; color: #1b294b; }
.postcard-title { color: #1b294b; }
.postcard-icon { background: rgba(255,255,255,.72); }
.travel-map-detail .city-card { height: auto; padding-top: 3rem; }
.postcard-photo { position: relative; padding: 8px; background: #fff; border-radius: 12px; box-shadow: 0 10px 20px rgba(55,44,31,.12); }
.postcard-photo a { display: block; height: 310px; overflow: hidden; border-radius: 5px; background: #f2eee5; }
.postcard-open { position: relative; display: block; width: 100%; height: 310px; padding: 0; overflow: hidden; border: 0; border-radius: 5px; background: #f2eee5; cursor: pointer; }
.album-open { display: block; width: 100%; padding: 0; border: 0; background: transparent; cursor: pointer; }
.album-more, .more-photos { display: block; padding: .3rem 0 0; border: 0; background: transparent; color: #b54d58; font-size: .75rem; cursor: pointer; }
.album-more { width: 100%; text-align: center; }
.map-live-badge { border: 0; cursor: pointer; }
.map-live-badge, .album-card .map-live-badge { position: absolute; z-index: 2; top: 1rem; left: 1rem; right: auto; bottom: auto; padding: .3rem .5rem; color: #fff; background: rgba(15,20,28,.65); border-radius: 999px; font-size: .65rem; font-weight: 700; line-height: 1; }
.postcard-empty { display: flex; height: 310px; flex-direction: column; align-items: center; justify-content: center; gap: .5rem; border-radius: 5px; background: #dcece8; color: #1b294b; }
.postcard-empty strong { font-size: 2rem; }
.postcard-empty span { color: #667e7c; font-size: .85rem; }
.city-card .postcard-photo img { display: block; width: 100%; height: 100%; object-fit: cover; object-position: center bottom; transition: transform .7s ease; }
.city-card .postcard-photo video { display: block; width: 100%; height: 100%; object-fit: cover; object-position: center bottom; }
.album-card video { display: block; width: 100%; height: 210px; border-radius: 4px; object-fit: cover; }
@media (max-width: 600px) { .album-card video { height: 180px; } }
.postcard-photo a:hover img { transform: scale(1.05); }
.postcard-stamp { position: absolute; top: -10px; right: -9px; padding: .35rem .65rem; color: #fff; background: #d6545f; border: 2px dashed #fff; outline: 2px solid #d6545f; transform: rotate(9deg); font-weight: 700; }
.travel-map-detail-body { padding: 1.4rem .15rem; }
.travel-map-detail-body span { color: #72809d; font-size: .85rem; letter-spacing: .04em; }
.travel-map-detail-body h2 { color: #1b294b; }
.travel-map-detail-body p { color: #66738f; }
@media (max-width: 900px) { .travel-map-detail .city-card { display: grid; grid-template-columns: minmax(0, 40%) 1fr; gap: 1.2rem; padding-top: 3rem; } .postcard-photo a, .postcard-open, .postcard-empty { height: 220px; } .travel-map-detail-body { padding: .5rem 0; } }
@media (max-width: 600px) { .travel-map-panel, .travel-map-detail { padding: 1.1rem; border-radius: 22px; } .map-title h2, .postcard-title { font-size: 1.1rem; } .map-icon, .postcard-icon { width: 38px; height: 38px; flex-basis: 38px; } .postcard-photo a, .postcard-open, .postcard-empty { height: 160px; } .travel-map-detail .city-card { gap: .8rem; } .postcard-stamp { font-size: .75rem; } }
@media (max-width: 600px) { .travel-map-album, .travel-map-places { padding: 1.1rem; border-radius: 22px; } .album-card { flex-basis: 145px; } .album-card img { height: 180px; } .album-heading h2, .travel-map-places h2 { gap: .4rem; font-size: 1.15rem; } .album-heading h2 em, .travel-map-places h2 em { font-size: .7rem; } .section-icon { flex-basis: 36px; height: 36px; } .travel-map-chips { gap: .55rem; } .travel-map-chips button { font-size: .9rem; } }
[data-theme="dark"] .travel-map-detail { background: #262b38; border-color: #394151; color: #edf1f7; }
[data-theme="dark"] .postcard-title, [data-theme="dark"] .travel-map-detail-body h2 { color: #f0f2f7; }
[data-theme="dark"] .postcard-icon, [data-theme="dark"] .section-icon { background: rgba(255,255,255,.1); color: #e7eaf3; }
[data-theme="dark"] .travel-map-detail-body span, [data-theme="dark"] .travel-map-detail-body p { color: #b3bed0; }
[data-theme="dark"] .postcard-photo { background: #e6e3df; }
[data-theme="dark"] .travel-map-album { background: #382a35; border-color: #58404d; }
[data-theme="dark"] .travel-map-places { background: #252f42; border-color: #3b485e; }
[data-theme="dark"] .album-heading h2, [data-theme="dark"] .travel-map-places h2 { color: #edf1f7; }
[data-theme="dark"] .album-heading h2 em, [data-theme="dark"] .travel-map-places h2 em { color: #f2919b; }
[data-theme="dark"] .album-controls button { background: #4b3b48; color: #f5edf1; }
[data-theme="dark"] .album-controls button:hover { background: #65505e; }
[data-theme="dark"] .album-empty { color: #d6bdc7; }
[data-theme="dark"] .travel-map-chips button { --stamp: #f1909b; background: rgba(255,255,255,.06); }
[data-theme="dark"] .travel-map-chips button:nth-child(5n + 2) { --stamp: #b9c9f2; }
[data-theme="dark"] .travel-map-chips button:nth-child(5n + 3) { --stamp: #a4d68e; }
[data-theme="dark"] .travel-map-chips button:nth-child(5n + 4) { --stamp: #efc281; }
[data-theme="dark"] .travel-map-chips button:nth-child(5n) { --stamp: #d2b5ee; }
[data-theme="dark"] .travel-map-chips button:hover { background: rgba(255,255,255,.14); }
[data-theme="dark"] .travel-map-chips button.active, [data-theme="dark"] .travel-map-chips button.active:hover { color: #fff; background: #b84553; border-color: #b84553; }
@media (max-width: 600px) {
  .travel-map-heading { gap: .75rem; }
  .travel-map-stats { flex-wrap: wrap; gap: 1rem; }
  .travel-map-panel, .travel-map-detail, .travel-map-album, .travel-map-places { min-width: 0; }
  .travel-map-detail .city-card { grid-template-columns: minmax(0, 1fr); padding-top: 1.4rem; }
  .postcard-photo a, .postcard-open, .postcard-empty { height: min(65vw, 280px); }
  .travel-map-detail-body { min-width: 0; overflow-wrap: anywhere; }
  .album-heading { flex-wrap: wrap; }
  .album-heading h2 { flex-wrap: wrap; min-width: 0; }
  .album-scroll { overscroll-behavior-x: contain; -webkit-overflow-scrolling: touch; }
  .album-card { flex-shrink: 0; }
  .album-card span { overflow-wrap: anywhere; }
  .travel-map-chips button { min-height: 44px; }
  .map-live-badge, .album-card .map-live-badge { min-height: 36px; }
}
@media (prefers-reduced-motion: reduce) { .city-switch-enter-active, .city-switch-leave-active, .city-card img, .album-card, .album-card img { transition: none; } }
</style>
