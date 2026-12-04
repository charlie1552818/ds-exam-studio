import { useEffect, useMemo, useState } from 'react';
import { BookOpen, Check, Copy, Download, FileText, Presentation, Search } from 'lucide-react';
import type {
  ContextDrawerTarget,
  CorpusRecord,
  KnowledgeCard,
  NotesCorpusRecord,
  PptCorpusRecord,
  Problem,
  UserAnnotationState,
} from '../types';
import { HighlightedText } from './VerbatimLocatorBar';
import { PPT_PDF_MAP } from './ContextDrawer';

type PdfOpenTarget = Extract<ContextDrawerTarget, { kind: 'pdf' }>;

interface Props {
  corpus: CorpusRecord[] | null;
  loading: boolean;
  error: string | null;
  pptCorpus: PptCorpusRecord[] | null;
  pptLoading: boolean;
  pptError: string | null;
  notesCorpus: NotesCorpusRecord[] | null;
  notesLoading: boolean;
  notesError: string | null;
  cards: KnowledgeCard[];
  problems: Problem[];
  userState: UserAnnotationState;
  initialQuery?: string;
  initialSubTab?: 'search' | 'ppt' | 'notesPdf' | 'notes';
  initialDocFilter?: string;
  onRetryLoad: () => void;
  onRetryPptLoad: () => void;
  onRetryNotesLoad: () => void;
  onToggleChecked: (key: string) => void;
  onOpenContext: (corpusId: string, highlight?: string) => void;
  onOpenPptRef: (docFile: string, slideNum: number, highlight?: string) => void;
  onOpenPdf: (target: PdfOpenTarget) => void;
}

const HOT_KEYWORDS = [
  '时间复杂度',
  '顺序表',
  '单链表',
  '循环队列',
  'KMP',
  '三元组',
  '快速转置',
  '广义表',
  '完全二叉树',
  '线索二叉树',
  '哈夫曼',
  '邻接矩阵',
  'Prim',
  'Kruskal',
  'Dijkstra',
  '关键路径',
  '折半查找',
  '快速排序',
];

export function TextbookReader({
  corpus,
  loading,
  error,
  pptCorpus,
  pptLoading,
  pptError,
  notesCorpus,
  notesLoading,
  notesError,
  cards,
  problems,
  userState,
  initialQuery,
  initialSubTab,
  initialDocFilter,
  onRetryLoad,
  onRetryPptLoad,
  onRetryNotesLoad,
  onToggleChecked,
  onOpenContext,
  onOpenPptRef,
  onOpenPdf,
}: Props) {
  const [subTab, setSubTab] = useState<'search' | 'ppt' | 'notesPdf' | 'notes'>(
    initialSubTab ?? 'search',
  );
  const [query, setQuery] = useState(initialQuery ?? '');
  const [docFilter, setDocFilter] = useState(initialDocFilter ?? 'all');
  const [pptDocFilter, setPptDocFilter] = useState('all');
  const [pdfDocFilter, setPdfDocFilter] = useState('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const baseUrl = import.meta.env.BASE_URL;

  useEffect(() => {
    if (initialSubTab) setSubTab(initialSubTab);
    if (initialQuery !== undefined && initialQuery !== '') setQuery(initialQuery);
    if (initialDocFilter) {
      if (initialSubTab === 'ppt') setPptDocFilter(initialDocFilter);
      else setDocFilter(initialDocFilter);
    }
  }, [initialQuery, initialSubTab, initialDocFilter]);

  const textbookDocs = useMemo(() => {
    if (!corpus) return [];
    const seen = new Set<string>();
    corpus.forEach((r) => seen.add(r.docFile));
    return Array.from(seen);
  }, [corpus]);

  const pptDocs = useMemo(() => {
    if (!pptCorpus) return [];
    const seen = new Set<string>();
    pptCorpus.forEach((r) => seen.add(r.docFile));
    return Array.from(seen);
  }, [pptCorpus]);

  const tbResults = useMemo(() => {
    if (!corpus) return [];
    const q = query.trim().toLowerCase();
    const list = corpus.filter((r) => {
      if (docFilter !== 'all' && r.docFile !== docFilter) return false;
      if (!q) return true;
      return (
        r.text.toLowerCase().includes(q) ||
        r.chapter.toLowerCase().includes(q) ||
        r.section.toLowerCase().includes(q)
      );
    });
    return list.slice(0, 80);
  }, [corpus, docFilter, query]);

  const pptResults = useMemo(() => {
    if (!pptCorpus) return [];
    const q = query.trim().toLowerCase();
    const list = pptCorpus.filter((r) => {
      if (pptDocFilter !== 'all' && r.docFile !== pptDocFilter) return false;
      if (!q) return true;
      return (
        r.text.toLowerCase().includes(q) ||
        r.title.toLowerCase().includes(q) ||
        r.chapter.toLowerCase().includes(q)
      );
    });
    return list.slice(0, 80);
  }, [pptCorpus, pptDocFilter, query]);

  const pdfResultsAll = useMemo(() => {
    if (!notesCorpus) return [];
    const q = query.trim().toLowerCase();
    return notesCorpus.filter((r) => {
      if (pdfDocFilter === 'mooc_all') {
        if (!r.docKey.startsWith('mooc-')) return false;
      } else if (pdfDocFilter !== 'all' && r.docKey !== pdfDocFilter) {
        return false;
      }
      if (!q) return true;
      return (
        r.text.toLowerCase().includes(q) ||
        r.title.toLowerCase().includes(q) ||
        r.chapter.toLowerCase().includes(q)
      );
    });
  }, [notesCorpus, pdfDocFilter, query]);

  const pdfResults = useMemo(() => pdfResultsAll.slice(0, 80), [pdfResultsAll]);

  const allChecklist = useMemo(() => {
    const items: Array<{ id: string; source: string; text: string; checked: boolean; custom: string }> = [];
    cards.forEach((c) => {
      c.anchors.forEach((a, i) => {
        const id = `${c.id}-a-${i}`;
        items.push({
          id,
          source: `考纲卡 · ${c.title}`,
          text: a.marginNote,
          checked: Boolean(userState.checkedIds[id]),
          custom: userState.customNotes[id] ?? '',
        });
      });
    });
    problems.forEach((p) => {
      p.annotationBundle.forEach((b) => {
        items.push({
          id: b.id,
          source: `真题精讲 · ${p.title}`,
          text: b.note,
          checked: Boolean(userState.checkedIds[b.id]),
          custom: userState.customNotes[b.id] ?? '',
        });
      });
    });
    return items;
  }, [cards, problems, userState]);

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 1600);
  };

  return (
    <div className="reader-page">
      <div className="filter-bar">
        <div className="segmented" role="tablist" aria-label="资料定位子视图">
          <button
            type="button"
            role="tab"
            className="segmented__btn"
            aria-selected={subTab === 'search'}
            aria-pressed={subTab === 'search'}
            onClick={() => setSubTab('search')}
          >
            教材 Word 检索（{corpus?.length ?? '16,824'} 段）
          </button>
          <button
            type="button"
            role="tab"
            className="segmented__btn"
            aria-selected={subTab === 'ppt'}
            aria-pressed={subTab === 'ppt'}
            onClick={() => setSubTab('ppt')}
          >
            原版 PPT 检索（{pptCorpus?.length ?? 980} 页）
          </button>
          <button
            type="button"
            role="tab"
            className="segmented__btn"
            aria-selected={subTab === 'notesPdf'}
            aria-pressed={subTab === 'notesPdf'}
            onClick={() => setSubTab('notesPdf')}
          >
            真题、作业与 MOOC 讲义 PDF（{notesCorpus?.length ?? 375} 页）
          </button>
          <button
            type="button"
            role="tab"
            className="segmented__btn"
            aria-selected={subTab === 'notes'}
            aria-pressed={subTab === 'notes'}
            onClick={() => setSubTab('notes')}
          >
            我的批注打卡（{allChecklist.filter((x) => x.checked).length}/{allChecklist.length}）
          </button>
        </div>
      </div>

      {subTab !== 'notes' && (
        <div className="study-block">
          <div className="reader-search-row">
            <Search size={16} aria-hidden="true" />
            <input
              type="search"
              className="text-input"
              placeholder="输入任意数据结构术语、公式名或算法（如 KMP、哈夫曼、快速转置、循环队列、Dijkstra）…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {query && (
              <button type="button" className="btn btn--quiet btn--sm" onClick={() => setQuery('')}>
                清空
              </button>
            )}
          </div>
          <div className="hot-kw-row">
            <span className="tag">高频快搜：</span>
            {HOT_KEYWORDS.map((kw) => (
              <button
                key={kw}
                type="button"
                className="chapter-chip"
                aria-pressed={query === kw}
                onClick={() => setQuery(kw)}
              >
                {kw}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* SubTab 1: Textbook Word Search */}
      {subTab === 'search' && (
        <div>
          <div className="chapter-tabs" style={{ marginBottom: 'var(--space-md)' }}>
            <button
              type="button"
              className="chapter-chip"
              aria-pressed={docFilter === 'all'}
              onClick={() => setDocFilter('all')}
            >
              全部 9 册教材 Word
            </button>
            {textbookDocs.map((d) => (
              <button
                key={d}
                type="button"
                className="chapter-chip"
                aria-pressed={docFilter === d}
                onClick={() => setDocFilter(d)}
              >
                {d.replace('Data_Structures_Textbook_', '').replace('.docx', '')}
              </button>
            ))}
          </div>

          {loading && <div className="state-panel">正在加载教材 Word 语料库…</div>}
          {error && (
            <div className="state-panel state-panel--error">
              <p>教材语料加载失败：{error}</p>
              <button type="button" className="btn btn--quiet btn--sm" onClick={onRetryLoad}>
                重试
              </button>
            </div>
          )}

          {corpus && (
            <div className="reader-results">
              {tbResults.map((r) => (
                <article key={r.id} className="reader-hit">
                  <div className="reader-hit__meta">
                    <span className="tag tag--accent">{r.docFile}</span>
                    <span className="tag">{r.chapter}</span>
                    <span className="tag">{r.page}</span>
                    <span className="tag num">第 {r.paraIndex} 段</span>
                  </div>
                  <p className="reader-hit__text">
                    <HighlightedText text={r.text.slice(0, 380)} highlight={query.trim() || undefined} />
                  </p>
                  <div className="reader-hit__actions">
                    <button
                      type="button"
                      className="btn btn--accent-outline btn--sm"
                      onClick={() => onOpenContext(r.id, query.trim() || undefined)}
                    >
                      <BookOpen size={13} aria-hidden="true" />
                      打开上下文段落
                    </button>
                    <button
                      type="button"
                      className="btn btn--quiet btn--sm"
                      onClick={() => handleCopy(r.id, r.searchPrefix)}
                    >
                      {copiedId === r.id ? <Check size={13} /> : <Copy size={13} />}
                      <span>{copiedId === r.id ? '已复制段首' : '复制 Word 搜索段首'}</span>
                    </button>
                    <a
                      className="btn btn--quiet btn--sm"
                      href={`${baseUrl}materials/textbook/${r.docFile}`}
                      download={r.docFile}
                    >
                      <Download size={13} aria-hidden="true" />
                      下载 Word
                    </a>
                  </div>
                </article>
              ))}
              {tbResults.length === 0 && (
                <div className="state-panel">未找到包含「{query}」的教材段落，请更换关键词。</div>
              )}
            </div>
          )}
        </div>
      )}

      {/* SubTab 2: Original PPT Visual Slide Search */}
      {subTab === 'ppt' && (
        <div>
          <div className="chapter-tabs" style={{ marginBottom: 'var(--space-md)' }}>
            <button
              type="button"
              className="chapter-chip"
              aria-pressed={pptDocFilter === 'all'}
              onClick={() => setPptDocFilter('all')}
            >
              全部 9 套课件（980 页）
            </button>
            {pptDocs.map((d) => (
              <button
                key={d}
                type="button"
                className="chapter-chip"
                aria-pressed={pptDocFilter === d}
                onClick={() => setPptDocFilter(d)}
              >
                {PPT_PDF_MAP[d]?.displayName ?? d}
              </button>
            ))}
          </div>

          {pptLoading && <div className="state-panel">正在加载原版课件索引…</div>}
          {pptError && (
            <div className="state-panel state-panel--error">
              <p>课件索引加载失败：{pptError}</p>
              <button type="button" className="btn btn--quiet btn--sm" onClick={onRetryPptLoad}>
                重试
              </button>
            </div>
          )}

          {pptCorpus && (
            <div className="reader-results">
              {pptResults.map((r) => (
                <article key={r.id} className="reader-hit">
                  <div className="reader-hit__meta">
                    <span className="tag tag--accent">{PPT_PDF_MAP[r.docFile]?.displayName ?? r.docFile}</span>
                    <span className="tag num">第 {r.slideNum} 页</span>
                    <span className="tag">{r.chapter}</span>
                  </div>
                  <h4 className="reader-hit__title">{r.title}</h4>
                  <p className="reader-hit__text">
                    <HighlightedText text={r.text.slice(0, 320)} highlight={query.trim() || undefined} />
                  </p>
                  <div className="reader-hit__actions">
                    <button
                      type="button"
                      className="btn btn--primary btn--sm"
                      onClick={() => onOpenPptRef(r.docFile, r.slideNum, query.trim() || undefined)}
                    >
                      <Presentation size={13} aria-hidden="true" />
                      打开第 {r.slideNum} 页原版幻灯片
                    </button>
                    <a
                      className="btn btn--quiet btn--sm"
                      href={`${baseUrl}${r.materialUrl}`}
                      download={r.docFile}
                    >
                      <Download size={13} aria-hidden="true" />
                      下载原版 PPT
                    </a>
                  </div>
                </article>
              ))}
              {pptResults.length === 0 && (
                <div className="state-panel">未找到包含「{query}」的课件幻灯片。</div>
              )}
            </div>
          )}
        </div>
      )}

      {/* SubTab 3: Exam, Homework & NWU MOOC Handouts PDF Search */}
      {subTab === 'notesPdf' && (
        <div>
          <div className="chapter-tabs" style={{ marginBottom: 'var(--space-md)' }}>
            {[
              ['all', `全部 PDF（${notesCorpus?.length ?? 375} 页）`],
              ['exam654', 'A卷闭卷 654（7页）'],
              ['exam592', 'A卷开卷 592（8页）'],
              ['hw1', '第一次作业（15页）'],
              ['hw2', '第二次作业（23页）'],
              ['mooc_all', '全部西北大学 MOOC 讲义（322页）'],
              ['mooc-ch01', 'MOOC 第1章 绪论'],
              ['mooc-ch02', 'MOOC 第2章 线性表'],
              ['mooc-ch03', 'MOOC 第3章 栈队列'],
              ['mooc-ch04', 'MOOC 第4章 串'],
              ['mooc-ch05', 'MOOC 第5章 数组广义表'],
              ['mooc-ch06', 'MOOC 第6章 树二叉树'],
              ['mooc-ch07', 'MOOC 第7章 图'],
              ['mooc-ch08', 'MOOC 第8章 查找'],
              ['mooc-ch09', 'MOOC 第9章 内部排序'],
            ].map(([k, lb]) => (
              <button
                key={k}
                type="button"
                className="chapter-chip"
                aria-pressed={pdfDocFilter === k}
                onClick={() => setPdfDocFilter(k)}
              >
                {lb}
              </button>
            ))}
          </div>

          {notesCorpus && pdfResultsAll.length > 80 && (
            <p className="fw-section__sub" style={{ marginBottom: 'var(--space-sm)' }}>
              当前匹配 {pdfResultsAll.length} 页，仅展示前 80 页；输入关键词或选择具体章节可快速精准定位。
            </p>
          )}

          {notesLoading && <div className="state-panel">正在加载真题与作业 PDF 索引…</div>}
          {notesError && (
            <div className="state-panel state-panel--error">
              <p>PDF 索引加载失败：{notesError}</p>
              <button type="button" className="btn btn--quiet btn--sm" onClick={onRetryNotesLoad}>
                重试
              </button>
            </div>
          )}

          {notesCorpus && (
            <div className="reader-results">
              {pdfResults.map((r) => (
                <article key={r.id} className="reader-hit">
                  <div className="reader-hit__meta">
                    <span className="tag tag--accent">{r.docLabel}</span>
                    <span className="tag num">
                      第 {r.pageNum} / {r.totalPages} 页
                    </span>
                    <span className="tag">{r.chapter}</span>
                  </div>
                  <p className="reader-hit__text">
                    <HighlightedText text={r.text.slice(0, 320)} highlight={query.trim() || undefined} />
                  </p>
                  <div className="reader-hit__actions">
                    <button
                      type="button"
                      className="btn btn--primary btn--sm"
                      onClick={() =>
                        onOpenPdf({
                          kind: 'pdf',
                          pdfUrl: r.pdfUrl,
                          title: r.docLabel,
                          subtitle: r.docFile,
                          pageNum: r.pageNum,
                          totalPages: r.totalPages,
                          docKey: r.docKey,
                          highlight: query.trim() || undefined,
                        })
                      }
                    >
                      <FileText size={13} aria-hidden="true" />
                      高清查看第 {r.pageNum} 页原卷
                    </button>
                  </div>
                </article>
              ))}
              {pdfResults.length === 0 && (
                <div className="state-panel">未找到匹配的真题或作业页码。</div>
              )}
            </div>
          )}
        </div>
      )}

      {/* SubTab 4: Personal Annotation Checklist */}
      {subTab === 'notes' && (
        <div className="reader-results">
          {allChecklist.map((item) => (
            <article key={item.id} className="reader-hit">
              <div className="reader-hit__meta">
                <label className="check-toggle">
                  <input
                    type="checkbox"
                    checked={item.checked}
                    onChange={() => onToggleChecked(item.id)}
                  />
                  <span>{item.checked ? '已掌握' : '待复习'}</span>
                </label>
                <span className="tag">{item.source}</span>
              </div>
              <p className="reader-hit__text">{item.text}</p>
              {item.custom && (
                <div className="diff-callout">
                  <strong>我的个人批注：</strong>
                  {item.custom}
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
