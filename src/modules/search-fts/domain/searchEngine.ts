import type { SeedDatabaseState } from '../../../data/seedData';
import { removeVietnameseAccents } from '../../../shared/http';
import type { SearchResult } from '../../../shared/types';

export function searchInMemoryCatalog(state: SeedDatabaseState, rawQuery: string): SearchResult[] {
  const normalized = removeVietnameseAccents(rawQuery);
  if (!normalized) return [];

  const tokens = normalized.split(' ').filter((t) => t.length > 0);
  const matchesAll = (haystack: string): boolean => {
    const clean = removeVietnameseAccents(haystack);
    return tokens.every((token) => clean.includes(token));
  };

  const results: SearchResult[] = [];

  for (const article of state.articles) {
    if (article.status !== 'published') continue;
    const text = `${article.title} ${article.title_unsigned} ${article.excerpt} ${article.geo_direct_answer} ${article.content_markdown}`;
    if (matchesAll(text)) {
      results.push({
        entity_id: article.id,
        entity_type: 'article',
        slug: article.slug,
        route: `/bai-viet/${article.slug}`,
        title: article.title,
        excerpt: article.excerpt,
        meta: `${article.category_name} · ${article.reading_time_min} phút đọc`,
      });
    }
  }

  for (const food of state.foods) {
    const text = `${food.name} ${food.name_unsigned} ${food.food_group} ${food.summary} ${food.cooking_tip}`;
    if (matchesAll(text)) {
      const groupLabel =
        food.classification === 'prefer_q5'
          ? 'Câu số 5 · Nên ưu tiên'
          : food.classification === 'avoid_q3'
          ? 'Câu số 3 · Nên tạm tránh'
          : 'Dùng có điều kiện';
      results.push({
        entity_id: food.id,
        entity_type: 'food',
        slug: food.slug,
        route: `/thuc-pham?focus=${food.slug}`,
        title: food.name,
        excerpt: food.summary,
        meta: `${groupLabel} · ${food.food_group}`,
      });
    }
  }

  for (const herb of state.herbs) {
    const text = `${herb.name} ${herb.name_unsigned} ${herb.english_name} ${herb.organ_system} ${herb.summary}`;
    if (matchesAll(text)) {
      const riskLabel =
        herb.risk_level === 'high_toxicity_risk'
          ? 'Cảnh báo độc tính cao'
          : herb.risk_level === 'moderate_caution'
          ? 'Cần thận trọng'
          : 'Tham khảo phổ biến';
      results.push({
        entity_id: herb.id,
        entity_type: 'herb',
        slug: herb.slug,
        route: `/duoc-thao-uc?focus=${herb.slug}`,
        title: herb.name,
        excerpt: herb.summary,
        meta: `${herb.organ_system} · ${riskLabel}`,
      });
    }
  }

  for (const protocol of state.protocols) {
    const text = `${protocol.title} ${protocol.title_unsigned} ${protocol.summary} ${protocol.geo_direct_answer}`;
    if (matchesAll(text)) {
      results.push({
        entity_id: protocol.id,
        entity_type: 'protocol',
        slug: protocol.slug,
        route: `/phac-do?slug=${protocol.slug}`,
        title: protocol.title,
        excerpt: protocol.summary,
        meta: `${protocol.category} · ${protocol.duration_days} ngày`,
      });
    }
  }

  for (const condition of state.conditions) {
    const text = `${condition.name} ${condition.name_unsigned} ${condition.organ_system} ${condition.summary} ${condition.lifestyle_focus}`;
    if (matchesAll(text)) {
      results.push({
        entity_id: condition.id,
        entity_type: 'condition',
        slug: condition.slug,
        route: `/phac-do?benh=${condition.slug}`,
        title: condition.name,
        excerpt: condition.summary,
        meta: `${condition.organ_system} · Tham khảo lối sống`,
      });
    }
  }

  return results.slice(0, 20);
}
