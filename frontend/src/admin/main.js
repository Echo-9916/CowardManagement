import { createApp } from 'vue'
import App from './AdminApp.vue'
import router from './router'
import '../../../design/admin/admin.css'

createApp(App).use(router).mount('#admin-app')
