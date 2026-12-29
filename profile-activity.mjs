// GitHub 个人主页公开加载的贡献片段。只读按月汇总，不访问仓库详情。
const endpoint = 'https://github.com/tghyscifi?action=show&controller=profiles&tab=contributions&user_id=tghyscifi';
const text = html => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

function check(ok, field) {
  if (!ok) throw new Error('GitHub 公开动态校验失败：' + field);
}

function number(value) {
  if (value === 'a') return 1;
  const n = Number(value?.replaceAll(',', ''));
  check(Number.isSafeInteger(n) && n > 0, '数量');
  return n;
}

export async function getProfileActivity(calendar) {
  const response = await fetch(endpoint, {
    headers: { Accept: 'text/html', 'Accept-Language': 'en-US', 'X-Requested-With': 'XMLHttpRequest' },
    credentials: 'omit', redirect: 'error', signal: AbortSignal.timeout(25000),
  });
  check(response.ok, 'HTTP ' + response.status);
  const html = await response.text();
  const through = [...html.matchAll(/<td\b[^>]*\bdata-date="(\d{4}-\d\d-\d\d)"/g)].map(m => m[1]).sort().at(-1);
  check(through === new Date().toISOString().slice(0, 10), '日历截至日期');
  const month = through.slice(0, 7);
  const result = { month, through, commits: [], created: [], privateCount: 0, privateFrom: '', privateTo: '' };
  // On the first day of a month GitHub may still start its timeline with last month.
  if (calendar?.through === through && !Object.keys(calendar.days).some(day => day.startsWith(month + '-'))) return result;
  const name = new Date(through).toLocaleString('en-US', { month: 'long', timeZone: 'UTC' });
  const listing = html.split('class="contribution-activity-listing')[1]?.split(/<form\b/)[0];
  const heading = listing?.match(/<h3\b[^>]*>([\s\S]*?)<\/h3>/)?.[1];
  check(heading && text(heading) === name + ' ' + through.slice(0, 4), '月份');
  const section = listing.slice(listing.indexOf('</h3>') + 5).split(/<h3\b/)[0];

  function date(label) {
    const [prefix, day] = (label || '').trim().split(/\s+/);
    check(prefix === name.slice(0, 3) && /^\d{1,2}$/.test(day) && +day > 0, '月内日期');
    const iso = month + '-' + day.padStart(2, '0');
    check(iso <= through, '日期超出范围');
    return iso;
  }

  for (const group of section.split(/<div\b[^>]*class="TimelineItem"[^>]*>/).slice(1)) {
    const label = text(group.match(/<summary\b[^>]*>([\s\S]*?)<\/summary>/)?.[1] || '');
    const commits = label.match(/^Created ([\d,]+|a) commits? in ([\d,]+|a) repositor(?:y|ies)$/);
    const created = label.match(/^Created ([\d,]+|a) repositor(?:y|ies)$/);
    if (!commits && !created) {
      const description = text(group);
      if (!/in (?:a )?private repositor(?:y|ies)/.test(description)) continue;
      const summary = description.match(/([\d,]+) contributions? in (?:a )?private repositor(?:y|ies) ([A-Z][a-z]{2} \d{1,2})(?:\s*[–-]\s*([A-Z][a-z]{2} \d{1,2}))?/);
      check(summary && !result.privateCount, '非公开贡献汇总');
      result.privateCount = number(summary[1]);
      result.privateFrom = date(summary[2]);
      result.privateTo = date(summary[3] || summary[2]);
      check(result.privateFrom <= result.privateTo, '日期区间');
      continue;
    }

    const rows = [...group.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/g)];
    const expected = commits ? commits[2] : created[1];
    check(rows.length === number(expected), '仓库数量');
    for (const [, row] of rows) {
      const repo = row.match(/<a\b[^>]*href="\/([\w.-]+\/[\w.-]+)"[^>]*>\s*\1\s*<\/a>/)?.[1];
      check(repo && !repo.split('/').some(part => part === '.' || part === '..'), '公开仓库名');
      if (commits) {
        const count = number(text(row).match(/([\d,]+) commits?\b/)?.[1]);
        result.commits.push({ repo, count });
      } else {
        const language = row.match(/itemprop="programmingLanguage">([^<]*)</)?.[1].trim() || '';
        check(!/[<>]/.test(language), '编程语言');
        result.created.push({ repo, date: date(row.match(/<time\b[^>]*>([^<]+)<\/time>/)?.[1]), language });
      }
    }
    if (commits) check(result.commits.reduce((sum, row) => sum + row.count, 0) === number(commits[1]), '提交总数');
  }
  return result;
}
