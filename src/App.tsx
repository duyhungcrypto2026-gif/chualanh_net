import React, { Suspense, useCallback, useEffect, useState } from 'react';
import type {
  Article,
  AustralianHerb,
  DiagramItem,
  FoodItem,
  FunnelCtaMapping,
  GlossaryTerm,
  HealingProtocol,
  HealthCondition,
} from './shared/types';
import { createInitialSeedState } from './data/seedData';
import { AdminAuthProvider } from './web/hooks/useAdminAuth';
import { apiClient, prefetchApi } from './web/services/api';
import {
  AdminLoginModal,
  MobileBottomNav,
  SiteFooter,
  TopHeader,
} from './web/components/LayoutChrome';
import { LiveCircadianBanner } from './web/components/LiveCircadianBanner';
import { SearchDialog } from './web/components/SearchDialog';
import { OfflineIndicator } from './web/components/PwaControls';
import { HomePage } from './web/pages/HomePage';
import { FoodsPage } from './web/pages/FoodsPage';
import { HerbsPage } from './web/pages/HerbsPage';
import { ArticleDetailPage } from './web/pages/ArticleDetailPage';
import {
  ConditionDetailPage,
  FoodDetailPage,
  HerbDetailPage,
  NotFoundPage,
  ProtocolDetailPage,
  TrustPageView,
  type TrustRoutePath,
} from './web/pages/TrustAndDetailPages';

const loadProtocolsPage = () =>
  import('./web/pages/ProtocolsPage').then((m) => ({ default: m.ProtocolsPage }));
const loadQuizPage = () =>
  import('./web/pages/QuizPage').then((m) => ({ default: m.QuizPage }));
const loadAdminCmsPage = () =>
  import('./web/pages/admin/AdminCmsPage').then((m) => ({ default: m.AdminCmsPage }));
const loadEmbedFoodWidget = () =>
  import('./web/pages/EmbedPages').then((m) => ({ default: m.EmbedFoodWidget }));
const loadEmbedArticleWidget = () =>
  import('./web/pages/EmbedPages').then((m) => ({ default: m.EmbedArticleWidget }));

const ProtocolsPage = React.lazy(loadProtocolsPage);
const QuizPage = React.lazy(loadQuizPage);
const AdminCmsPage = React.lazy(loadAdminCmsPage);
const EmbedFoodWidget = React.lazy(loadEmbedFoodWidget);
const EmbedArticleWidget = React.lazy(loadEmbedArticleWidget);

const initialFallback = createInitialSeedState();

const TRUST_ROUTES = new Set<string>([
  '/gioi-thieu',
  '/quy-trinh-bien-tap',
  '/chinh-sach-rieng-tu',
  '/mien-tru-trach-nhiem',
  '/lien-he',
]);

function preloadRoute(path: string): void {
  if (path === '/phac-do') {
    loadProtocolsPage();
    prefetchApi('/api/protocols');
  } else if (path === '/trac-nghiem') {
    loadQuizPage();
  } else if (path === '/thuc-pham') {
    prefetchApi('/api/foods?classification=all');
  } else if (path === '/duoc-thao-uc') {
    prefetchApi('/api/herbs');
  } else if (path.startsWith('/admin')) {
    loadAdminCmsPage();
  }
}

function PageFallback() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-12 text-sm text-[#536058]">
      Đang tải chuyên mục...
    </div>
  );
}

function AppShell() {
  const [currentPath, setCurrentPath] = useState<string>(() => window.location.pathname || '/');
  const [articles, setArticles] = useState<Article[]>(initialFallback.articles);
  const [foods, setFoods] = useState<FoodItem[]>(initialFallback.foods);
  const [herbs, setHerbs] = useState<AustralianHerb[]>(initialFallback.herbs);
  const [protocols, setProtocols] = useState<HealingProtocol[]>(initialFallback.protocols);
  const [conditions, setConditions] = useState<HealthCondition[]>(initialFallback.conditions);
  const [ctas, setCtas] = useState<FunnelCtaMapping[]>(initialFallback.funnelCtas);
  const [glossaryTerms, setGlossaryTerms] = useState<GlossaryTerm[]>(initialFallback.glossaryTerms);
  const [diagrams, setDiagrams] = useState<DiagramItem[]>(initialFallback.diagrams);
  const [searchOpen, setSearchOpen] = useState(false);

  const loadPublicData = useCallback(async () => {
    const [artRes, foodRes, herbRes, protoRes, condRes, ctaRes, glRes, diagRes] =
      await Promise.allSettled([
        apiClient.getArticles(),
        apiClient.getFoods('all'),
        apiClient.getHerbs(),
        apiClient.getProtocols(),
        apiClient.getConditions(),
        apiClient.getFunnelCtas(),
        apiClient.getGlossary(),
        apiClient.getDiagrams(),
      ]);
    if (artRes.status === 'fulfilled' && artRes.value.items.length > 0) setArticles(artRes.value.items);
    if (foodRes.status === 'fulfilled' && foodRes.value.items.length > 0) setFoods(foodRes.value.items);
    if (herbRes.status === 'fulfilled' && herbRes.value.items.length > 0) setHerbs(herbRes.value.items);
    if (protoRes.status === 'fulfilled' && protoRes.value.items.length > 0) setProtocols(protoRes.value.items);
    if (condRes.status === 'fulfilled' && condRes.value.items.length > 0) setConditions(condRes.value.items);
    if (ctaRes.status === 'fulfilled' && ctaRes.value.items.length > 0) setCtas(ctaRes.value.items);
    if (glRes.status === 'fulfilled' && glRes.value.items.length > 0) setGlossaryTerms(glRes.value.items);
    if (diagRes.status === 'fulfilled' && diagRes.value.items.length > 0) setDiagrams(diagRes.value.items);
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

  // Global Ctrl+K / Cmd+K Search Dialog shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const navigate = useCallback((nextPath: string) => {
    const cleanPath = nextPath.split('?')[0] || '/';
    if (nextPath !== window.location.pathname + window.location.search) {
      window.history.pushState({}, '', nextPath);
    }
    setCurrentPath(cleanPath);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const normalizedPath = currentPath === '/' ? '/' : currentPath.replace(/\/+$/, '');
  const isEmbedRoute = normalizedPath.startsWith('/embed/');
  const isAdminRoute = normalizedPath === '/admin' || normalizedPath.startsWith('/admin/');

  // Minimal headerless / footerless layout for partner iframes (/embed/*)
  if (isEmbedRoute) {
    return (
      <div className="min-h-screen bg-transparent p-2">
        <Suspense fallback={<PageFallback />}>
          {normalizedPath.startsWith('/embed/thuc-pham/') ? (
            <EmbedFoodWidget
              slug={decodeURIComponent(normalizedPath.slice('/embed/thuc-pham/'.length))}
              foods={foods}
            />
          ) : normalizedPath.startsWith('/embed/bai-viet/') ? (
            <EmbedArticleWidget
              slug={decodeURIComponent(normalizedPath.slice('/embed/bai-viet/'.length))}
              articles={articles}
            />
          ) : (
            <div className="p-4 text-sm text-[#57534A]">
              Đường dẫn nhúng không hợp lệ. Sử dụng /embed/thuc-pham/:slug hoặc /embed/bai-viet/:slug.
            </div>
          )}
        </Suspense>
      </div>
    );
  }

  const renderPage = () => {
    if (normalizedPath === '/') {
      return <HomePage articles={articles} ctas={ctas} onNavigate={navigate} />;
    }
    if (normalizedPath === '/thuc-pham') {
      return <FoodsPage foods={foods} ctas={ctas} onNavigate={navigate} />;
    }
    if (normalizedPath.startsWith('/thuc-pham/')) {
      const slug = decodeURIComponent(normalizedPath.slice('/thuc-pham/'.length));
      return <FoodDetailPage slug={slug} foods={foods} ctas={ctas} onNavigate={navigate} />;
    }
    if (normalizedPath === '/duoc-thao-uc') {
      return <HerbsPage herbs={herbs} ctas={ctas} onNavigate={navigate} />;
    }
    if (normalizedPath.startsWith('/duoc-thao-uc/')) {
      const slug = decodeURIComponent(normalizedPath.slice('/duoc-thao-uc/'.length));
      return <HerbDetailPage slug={slug} herbs={herbs} ctas={ctas} onNavigate={navigate} />;
    }
    if (normalizedPath === '/phac-do') {
      return (
        <Suspense fallback={<PageFallback />}>
          <ProtocolsPage
            protocols={protocols}
            conditions={conditions}
            ctas={ctas}
            onNavigate={navigate}
          />
        </Suspense>
      );
    }
    if (normalizedPath.startsWith('/phac-do/')) {
      const slug = decodeURIComponent(normalizedPath.slice('/phac-do/'.length));
      return <ProtocolDetailPage slug={slug} protocols={protocols} onNavigate={navigate} />;
    }
    if (normalizedPath.startsWith('/benh-ly/')) {
      const slug = decodeURIComponent(normalizedPath.slice('/benh-ly/'.length));
      return (
        <ConditionDetailPage
          slug={slug}
          conditions={conditions}
          foods={foods}
          herbs={herbs}
          ctas={ctas}
          onNavigate={navigate}
        />
      );
    }
    if (normalizedPath === '/trac-nghiem') {
      return (
        <Suspense fallback={<PageFallback />}>
          <QuizPage foods={foods} herbs={herbs} ctas={ctas} onNavigate={navigate} />
        </Suspense>
      );
    }
    if (normalizedPath.startsWith('/bai-viet/')) {
      const slug = decodeURIComponent(normalizedPath.slice('/bai-viet/'.length));
      return (
        <ArticleDetailPage
          slug={slug}
          fallbackArticles={articles}
          ctas={ctas}
          glossaryTerms={glossaryTerms}
          diagrams={diagrams}
          onNavigate={navigate}
        />
      );
    }
    if (TRUST_ROUTES.has(normalizedPath)) {
      return <TrustPageView routePath={normalizedPath as TrustRoutePath} onNavigate={navigate} />;
    }
    if (isAdminRoute) {
      const sub = normalizedPath.slice('/admin'.length).replace(/^\//, '');
      const initialSection =
        sub === 'content-factory'
          ? 'content-factory'
          : sub === 'articles' || sub === 'content'
          ? 'articles'
          : sub === 'foods'
          ? 'foods'
          : sub === 'herbs'
          ? 'herbs'
          : sub === 'knowledge'
          ? 'knowledge'
          : sub === 'glossary'
          ? 'glossary'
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
        <Suspense fallback={<PageFallback />}>
          <AdminCmsPage
            initialSection={initialSection}
            onNavigate={navigate}
            onDataMutated={loadPublicData}
          />
        </Suspense>
      );
    }
    return <NotFoundPage pathname={normalizedPath} onNavigate={navigate} />;
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F7F4] text-[#1D241F]">
      <TopHeader
        currentPath={currentPath}
        onNavigate={navigate}
        onOpenSearch={() => setSearchOpen(true)}
        onPrefetchRoute={preloadRoute}
      />
      {!isAdminRoute && <LiveCircadianBanner onNavigate={navigate} />}
      <main className="flex-1 pb-12">{renderPage()}</main>
      <SiteFooter onNavigate={navigate} />
      <MobileBottomNav currentPath={currentPath} onNavigate={navigate} />
      <SearchDialog
        isOpen={searchOpen}
        onClose={() => setSearchOpen(false)}
        onNavigate={navigate}
      />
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
