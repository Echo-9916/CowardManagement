import { createRouter, createWebHashHistory } from 'vue-router'
import Workbench from '../views/admin/Workbench.vue'

const Review = () => import('../views/admin/Review.vue')
const ReviewDetail = () => import('../views/admin/ReviewDetail.vue')
const Projects = () => import('../views/admin/Projects.vue')
const ProjectDetail = () => import('../views/admin/ProjectDetail.vue')
const Categories = () => import('../views/admin/Categories.vue')
const Stats = () => import('../views/admin/Stats.vue')
const Logs = () => import('../views/admin/Logs.vue')

const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', redirect: '/workbench' },
    { path: '/workbench', name: 'workbench', component: Workbench },
    { path: '/review', name: 'review', component: Review },
    { path: '/review/:id', name: 'review-detail', component: ReviewDetail },
    { path: '/projects', name: 'projects', component: Projects },
    { path: '/projects/:id', name: 'project-detail', component: ProjectDetail },
    { path: '/categories', name: 'categories', component: Categories },
    { path: '/stats', name: 'stats', component: Stats },
    { path: '/logs', name: 'logs', component: Logs },
    { path: '/:pathMatch(.*)*', redirect: '/workbench' },
  ],
})

export default router
