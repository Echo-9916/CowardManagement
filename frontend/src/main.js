import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import '../../design/client/styles.css'
import '../../design/client/app.css'

createApp(App).use(router).mount('#app')
