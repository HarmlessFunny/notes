import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import { createPinia } from 'pinia'
import axios from 'axios'
import { i18n, currentLang } from '@/locales'

declare global {
  interface Window { __API_BASE__?: string }
}

const API_BASE = window.__API_BASE__ || 'http://127.0.0.1:5000'
window.__API_BASE__ = API_BASE
axios.defaults.baseURL = API_BASE
axios.interceptors.request.use(config => {
  if (config.url && !/^https?:\/\//i.test(config.url)) {
    config.headers['X-Lang'] = currentLang()
  }
  return config
})
const origFetch = window.fetch.bind(window)
window.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
  if (typeof input === 'string' && (input.startsWith('/api/') || input.startsWith('/uploads/'))) {
    input = API_BASE + input
    const headers = new Headers(init?.headers)
    headers.set('X-Lang', currentLang())
    return origFetch(input, { ...init, headers })
  }
  return origFetch(input, init)
}

const app = createApp(App)
const pinia = createPinia()
app.use(i18n)
app.use(router)
app.use(pinia)
app.mount('#app')

// 全局样式
const style = document.createElement('style')
style.textContent = `
  :root {
    --app-primary-soft: rgba(25, 137, 250, 0.08);
    --app-danger-soft: rgba(238, 10, 36, 0.08);
    --app-danger-border: rgba(238, 10, 36, 0.25);
  }
  .van-theme-dark {
    --app-primary-soft: rgba(25, 137, 250, 0.16);
    --app-danger-soft: rgba(238, 10, 36, 0.18);
    --app-danger-border: rgba(238, 10, 36, 0.4);
  }
  *, *::before, *::after {
    box-sizing: border-box;
  }
  html {
    background-color: var(--van-background);
  }
  body {
    margin: 0;
    overflow-x: hidden;
    -webkit-overflow-scrolling: touch;
    background-color: var(--van-background);
    color: var(--van-text-color);
    font-family: var(--van-base-font);
  }

  /* 切换主题时临时禁用过渡，防止内置 transition 产生动画（排除 switch，保持按钮手感） */
  .no-transition, .no-transition *:not(.van-switch):not(.van-switch *) {
    transition-duration: 0s !important;
  }

  .van-theme-dark .markdown-body {
    color-scheme: dark;
    --color-canvas-default: transparent;
  }
  .van-theme-dark img {
    opacity: 0.85;
  }
  .van-theme-dark img:hover {
    opacity: 1;
  }
  .van-theme-dark .van-image-preview__image {
    opacity: 1;
  }
`
document.head.appendChild(style)
