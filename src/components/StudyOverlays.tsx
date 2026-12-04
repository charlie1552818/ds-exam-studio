import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  ClipboardCheck,
  Download,
  Keyboard,
  Layers,
  Search,
  X,
} from 'lucide-react';
import type { KnowledgeCard, MockPaper, Problem } from '../types';
import { expandSearchQuery, matchesSmartText } from '../utils/smartSearch';
import { RichInline, stripMarkdownPlain } from './RichExamContent';

const STATIC_PAPER_SHORTCUTS: Array<{ id: number; title: string }> = [
  { id: 1, title: '广工 2022–2023 A 卷真题（闭卷·编号654）' },
  { id: 2, title: '广工 2022–2023 A 卷真题（开卷·编号592）' },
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

type PaletteItem =
  | { kind: 'reader'; id: string; title: string; meta: string }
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
  onSearchReader,
}: {
  open: boolean;
  cards: KnowledgeCard[];
  problems: Problem[];
  papers?: MockPaper[];
  onClose: () => void;
  onSelectCard: (cardId: string) => void;
  onSelectProblem: (problemId: string) => void;
  onSelectPaper: (paperId: number) => void;
  onSearchReader: (query: string) => void;
}) {
  const [query, setQuery] = useState('');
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

  const expanded = useMemo(() => expandSearchQuery(query), [query]);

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
            : '跨 16,824 段教材 Word、980 页 PPT 与 375 页 PDF',
      });
    }

    const paperList = papers && papers.length > 0 ? papers : STATIC_PAPER_SHORTCUTS;

    cards
      .filter((c) =>
        matchesSmartText(`${c.title} ${c.syllabusTag} ${c.pptPriority.points.join(' ')}`, expanded),
      )
      .slice(0, q ? 5 : 4)
      .forEach((c) => {
        out.push({ kind: 'card', id: c.id, title: c.title, meta: `考点精读 · ${c.syllabusTag}` });
      });

    problems
      .filter((p) =>
        matchesSmartText(`${p.title} ${p.sourceBadge} ${p.typeLabel} ${p.stem.slice(0, 120)}`, expanded),
      )
      .slice(0, q ? 5 : 4)
      .forEach((p) => {
        out.push({
          kind: 'problem',
          id: p.id,
          title: p.title,
          meta: `真题精讲 · ${p.sourceBadge} · ${p.typeLabel}`,
        });
      });

    paperList
      .filter((p) => matchesSmartText(`${p.id} ${p.title}`, expanded))
      .slice(0, q ? 4 : 3)
      .forEach((p) => {
        out.push({ kind: 'paper', id: p.id, title: p.title, meta: `在线刷题 · 套卷 ${p.id}` });
      });

    return out;
  }, [query, expanded, cards, problems, papers]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query]);

  const runItem = (item: PaletteItem) => {
    if (item.kind === 'reader') onSearchReader(item.id);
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

        {expanded.expandedAliases.length > 0 && (
          <div className="palette-modal__alias">
            智能扩展同义词：{expanded.expandedAliases.slice(0, 5).join(' · ')}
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
                    ) : item.kind === 'card' ? (
                      <BookOpen size={15} />
                    ) : item.kind === 'problem' ? (
                      <ClipboardCheck size={15} />
                    ) : (
                      <Layers size={15} />
                    )}
                  </span>
                  <span className="palette-item__body">
                    <span className="palette-item__title">
                      {item.kind === 'reader' ? item.title : <RichInline text={item.title} />}
                    </span>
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
          <button type="button" className="icon-btn icon-btn--sm" aria-label="关闭快捷键弹窗" onClick={onClose}>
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

export function WeChatNoticeBanner({
  visible,
  onDismiss,
  onExportBackup,
}: {
  visible: boolean;
  onDismiss: () => void;
  onExportBackup: () => void;
}) {
  if (!visible) return null;
  return (
    <div className="wechat-banner" role="region" aria-label="微信内置浏览器提示">
      <div className="wechat-banner__inner">
        <AlertTriangle size={15} className="wechat-banner__icon" aria-hidden="true" />
        <span className="wechat-banner__text">
          当前为微信内置浏览器：原件下载可能受限，且学习进度仅存在本缓存中。请点右上角 <strong>···</strong> 选择「在浏览器打开」，或随时导出进度备份。
        </span>
        <div className="btn-group">
          <button type="button" className="btn btn--secondary btn--xs" onClick={onExportBackup}>
            <Download size={12} aria-hidden="true" />
            <span>导出进度</span>
          </button>
          <button type="button" className="icon-btn icon-btn--xs" aria-label="关闭微信提示" onClick={onDismiss}>
            <X size={14} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
