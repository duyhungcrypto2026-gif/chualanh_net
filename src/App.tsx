import React, { useCallback, useEffect, useState } from 'react';
import type {
  Article,
  AustralianHerb,
  FoodItem,
  FunnelCtaMapping,
  HealingProtocol,
  HealthCondition,
} from './shared/types';
import { createInitialSeedState } from './data/seedData';
import { AdminAuthProvider } from './web/hooks/useAdminAuth';
import { apiClient } from './web/services/api';
import {
  AdminLoginModal,
  MobileBottomNav,
  SiteFooter,
  TopHeader,
} from './web/components/LayoutChrome';
import { HomePage } from './web/pages/HomePage';
import { FoodsPage } from './web/pages/FoodsPage';
import { HerbsPage } from './web/pages/HerbsPage';
import { ProtocolsPage } from './web/pages/ProtocolsPage';
import { QuizPage } from './web/pages/QuizPage';
import { ArticleDetailPage } from './web/pages/ArticleDetailPage';
import { AdminCmsPage } from './web/pages/admin/AdminCmsPage';

const initialFallback = createInitialSeedState();

function AppShell() {
  const [currentPath, setCurrentPath] = useState<string>(() => window.location.pathname || '/');
  const [articles, setArticles] = useState<Article[]>(initialFallback.articles);
  const [foods, setFoods] = useState<FoodItem[]>(initialFallback.foods);
  const [herbs, setHerbs] = useState<AustralianHerb[]>(initialFallback.herbs);
  const [protocols, setProtocols] = useState<HealingProtocol[]>(initialFallback.protocols);
  const [conditions, setConditions] = useState<HealthCondition[]>(initialFallback.conditions);
  const [ctas, setCtas] = useState<FunnelCtaMapping[]>(initialFallback.funnelCtas);

  const loadPublicData = useCallback(async () => {
    try {
      const [artRes, foodRes, herbRes, protoRes, condRes, ctaRes] = await Promise.all([
        apiClient.getArticles(),
        apiClient.getFoods('all'),
        apiClient.getHerbs(),
        apiClient.getProtocols(),
        apiClient.getConditions(),
        apiClient.getFunnelCtas(),
      ]);
      setArticles(artRes.items);
      setFoods(foodRes.items);
      setHerbs(herbRes.items);
      setProtocols(protoRes.items);
      setConditions(condRes.items);
      setCtas(ctaRes.items);
    } catch {
      // Keep bundled seed preview data if API is temporarily unavailable
    }
  }, []);

  useEffect(() => {
    loadPublicData();
  }, [loadPublicData]);

  useEffect(() => {
    const onPopState = () => {
      setCurrentPath(window.location.pathname || '/');
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((nextPath: string) => {
    const cleanPath = nextPath.split('?')[0] || '/';
    if (nextPath !== window.location.pathname + window.location.search) {
      window.history.pushState({}, '', nextPath);
    }
    setCurrentPath(cleanPath);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const renderPage = () => {
    if (currentPath === '/thuc-pham') {
      return <FoodsPage foods={foods} ctas={ctas} />;
    }
    if (currentPath === '/duoc-thao-uc') {
      return <HerbsPage herbs={herbs} ctas={ctas} />;
    }
    if (currentPath === '/phac-do') {
      return <ProtocolsPage protocols={protocols} conditions={conditions} ctas={ctas} />;
    }
    if (currentPath === '/trac-nghiem') {
      return <QuizPage foods={foods} ctas={ctas} onNavigate={navigate} />;
    }
    if (currentPath.startsWith('/bai-viet/')) {
      const slug = decodeURIComponent(currentPath.slice('/bai-viet/'.length));
      return (
        <ArticleDetailPage
          slug={slug}
          fallbackArticles={articles}
          ctas={ctas}
          onNavigate={navigate}
        />
      );
    }
    if (currentPath.startsWith('/admin')) {
      const sub = currentPath.slice('/admin'.length).replace(/^\//, '');
      const initialTab =
        sub === 'funnel'
          ? 'funnel'
          : sub === 'ai-studio'
          ? 'ai-studio'
          : sub === 'seo-geo'
          ? 'seo-geo'
          : sub === 'media'
          ? 'media'
          : sub === 'content'
          ? 'content'
          : 'dashboard';
      return <AdminCmsPage initialTab={initialTab} onDataMutated={loadPublicData} />;
    }
    return <HomePage articles={articles} ctas={ctas} onNavigate={navigate} />;
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F6F1] text-[#1C1B18]">
      <TopHeader currentPath={currentPath} onNavigate={navigate} />
      <main className="flex-1 pb-10">{renderPage()}</main>
      <SiteFooter onNavigate={navigate} />
      <MobileBottomNav currentPath={currentPath} onNavigate={navigate} />
      <AdminLoginModal />
    </div>
  );
}

export default function App() {
  return (
    <AdminAuthProvider>
      <AppShell />
    </AdminAuthProvider>
  );
}
