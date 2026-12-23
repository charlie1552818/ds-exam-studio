import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  ClipboardCheck,
  Flame,
  Keyboard,
  Layers,
  Search,
  X,
} from 'lucide-react';
import type { MockPaper } from '../types';
import type { CramCategoryId } from '../data/examCramData';
import type { StudyCardSummary, StudyProblemSummary } from '../data/studyIndex.generated';
import { expandSearchQuery, scoreSmartText } from '../utils/smartSearch';
import { stripMarkdownPlain } from '../utils/markdownPlain';

const STATIC_PAPER_SHORTCUTS: Array<{ id: number; title: string }> = [
  { id: 32, title: '★ 老师勾画课后书面作业全集（Ch3 练习7/9/10 · Ch6 P207 3-1/2/3/4/6/8）' },
  { id: 33, title: '★ 全书盲区细节补漏 · 高频选择题专练（32 题 · Ch1–Ch9）' },
  { id: 34, title: '★ 全书盲区综合大题专练（14 题 · 含 9 张矢量图解 · Ch2–Ch9）' },
  { id: 1, title: '广工 2022–2023 A 卷真题（闭卷·编号654）' },
  { id: 2, title: '广工 2022–2023 A 卷真题（开卷·编号592）' },
  { id: 35, title: '广工 2022–2023 数据结构试卷 A（闭卷全卷 · 11 题含原图与代码）' },
  { id: 36, title: '广工 2021《数据结构》期末试卷 B（26 题 · 100 分含原图与代码）' },
  { id: 37, title: '广工 2019 秋数据结构考试题（10 道综合与算法大题）' },
  { id: 38, title: '广工 2025 数据结构全书作业（Ch1/2/3/6/7 · 105 题含原图）' },
  { id: 39, title: '2024 总复习 PPT 核心例题与思考题（47 页精要版 · 11 题含原图）' },
  { id: 31, title: '广工 2026 课堂实拍随堂考题与高频辨析（6 题·含原图）' },
  { id: 14, title: '西北大学 MOOC 第15次开课 · 期末考试真题（30题·150分）' },
  { id: 15, title: '西北大学 MOOC 第15次开课 · 第一章单元测验（20题·官方标答）' },
  { id: 16, title: '西北大学 MOOC 第15次开课 · 第二章单元测试（15题·官方标答）' },
  { id: 17, title: '西北大学 MOOC 第15次开课 · 第三章单元测验（15题·官方标答）' },
  { id: 18, title: '西北大学 MOOC 第15次开课 · 第六章单元测验1（10题·官方标答）' },
  { id: 19, title: '西北大学 MOOC 第15次开课 · 第六章单元测验2（10题·官方标答）' },
  { id: 20, title: '西北大学 MOOC 第15次开课 · 第七章单元测验（15题·官方标答）' },
  { id: 21, title: '西北大学 MOOC 第15次开课 · 第八章单元测验（15题·官方标答）' },
  { id: 22, title: '西北大学 MOOC 第15次开课 · 第九章单元测验（10题·官方标答）' },
];

const STATIC_CRAM_SHORTCUTS: Array<{
  cat: 'all' | CramCategoryId;
  title: string;
  meta: string;
  keywords: string;
}> = [
  {
    cat: 'all',
    title: '考前速背 · 高回报必背总库（109 条全收）',
    meta: '考前速背 · 盲背自测 + 口诀 + A4 打印',
    keywords: '考前 速背 死记硬背 必背 口诀 汇总 冲刺 盲背 cram',
  },
  {
    cat: 'instructor',
    title: '广工 2026 任课老师考情红黑榜与划重点（12 条）',
    meta: '考前速背 · 2026 老师考情',
    keywords: '2026 考情 老师 划重点 不考 过程分 判断题 取消 随堂笔记 双链表 线索化 森林转换',
  },
  {
    cat: 'units',
    title: '单位、字节与 0/1 起始下标换算总表（10 组）',
    meta: '考前速背 · 单位与换算',
    keywords: '单位 换算 字节 sizeof union struct 0-based 1-based 下标 十六进制 2的幂 log2',
  },
  {
    cat: 'corollaries',
    title: '考场 3 秒秒杀二级结论大全（18 条）',
    meta: '考前速背 · 二级结论',
    keywords: '二级结论 秒杀 奇偶定n1 降序禁区 卡特兰 确保连通 森林空指针 折半判定树 AVL最少结点 排序最终位置',
  },
  {
    cat: 'conclusions',
    title: '核心概念结论与全维对照表（10 张）',
    meta: '考前速背 · 概念结论表',
    keywords: '结论 八大排序 稳定性 图存储 十字链表 查找总表 线索二叉树 选型 共用体',
  },
  {
    cat: 'templates',
    title: 'C 语言考场必背代码模板（12 套）',
    meta: '考前速背 · 代码模板',
    keywords: '模板 代码 骨架 单链表 双链表 循环队列 KMP 快速转置 线索化 DFS BFS Prim Dijkstra 拓扑 折半 快排',
  },
  {
    cat: 'playbooks',
    title: '综合大题满分步骤套路与 10 秒验算（10 套）',
    meta: '考前速背 · 大题套路',
    keywords: '套路 大题 步骤 满分 验算 3选2 哈夫曼 AOE 关键路径 旋转 哈希ASL 算法设计',
  },
];

type PaletteItem =
  | { kind: 'reader'; id: string; title: string; meta: string }
  | { kind: 'cram'; id: 'all' | CramCategoryId; title: string; meta: string }
  | { kind: 'card'; id: string; title: string; meta: string }
  | { kind: 'problem'; id: string; title: string; meta: string }
  | { kind: 'paper'; id: number; title: string; meta: string };

export function CommandPaletteModal({
  open,
  cards,
  problems,
  papers,
  onClose,
  onSelectCard,
  onSelectProblem,
  onSelectPaper,
  onSelectCram,
  onSearchReader,
}: {
  open: boolean;
  cards: StudyCardSummary[];
  problems: StudyProblemSummary[];
  papers?: MockPaper[];
  onClose: () => void;
  onSelectCard: (cardId: string) => void;
  onSelectProblem: (problemId: string) => void;
  onSelectPaper: (paperId: number) => void;
  onSelectCram?: (cat: 'all' | CramCategoryId) => void;
  onSearchReader: (query: string) => void;
}) {
  const [query, setQuery] = useState('');
  const [exactOnly, setExactOnly] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setActiveIdx(0);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.setTimeout(() => {
      inputRef.current?.focus();
      inputRef.current?.select();
    }, 20);
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  const expanded = useMemo(() => expandSearchQuery(query, { exactOnly }), [query, exactOnly]);

  const items = useMemo<PaletteItem[]>(() => {
    const out: PaletteItem[] = [];
    const q = query.trim();
    if (q) {
      out.push({
        kind: 'reader',
        id: q,
        title: `在全文检索中搜索「${q}」`,
        meta:
          expanded.expandedAliases.length > 0
            ? `已自动扩展：${expanded.expandedAliases.slice(0, 4).join(' / ')}`
            : '跨 16,824 段教材 Word、1,024 页 PPT 与 512 页 PDF（含新收真题与 2026 随堂笔记）',
      });
    }

    const paperList = papers && papers.length > 0 ? papers : STATIC_PAPER_SHORTCUTS;

    if (onSelectCram) {
      STATIC_CRAM_SHORTCUTS.map((scItem) => ({
        scItem,
        sc: q ? scoreSmartText(`${scItem.title} ${scItem.meta} ${scItem.keywords}`, expanded) : 1,
      }))
        .filter((x) => x.sc > 0)
        .sort((a, b) => b.sc - a.sc)
        .slice(0, q ? 3 : 1)
        .forEach(({ scItem }) => {
          out.push({
            kind: 'cram',
            id: scItem.cat,
            title: scItem.title,
            meta: scItem.meta,
          });
        });
    }

    cards
      .map((c) => ({ c, sc: scoreSmartText(c.searchText, expanded) }))
      .filter((x) => x.sc > 0)
      .sort((a, b) => b.sc - a.sc)
      .slice(0, q ? 5 : 4)
      .forEach(({ c }) => {
        out.push({
          kind: 'card',
          id: c.id,
          title: stripMarkdownPlain(c.title),
          meta: `考点精读 · ${c.syllabusTag}`,
        });
      });

    problems
      .map((p) => ({ p, sc: scoreSmartText(p.searchText, expanded) }))
      .filter((x) => x.sc > 0)
      .sort((a, b) => b.sc - a.sc)
      .slice(0, q ? 5 : 4)
      .forEach(({ p }) => {
        out.push({
          kind: 'problem',
          id: p.id,
          title: stripMarkdownPlain(p.title),
          meta: `真题精讲 · ${p.sourceBadge} · ${p.typeLabel}`,
        });
      });

    paperList
      .map((p) => ({ p, sc: scoreSmartText(`${p.id} ${p.title}`, expanded) }))
      .filter((x) => x.sc > 0)
      .sort((a, b) => b.sc - a.sc)
      .slice(0, q ? 4 : 3)
      .forEach(({ p }) => {
        out.push({ kind: 'paper', id: p.id, title: p.title, meta: `在线刷题 · 套卷 ${p.id}` });
      });

    return out;
  }, [query, expanded, cards, problems, papers]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query, exactOnly]);

  const runItem = (item: PaletteItem) => {
    if (item.kind === 'reader') onSearchReader(item.id);
    else if (item.kind === 'cram') onSelectCram?.(item.id);
    else if (item.kind === 'card') onSelectCard(item.id);
    else if (item.kind === 'problem') onSelectProblem(item.id);
    else onSelectPaper(item.id);
    onClose();
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIdx((i) => Math.min(items.length - 1, i + 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIdx((i) => Math.max(0, i - 1));
      } else if (e.key === 'Enter' && items[activeIdx]) {
        e.preventDefault();
        runItem(items[activeIdx]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, items, activeIdx, onClose]);

  if (!open) return null;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="全局快速检索与跳转"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="palette-modal">
        <div className="palette-modal__head">
          <Search size={17} className="search-field__icon" aria-hidden="true" />
          <input
            ref={inputRef}
            type="search"
            className="palette-modal__input"
            placeholder="搜考点、真题、套卷或缩写（如 快排、BST、MST、hfm、dijksta）…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {query && (
            <button
              type="button"
              className="icon-btn icon-btn--xs"
              aria-label="清空搜索"
              onClick={() => setQuery('')}
            >
              <X size={14} aria-hidden="true" />
            </button>
          )}
          <button type="button" className="btn btn--ghost btn--xs" onClick={onClose}>
            ESC
          </button>
        </div>

        {expanded.availableAliases.length > 0 && (
          <div className="palette-modal__alias">
            <span>
              {exactOnly
                ? '已开启「仅搜原词」（未展开同义词）'
                : `智能扩展同义词：${expanded.expandedAliases.slice(0, 5).join(' · ')}`}
            </span>
            <button
              type="button"
              className="btn btn--ghost btn--xs"
              onClick={() => setExactOnly((v) => !v)}
            >
              {exactOnly ? '恢复同义词扩展' : '仅搜原词'}
            </button>
          </div>
        )}

        <div className="palette-modal__list" role="listbox" aria-label="快捷跳转结果">
          {items.length === 0 ? (
            <div className="combobox__empty">未找到匹配项，按 Enter 可尝试在全文检索中查找</div>
          ) : (
            items.map((item, idx) => {
              const active = idx === activeIdx;
              return (
                <button
                  key={`${item.kind}-${item.id}`}
                  type="button"
                  role="option"
                  aria-selected={active}
                  className={active ? 'palette-item palette-item--active' : 'palette-item'}
                  onMouseEnter={() => setActiveIdx(idx)}
                  onClick={() => runItem(item)}
                >
                  <span className="palette-item__icon" aria-hidden="true">
                    {item.kind === 'reader' ? (
                      <Search size={15} />
                    ) : item.kind === 'cram' ? (
                      <Flame size={15} />
                    ) : item.kind === 'card' ? (
                      <BookOpen size={15} />
                    ) : item.kind === 'problem' ? (
                      <ClipboardCheck size={15} />
                    ) : (
                      <Layers size={15} />
                    )}
                  </span>
                  <span className="palette-item__body">
                    <span className="palette-item__title">{item.title}</span>
                    <span className="palette-item__meta">{stripMarkdownPlain(item.meta)}</span>
                  </span>
                  <ArrowRight size={14} className="palette-item__go" aria-hidden="true" />
                </button>
              );
            })
          )}
        </div>

        <footer className="palette-modal__foot">
          <span>↑ ↓ 选择 · Enter 跳转 · 支持简称（快排 / BST / MST）与拼音首字母（hfm / gjlj）</span>
        </footer>
      </div>
    </div>
  );
}

export function ShortcutsHelpModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const rows: Array<[string, string]> = [
    ['Ctrl / ⌘ + K', '打开全局快搜与直达面板（支持同义词与拼音首字母）'],
    ['?', '打开 / 关闭本快捷键速查弹窗'],
    ['A – D 或 1 – 4', '在线刷题视图中快速选择当前题选项'],
    ['← / →', '在线刷题切换上一题 / 下一题；文档预览弹窗内上下翻页'],
    ['Esc', '关闭当前弹窗、抽屉或退出全屏思维导图'],
    ['滚轮 / 双击 / 拖拽', '思维导图 60%–800% 原生矢量缩放、定点放大与平移'],
  ];

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="键盘快捷键速查"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="shortcuts-modal">
        <header className="shortcuts-modal__head">
          <div className="btn-group">
            <Keyboard size={17} aria-hidden="true" />
            <strong>键盘快捷键速查</strong>
          </div>
          <button
            type="button"
            className="icon-btn icon-btn--sm"
            aria-label="关闭快捷键弹窗"
            onClick={onClose}
          >
            <X size={16} aria-hidden="true" />
          </button>
        </header>
        <div className="shortcuts-modal__body">
          {rows.map(([keys, desc]) => (
            <div key={keys} className="shortcut-row">
              <kbd className="kbd-hint shortcut-row__key">{keys}</kbd>
              <span className="shortcut-row__desc">{desc}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
