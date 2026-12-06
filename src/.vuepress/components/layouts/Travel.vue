<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, resolveComponent } from "vue";
import { useSiteData } from "vuepress/client";
import { Layout, useDarkMode } from "vuepress-theme-hope/client";
import { travelList, travelVideo } from "./travel.js";
import type { TravelItem } from "./travel.js";

const site = useSiteData();
const CommentService = resolveComponent("CommentService");
const { isDarkMode } = useDarkMode();
const assetPath = (path: string): string => `${site.value.base}${path}`;
const photoPage = (image: string): string => {
  const video = travelVideo(image);
  return video ? `${assetPath("travel-photo.html")}?${new URLSearchParams({ image, video })}` : assetPath(image);
};
const photoList = travelList.flatMap((item) => [item.image, ...(item.additionalImages ?? [])].filter((image): image is string => Boolean(image)).map((image) => ({ ...item, image })));
const citiesWithPhotos = travelList.filter((item) => item.image || item.additionalImages?.length).map((item) => item.image ? item : { ...item, image: item.additionalImages![0], additionalImages: item.additionalImages!.slice(1) });
const currentIndex = ref(0);
const playingImage = ref<string>();
const galleryCity = ref<TravelItem>();
const galleryDialog = ref<HTMLDialogElement>();
const galleryImages = computed(() => galleryCity.value ? [galleryCity.value.image, ...(galleryCity.value.additionalImages ?? [])].filter((image): image is string => Boolean(image)) : []);
const photoName = (image: string): string => image.split('/').pop()?.replace(/\.[^.]+$/, '').replace('-', ' · ') || '';
const openGallery = async (item: TravelItem): Promise<void> => {
  galleryCity.value = item;
  playingImage.value = undefined;
  await nextTick();
  if (galleryDialog.value && !galleryDialog.value.open) galleryDialog.value.showModal();
};
const closeGallery = (): void => { galleryCity.value = undefined; playingImage.value = undefined; };
const toggleLive = (image: string): void => { playingImage.value = playingImage.value === image ? undefined : image; };
const currentTravel = computed(() => photoList[currentIndex.value]);
let carouselTimer: ReturnType<typeof setInterval> | undefined;

const showNext = (): void => {
  currentIndex.value = (currentIndex.value + 1) % photoList.length;
};

const showPrevious = (): void => {
  currentIndex.value = (currentIndex.value - 1 + photoList.length) % photoList.length;
};

const startCarousel = (): void => {
  if (!carouselTimer) carouselTimer = setInterval(showNext, 4500);
};

const stopCarousel = (): void => {
  if (carouselTimer) clearInterval(carouselTimer);
  carouselTimer = undefined;
};

onMounted(() => {
  document.body.setAttribute("data-type", "travel");
  startCarousel();
});

onUnmounted(() => {
  document.body.removeAttribute("data-type");
  stopCarousel();
});
</script>

<template>
  <Layout>
    <template #default>
      <main id="main-content" class="vp-page travel-page">
        <div class="travel-shell">
          <header class="travel-hero" @mouseenter="stopCarousel" @mouseleave="startCarousel">
            <Transition name="travel-hero-fade">
              <img
                :key="currentTravel.image"
                :src="assetPath(currentTravel.image)"
                :alt="`${currentTravel.city}旅行照片`"
              />
            </Transition>
            <div class="travel-hero-mask" />
            <div class="travel-hero-content">
              <span>TRAVEL MEMORIES</span>
              <h1>旅行足迹</h1>
              <p>走过山川湖海，把沿途的故事留在这里</p>
              <strong>{{ travelList.length }} 个目的地</strong>
            </div>
            <div class="travel-carousel">
              <button type="button" aria-label="上一张旅行照片" @click="showPrevious">‹</button>
              <span>{{ String(currentIndex + 1).padStart(2, "0") }} / {{ String(photoList.length).padStart(2, "0") }}</span>
              <button type="button" aria-label="下一张旅行照片" @click="showNext">›</button>
            </div>
          </header>

          <div class="travel-heading">
            <div>
              <span>MY JOURNEY</span>
              <h2>去过的地方</h2>
            </div>
            <p>每一次出发，都是生活写下的新章节。</p>
          </div>

          <section class="travel-grid" aria-label="旅游相册">
            <figure v-for="(item, index) in citiesWithPhotos" :key="item.city" class="travel-card">
              <a v-if="item.image" class="travel-photo" :href="photoPage(item.image)" target="_blank" rel="noopener noreferrer">
                <video v-if="playingImage === item.image && travelVideo(item.image)" :src="assetPath(travelVideo(item.image)!)" :poster="assetPath(item.image)" autoplay muted playsinline @ended="playingImage = undefined" /><img v-else :src="assetPath(item.image)" :alt="`${item.city}旅行照片`" loading="lazy" />
                <span class="travel-index">{{ String(index + 1).padStart(2, "0") }}</span>
              </a>
              <div v-else class="travel-no-photo">暂无照片</div>
              <button v-if="item.image && travelVideo(item.image)" type="button" class="travel-live-badge" :aria-label="playingImage === item.image ? '停止播放实况照片' : '播放实况照片'" :aria-pressed="playingImage === item.image" @click="toggleLive(item.image)">◎ LIVE</button>
              <figcaption>
                <h3>{{ item.city }}</h3>
                <p>{{ item.description }}</p>
                <button v-if="item.additionalImages?.length" class="travel-view" type="button" @click="openGallery(item)">查看更多照片 →</button>
                <a v-else-if="item.image" class="travel-view" :href="photoPage(item.image)" target="_blank" rel="noopener noreferrer">查看照片 →</a>
              </figcaption>
            </figure>
          </section>

          <dialog ref="galleryDialog" class="travel-gallery-dialog" aria-labelledby="travel-gallery-title" @close="closeGallery" @click.self="galleryDialog?.close()">
            <div v-if="galleryCity" class="travel-gallery-inner">
              <header class="travel-gallery-header"><h2 id="travel-gallery-title">{{ galleryCity.city }}</h2><button type="button" aria-label="关闭相册" @click="galleryDialog?.close()">×</button></header>
              <div class="travel-gallery-list">
                <figure v-for="image in galleryImages" :key="image" class="travel-gallery-item">
                  <div class="travel-gallery-media">
                    <video v-if="playingImage === image && travelVideo(image)" :src="assetPath(travelVideo(image)!)" :poster="assetPath(image)" autoplay muted playsinline @ended="playingImage = undefined" />
                    <img v-else :src="assetPath(image)" :alt="photoName(image)" loading="lazy" />
                    <button v-if="travelVideo(image)" type="button" class="travel-live-badge" :aria-pressed="playingImage === image" :aria-label="playingImage === image ? '停止播放实况照片' : '播放实况照片'" @click="toggleLive(image)">◎ LIVE</button>
                  </div>
                  <figcaption>{{ photoName(image) }}</figcaption>
                </figure>
              </div>
            </div>
          </dialog>

          <div class="travel-end">
            <span>✦</span>
            <p>旅途仍在继续，下一站见</p>
          </div>

          <div class="travel-comments">
            <component :is="CommentService" :darkmode="isDarkMode" />
          </div>
        </div>
      </main>
    </template>
  </Layout>
</template>

<style lang="scss">
.travel-page {
  box-sizing: border-box;
  width: 100%;
  max-width: none;
  min-height: calc(100vh - var(--navbar-height));
  background: radial-gradient(circle at 10% 10%, rgba(82, 151, 126, 0.1), transparent 28rem), radial-gradient(circle at 90% 35%, rgba(217, 156, 94, 0.1), transparent 25rem);
}

.theme-container.no-sidebar .vp-page.travel-page {
  padding: calc(var(--navbar-height) + 2rem) 1.25rem 3rem;
}

.travel-shell { width: 100%; max-width: 1120px; margin-inline: auto; }
.travel-hero { position: relative; min-height: 430px; overflow: hidden; color: #fff; border-radius: 28px; box-shadow: 0 20px 55px rgba(24, 42, 35, 0.2); }
.travel-hero > img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: center 75%; }
.travel-hero > video { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: center 75%; }
.travel-hero-mask { position: absolute; inset: 0; background: linear-gradient(90deg, rgba(10, 25, 22, 0.76), rgba(10, 25, 22, 0.2) 65%, rgba(10, 25, 22, 0.08)); }
.travel-hero-content { position: absolute; z-index: 1; left: clamp(1.5rem, 6vw, 4.5rem); bottom: clamp(2rem, 8vw, 4.5rem); max-width: 580px; }
.travel-hero-content > span, .travel-heading span { font-size: 0.72rem; font-weight: 700; letter-spacing: 0.22em; opacity: 0.82; }
.travel-hero h1 { margin: 0.5rem 0 0.8rem; color: inherit; font-size: clamp(2.8rem, 8vw, 5.2rem); line-height: 1; border: 0; }
.travel-hero p { margin: 0 0 1.3rem; font-size: clamp(0.95rem, 2vw, 1.12rem); opacity: 0.88; }
.travel-hero strong { display: inline-block; padding: 0.45rem 0.85rem; font-size: 0.78rem; background: rgba(255, 255, 255, 0.16); border: 1px solid rgba(255, 255, 255, 0.32); border-radius: 999px; backdrop-filter: blur(10px); }
.travel-hero-fade-enter-active, .travel-hero-fade-leave-active { transition: opacity 0.8s ease, transform 1.2s ease; }
.travel-hero-fade-enter-from { opacity: 0; transform: scale(1.04); }
.travel-hero-fade-leave-to { opacity: 0; }
.travel-carousel { position: absolute; z-index: 2; right: 1.5rem; bottom: 1.5rem; display: flex; align-items: center; gap: 0.65rem; padding: 0.35rem 0.45rem; color: #fff; background: rgba(8, 18, 16, 0.28); border: 1px solid rgba(255, 255, 255, 0.28); border-radius: 999px; backdrop-filter: blur(10px); }
.travel-carousel span { min-width: 3.6rem; font-size: 0.7rem; font-variant-numeric: tabular-nums; text-align: center; }
.travel-carousel button { display: grid; width: 1.9rem; height: 1.9rem; padding: 0; place-items: center; color: #fff; font-size: 1.35rem; line-height: 1; cursor: pointer; background: rgba(255, 255, 255, 0.08); border: 0; border-radius: 50%; transition: background 0.2s ease; }
.travel-carousel button:hover { background: rgba(255, 255, 255, 0.24); }
.travel-heading { display: flex; align-items: flex-end; justify-content: space-between; gap: 2rem; margin: 3.5rem 0 1.4rem; }
.travel-heading span { color: var(--vp-c-accent); }
.travel-heading h2 { margin: 0.3rem 0 0; font-size: clamp(1.8rem, 4vw, 2.6rem); border: 0; }
.travel-heading p { margin: 0 0 0.3rem; color: var(--vp-c-text-mute); }
.travel-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 1.1rem; }
.travel-card { position: relative; min-width: 0; aspect-ratio: 3 / 4; overflow: hidden; margin: 0; background: var(--vp-c-bg-alt); border-radius: 18px; box-shadow: 0 8px 28px rgba(26, 38, 34, 0.1); }
.travel-photo { display: block; width: 100%; height: 100%; padding: 0; border: 0; background: transparent; color: #fff; cursor: pointer; }
.travel-card img { width: 100%; height: 100%; object-fit: cover; transition: transform 0.55s ease; }
.travel-card video { width: 100%; height: 100%; object-fit: cover; }
.travel-live-badge { position: absolute; z-index: 3; top: 1rem; left: 1rem; padding: .35rem .55rem; border: 0; color: #fff; background: rgba(15,20,28,.65); border-radius: 999px; font-size: .7rem; font-weight: 700; cursor: pointer; }
.travel-card::after { position: absolute; inset: 38% 0 0; pointer-events: none; content: ""; background: linear-gradient(transparent, rgba(7, 16, 13, 0.82)); }
.travel-card:hover img { transform: scale(1.055); }
.travel-index { position: absolute; z-index: 2; top: 1rem; right: 1rem; display: grid; width: 2.2rem; height: 2.2rem; place-items: center; font-size: 0.7rem; background: rgba(0, 0, 0, 0.24); border: 1px solid rgba(255, 255, 255, 0.35); border-radius: 50%; backdrop-filter: blur(8px); }
.travel-card figcaption { position: absolute; z-index: 2; right: 1.25rem; bottom: 1.25rem; left: 1.25rem; }
.travel-card h3 { margin: 0; color: #fff; font-size: 1.55rem; }
.travel-card p { margin: 0.45rem 0 0.8rem; color: rgba(255, 255, 255, 0.78); font-size: 0.82rem; line-height: 1.55; }
.travel-view { padding: 0; border: 0; background: transparent; color: #fff; font-size: 0.75rem; font-weight: 600; text-decoration: none; opacity: 0; cursor: pointer; transition: opacity 0.25s ease; }
.travel-view:hover { color: #fff; text-decoration: underline; }
.travel-card:hover .travel-view { opacity: 1; }
.travel-view { opacity: 1; font-family: inherit; }
.travel-no-photo { display: grid; width: 100%; height: 100%; place-items: center; background: #74867f; color: white; }
.travel-gallery-dialog { box-sizing: border-box; width: min(900px, calc(100% - 2rem)); max-width: none; max-height: calc(100dvh - 2rem); padding: 0; border: 0; border-radius: 20px; background: var(--vp-c-bg); color: var(--vp-c-text); box-shadow: 0 24px 80px rgba(0,0,0,.35); }
.travel-gallery-dialog::backdrop { background: rgba(10,18,20,.7); backdrop-filter: blur(5px); }
.travel-gallery-inner { padding: 1.25rem; }
.travel-gallery-header { position: sticky; top: -1.25rem; z-index: 4; display: flex; align-items: center; justify-content: space-between; padding: .25rem 0 1rem; background: var(--vp-c-bg); }
.travel-gallery-header h2 { margin: 0; border: 0; font-size: 1.4rem; }
.travel-gallery-header button { width: 40px; height: 40px; border: 0; border-radius: 50%; color: var(--vp-c-text); background: var(--vp-c-bg-alt); font-size: 1.5rem; cursor: pointer; }
.travel-gallery-list { display: grid; gap: 1.25rem; }
.travel-gallery-item { min-width: 0; margin: 0; animation: travel-gallery-in .35s ease both; }
.travel-gallery-media { position: relative; display: grid; place-items: center; min-height: 160px; overflow: hidden; border-radius: 12px; background: #18211f; }
.travel-gallery-media img, .travel-gallery-media video { display: block; width: 100%; height: auto; max-height: 75dvh; object-fit: contain; }
.travel-gallery-item figcaption { padding: .55rem .15rem 0; color: var(--vp-c-text); font-size: .9rem; }
@keyframes travel-gallery-in { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
@media (prefers-reduced-motion: reduce) { .travel-gallery-item { animation: none; } }
.travel-end { margin: 3.5rem auto 0; color: var(--vp-c-text-mute); text-align: center; }
.travel-end span { color: var(--vp-c-accent); font-size: 1.5rem; }
.travel-end p { margin: 0.4rem 0 0; }
.travel-comments { width: 100%; margin: 2.5rem auto 0; }

@media (max-width: 850px) {
  .travel-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .travel-heading { align-items: flex-start; flex-direction: column; gap: 0.5rem; }
}

@media (max-width: 560px) {
  .theme-container.no-sidebar .vp-page.travel-page { padding: calc(var(--navbar-height) + 1rem) 0.8rem 2rem; }
  .travel-hero { min-height: 350px; border-radius: 20px; }
  .travel-grid { grid-template-columns: 1fr; }
  .travel-card { aspect-ratio: 4 / 5; }
  .travel-view { opacity: 1; }
}
</style>
