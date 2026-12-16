import { Routes, Route } from 'react-router-dom';
import { SiteLayout } from './layouts/SiteLayout';
import { LandingPage } from '../features/home/LandingPage';
import { NotFoundPage } from '../features/home/NotFoundPage';
export function AppRouter() {
  return <Routes><Route element={<SiteLayout/>}><Route path="/" element={<LandingPage/>}/><Route path="*" element={<NotFoundPage/>}/></Route></Routes>;
}