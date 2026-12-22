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
import { OfflineIndicator } from './web/components/PwaControls';
import { HomePage } from './web/pages/HomePage';
import { FoodsPage } from './web/pages/FoodsPage';
import { HerbsPage } from './web/pages/HerbsPage';
import { ProtocolsPage } from './web/pages/ProtocolsPage';
import { QuizPage } from './web/pages/QuizPage';
import { ArticleDetailPage } from './web/pages/ArticleDetailPage';
import { AdminCmsPage } from './web/pages/admin/AdminCmsPage';
import {
  ConditionDetailPage,
  FoodDetailPage,
  HerbDetailPage,
  NotFoundPage,
  ProtocolDetailPage,
  TrustPageView,
  type TrustRoutePath,
} from './web/pages/TrustAndDetailPages';

const initialFallback = createInitialSeedState();

const TRUST_ROUTES = new Set<string>([
  '/gioi-thieu',
  '/quy-trinh-bien-tap',
  '/chinh-sach-rieng-tu',
  '/mien-tru-trach-nhiem',
  '/lien-he',
]);

function AppShell() {
  const [currentPath, setCurrentPath] = useState<string>(() => window.location.pathname || '/');
  const [articles, setArticles] = useState<Article[]>(initialFallback.articles);
  const [foods, setFoods] = useState<FoodItem[]>(initialFallback.foods);
  const [herbs, setHerbs] = useState<AustralianHerb[]>(initialFallback.herbs);
  const [protocols, setProtocols] = useState<HealingProtocol[]>(initialFallback.protocols);
  const [conditions, setConditions] = useState<HealthCondition[]>(initialFallback.conditions);
  const [ctas, setCtas] = useState<FunnelCtaMapping[]>(initialFallback.funnelCtas);

  const loadPublicData = useCallback(async () => {
    const [artRes, foodRes, herbRes, protoRes, condRes, ctaRes] = await Promise.allSettled([
      apiClient.getArticles(),
      apiClient.getFoods('all'),
      apiClient.getHerbs(),
      apiClient.getProtocols(),
      apiClient.getConditions(),
      apiClient.getFunnelCtas(),
    ]);
    if (artRes.status === 'fulfilled' && artRes.value.items.length > 0) setArticles(artRes.value.items);
    if (foodRes.status === 'fulfilled' && foodRes.value.items.length > 0) setFoods(foodRes.value.items);
    if (herbRes.status === 'fulfilled' && herbRes.value.items.length > 0) setHerbs(herbRes.value.items);
    if (protoRes.status === 'fulfilled' && protoRes.value.items.length > 0) setProtocols(protoRes.value.items);
    if (condRes.status === 'fulfilled' && condRes.value.items.length > 0) setConditions(condRes.value.items);
    if (ctaRes.status === 'fulfilled' && ctaRes.value.items.length > 0) setCtas(ctaRes.value.items);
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
    const normalizedPath = currentPath === '/' ? '/' : currentPath.replace(/\/+$/, '');

    if (normalizedPath === '/') {
      return <HomePage articles={articles} ctas={ctas} onNavigate={navigate} />;
    }
    if (normalizedPath === '/thuc-pham') {
      return <FoodsPage foods={foods} ctas={ctas} />;
    }
    if (normalizedPath.startsWith('/thuc-pham/')) {
      const slug = decodeURIComponent(normalizedPath.slice('/thuc-pham/'.length));
      return <FoodDetailPage slug={slug} foods={foods} ctas={ctas} onNavigate={navigate} />;
    }
    if (normalizedPath === '/duoc-thao-uc') {
      return <HerbsPage herbs={herbs} ctas={ctas} />;
    }
    if (normalizedPath.startsWith('/duoc-thao-uc/')) {
      const slug = decodeURIComponent(normalizedPath.slice('/duoc-thao-uc/'.length));
      return <HerbDetailPage slug={slug} herbs={herbs} ctas={ctas} onNavigate={navigate} />;
    }
    if (normalizedPath === '/phac-do') {
      return <ProtocolsPage protocols={protocols} conditions={conditions} ctas={ctas} />;
    }
    if (normalizedPath.startsWith('/phac-do/')) {
      const slug = decodeURIComponent(normalizedPath.slice('/phac-do/'.length));
      return <ProtocolDetailPage slug={slug} protocols={protocols} onNavigate={navigate} />;
    }
    if (normalizedPath.startsWith('/benh-ly/')) {
      const slug = decodeURIComponent(normalizedPath.slice('/benh-ly/'.length));
      return (
        <ConditionDetailPage slug={slug} conditions={conditions} ctas={ctas} onNavigate={navigate} />
      );
    }
    if (normalizedPath === '/trac-nghiem') {
      return <QuizPage foods={foods} ctas={ctas} onNavigate={navigate} />;
    }
    if (normalizedPath.startsWith('/bai-viet/')) {
      const slug = decodeURIComponent(normalizedPath.slice('/bai-viet/'.length));
      return (
        <ArticleDetailPage
          slug={slug}
          fallbackArticles={articles}
          ctas={ctas}
          onNavigate={navigate}
        />
      );
    }
    if (TRUST_ROUTES.has(normalizedPath)) {
      return <TrustPageView routePath={normalizedPath as TrustRoutePath} onNavigate={navigate} />;
    }
    if (normalizedPath === '/admin' || normalizedPath.startsWith('/admin/')) {
      const sub = normalizedPath.slice('/admin'.length).replace(/^\//, '');
      const initialSection =
        sub === 'articles' || sub === 'content'
          ? 'articles'
          : sub === 'foods'
          ? 'foods'
          : sub === 'herbs'
          ? 'herbs'
          : sub === 'knowledge'
          ? 'knowledge'
          : sub === 'funnel'
          ? 'funnel'
          : sub === 'ai-studio'
          ? 'ai-studio'
          : sub === 'seo-geo'
          ? 'seo-geo'
          : sub === 'media'
          ? 'media'
          : 'dashboard';
      return (
        <AdminCmsPage
          initialSection={initialSection}
          onNavigate={navigate}
          onDataMutated={loadPublicData}
        />
      );
    }
    return <NotFoundPage pathname={normalizedPath} onNavigate={navigate} />;
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F6F1] text-[#1C1B18]">
      <TopHeader currentPath={currentPath} onNavigate={navigate} />
      <main className="flex-1 pb-10">{renderPage()}</main>
      <SiteFooter onNavigate={navigate} />
      <MobileBottomNav currentPath={currentPath} onNavigate={navigate} />
      <AdminLoginModal />
      <OfflineIndicator />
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
