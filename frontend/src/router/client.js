import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '../views/client/HomeView.vue'

const ProjectDetail = () => import('../views/client/ProjectDetail.vue')
const ContractView = () => import('../views/client/ContractView.vue')
const ProfileView = () => import('../views/client/ProfileView.vue')
const PublishView = () => import('../views/client/PublishView.vue')
const StatsView = () => import('../views/client/StatsView.vue')

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', name: 'home', component: HomeView },
    { path: '/project/:id', name: 'project', component: ProjectDetail },
    { path: '/contract/:id', name: 'contract', component: ContractView },
    { path: '/profile', name: 'profile', component: ProfileView },
    { path: '/publish', name: 'publish', component: PublishView },
    { path: '/stats', name: 'stats', component: StatsView },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) return savedPosition
    if (to.hash) return { el: to.hash, top: 96, behavior: 'smooth' }
    return { top: 0 }
  },
})

export default router
