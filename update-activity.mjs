// node update-activity.mjs --check 仅打印快照。去掉 --check 后一起替换日历和月度动态。
import { readFile, rename, unlink, writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import * as http from 'node:http';
import { getProfileActivity } from './profile-activity.mjs';

const url = 'https://github.com/users/tghyscifi/contributions';
const index = new URL('./index.html', import.meta.url);
const dayMs = 86400000;

function verify(condition, message) {
  if (!condition) throw new Error(message);
}

function parseCalendar(html) {
  const summary = html.match(/<h2\b[^>]*\bid="js-contribution-activity-description"[^>]*>\s*(No|[\d,]+)\s+contributions?\s+in the last year\s*<\/h2>/i);
  verify(summary, '没有读到 GitHub 年度贡献总数');
  const total = summary[1] === 'No' ? 0 : Number(summary[1].replaceAll(',', ''));

  // GitHub 按星期分行，必须按单元格 ID 匹配提示文字，再按实际日期排序。
  const tips = new Map();
  for (const [, attrs, text] of html.matchAll(/<tool-tip\b([^>]*)>([^<]*)<\/tool-tip>/g)) {
    const id = attrs.match(/\bfor="(contribution-day-component-[\d-]+)"/)?.[1];
    if (!id) continue;
    verify(!tips.has(id), 'GitHub 日历提示重复');
    tips.set(id, text.trim());
  }
  const cells = new Map();
  const dateLabel = new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', timeZone: 'UTC' });
  for (const [cell] of html.matchAll(/<td\b[^>]*\bdata-date="[^"]*"[^>]*>/g)) {
    const date = cell.match(/\bdata-date="(\d{4}-\d\d-\d\d)"/)?.[1];
    const id = cell.match(/\bid="(contribution-day-component-[\d-]+)"/)?.[1];
    const level = Number(cell.match(/\bdata-level="([0-4])"/)?.[1]);
    const tip = tips.get(id)?.match(/^(No|[\d,]+) contributions? on ([A-Za-z]+ \d{1,2})(?:st|nd|rd|th)?\.?$/);
    verify(date && !cells.has(date) && tip && Number.isInteger(level), 'GitHub 日历字段不全或日期重复');
    const stamp = Date.parse(date);
    verify(Number.isFinite(stamp) && new Date(stamp).toISOString().startsWith(date)
      && tip[2] === dateLabel.format(stamp), '日期与提示不匹配 ' + date);
    const count = tip[1] === 'No' ? 0 : Number(tip[1].replaceAll(',', ''));
    verify(Number.isSafeInteger(count) && (count === 0) === (level === 0), '贡献数量与颜色等级不匹配 ' + date);
    cells.set(date, [count, level]);
    tips.delete(id);
  }

  const dates = [...cells.keys()].sort();
  const from = dates[0];
  const through = dates.at(-1);
  // GitHub 的首列从周日开始，最后一列截至当天。
  verify(!tips.size && dates.length >= 365 && dates.length <= 371
    && new Date(from).getUTCDay() === 0, '未获得完整年度日历');
  verify(Date.parse(through) - Date.parse(from) === (dates.length - 1) * dayMs, '日历日期不连续');
  verify(Math.abs(Date.now() - Date.parse(through)) < 2 * dayMs, '日历结束日期异常，请检查时钟和网络');
  const days = Object.fromEntries(dates.filter(date => cells.get(date)[0] > 0).map(date => [date, cells.get(date)]));
  verify(Object.values(days).reduce((sum, [count]) => sum + count, 0) === total, '每日贡献之和与 GitHub 汇总不符');
  return { from, through, days };
}

async function update(calendar, activity) {
  const source = await readFile(index, 'utf8');
  let next = source;
  for (const [id, snapshot] of Object.entries({ calendar, activity })) {
    const open = '<script id="' + id + '" type="application/json">';
    const parts = next.split(open);
    verify(parts.length === 2 && parts[1].includes('</script>'), '无法定位唯一数据段 ' + id);
    const end = parts[1].indexOf('</script>');
    const previous = JSON.parse(parts[1].slice(0, end));
    verify(previous.through <= snapshot.through, '新数据早于已有快照，已保留原文件');
    const json = JSON.stringify(snapshot).replaceAll('<', '\\u003c');
    next = parts[0] + open + json + parts[1].slice(end);
  }
  if (next === source) return;
  const temp = new URL('./.calendar-' + randomUUID() + '.tmp', index);
  try {
    await writeFile(temp, next, { flag: 'wx' });
    verify(await readFile(index, 'utf8') === source, '检测到 index.html 被其他程序修改，请重试');
    await rename(temp, index);
  } finally {
    await unlink(temp).catch(() => {});
  }
}

try {
  const args = process.argv.slice(2);
  verify(!args.length || (args.length === 1 && args[0] === '--check'), '用法 node update-activity.mjs [--check]');
  if (process.env.HTTPS_PROXY || process.env.https_proxy) http.setGlobalProxyFromEnv?.();
  const response = await fetch(url, {
    headers: { 'Accept-Language': 'en-US', Accept: 'text/html' },
    signal: AbortSignal.timeout(25000),
    redirect: 'error',
  });
  verify(response.ok, 'GitHub HTTP ' + response.status);
  const calendar = parseCalendar(await response.text());
  const activity = await getProfileActivity(calendar);
  verify(activity.through === calendar.through, '日历和月度动态日期不一致');
  if (!args.length) await update(calendar, activity);
  if (process.env.GITHUB_ACTIONS === 'true' && !args.length) {
    const total = Object.values(calendar.days).reduce((sum, [count]) => sum + count, 0);
    console.log('GitHub · ' + calendar.through + ' · ' + total + ' contributions · ' +
      Object.keys(calendar.days).length + ' active days');
  } else {
    console.log(JSON.stringify({ ...calendar, activity }));
  }
} catch (error) {
  console.error('贡献日历和月度动态未更新。', error.cause?.message ?? error.message);
  process.exitCode = 1;
}
