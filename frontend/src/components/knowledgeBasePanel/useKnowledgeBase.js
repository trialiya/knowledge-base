import { useState, useEffect, useCallback, useRef } from 'react';
import { useTranslation } from 'react-i18next';

import api from '@/api/documentsApi';
import {
  getSiblings,
  applyReorder,
  parentTitle,
  isParentChange,
  updateNodeInTree,
  applyChildren,
  markOpenOnLoad,
  mergeStubIntoSelection,
} from './tree/treeOps';
import { findNodeById, findPath } from '@/components/common/ui/utils';
import { isEditorDirty, clearEditorDirty } from './editor/editorDirtyStore';
import { invalidateDocPreviewCache } from '@/components/common/preview/useDocPreview';
import { KB_PAGE_SIZE as PAGE_SIZE, KB_FULL_PAGE as FULL_PAGE } from '@/constants/pagination';
import { SEARCH_MODE } from '@/constants/searchMode';

const rootItems = (paged) => (Array.isArray(paged?.items) ? paged.items : []);

/**
 * Encapsulates every piece of Knowledge Base state, side effect and handler.
 * The component consuming this hook is purely presentational.
 *
 * props (из useAppNavigation через KnowledgeBase.jsx):
 *   docId      — какой документ показать (null = ничего/поиск)
 *   search     — поисковый запрос
 *   mode       — режим поиска
 *   onOpenDoc(id)            — KB сообщает навигации: выбран документ
 *   onDocDeleted(id)         — KB сообщает навигации: открытый документ удалён
 *   onSearch(query, mode)    — KB сообщает навигации: запущен поиск
 *
 * Вкладок детали здесь больше нет: центр занят редактором, а описание/состав/
 * вложения/метаданные живут в правой панели, состоянием которой владеет
 * навигация (`?right=`) — см. detailSidebar.jsx.
 *
 * Хук НЕ пишет URL и НЕ слушает popstate — этим владеет useAppNavigation.
 */
export default function useKnowledgeBase({
  docId: navDocId = null,
  search: navSearch = '',
  mode: navMode = SEARCH_MODE.HYBRID,
  onOpenDoc,
  onDocDeleted,
  onSearch,
  mutatedDocs = null,
} = {}) {
  const { t } = useTranslation('knowledgeBase');
  const [tree, setTree] = useState([]);
  // Дерево уже загружали? Пустой tree сам по себе неоднозначен: и «в базе знаний
  // ничего нет», и «первый запрос ещё в полёте» — а панель показывает разное.
  const [treeLoaded, setTreeLoaded] = useState(false);
  const [selectedNode, setSelectedNode] = useState(null);
  const [searchQuery, setSearchQuery] = useState(navSearch || '');
  const [searchMode, setSearchMode] = useState(navMode || SEARCH_MODE.HYBRID);
  const [searchResults, setSearchResults] = useState([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [notFoundDocId, setNotFoundDocId] = useState(null);
  const [docLoadError, setDocLoadError] = useState(null); // { status, docId }
  const [saveError, setSaveError] = useState(null); // { message, id }
  const [refreshing, setRefreshing] = useState(false);

  // Pending drop info awaiting user confirmation: { dropInfo, fromTitle, toTitle }
  const [moveConfirm, setMoveConfirm] = useState(null);

  // Pending delete awaiting user confirmation: { id, title, type }
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  // ── Unsaved-changes guard ──────────────────────────────────────────────────
  // When the MarkdownEditor has unsaved edits, navigation actions (selecting
  // another doc, switching the detail tab, running a search) are deferred until
  // the user confirms discarding. The deferred action is stashed in a ref; a
  // boolean state drives the confirm modal.
  const [discardConfirm, setDiscardConfirm] = useState(false);
  const pendingActionRef = useRef(null);

  const guard = useCallback((action) => {
    if (isEditorDirty()) {
      pendingActionRef.current = action;
      setDiscardConfirm(true);
    } else {
      action();
    }
  }, []);

  const handleDiscardConfirm = useCallback(() => {
    clearEditorDirty();
    setDiscardConfirm(false);
    const action = pendingActionRef.current;
    pendingActionRef.current = null;
    if (action) action();
  }, []);

  const handleDiscardCancel = useCallback(() => {
    pendingActionRef.current = null;
    setDiscardConfirm(false);
  }, []);

  // Guards the one-time init effect against React 18 StrictMode's intentional
  // double-invocation of effects in development, which would otherwise fire the
  // whole tree + ancestor-chain fetch sequence twice on first load.
  const didInitRef = useRef(false);

  // In-flight children requests, keyed by `${parentId}|${page}|${size}`. Lets
  // concurrent callers (tree expand + folder detail) share one network request
  // instead of each firing their own.
  const inflightChildrenRef = useRef(new Map());

  // ── Tree loading ─────────────────────────────────────────────────────────

  // Цепочкой промисов, а не async/await: состояние здесь ставится строго после
  // ответа сервера, и в таком виде это видно и линтеру эффектов — loadTree
  // зовут из них (см. реакцию на мутации из чата).
  const loadTree = useCallback(
    () =>
      api
        .fetchChildren(null, 0, PAGE_SIZE)
        .then(rootItems)
        .catch(() => [])
        .then((items) => {
          setTree(items);
          setTreeLoaded(true);
          return items;
        }),
    [],
  );

  /**
   * Lazy-loads one page of children for a node and splices them into the tree.
   * Called by TreeNode when a folder is expanded or "load more" is clicked,
   * and by the folder detail (via the full-list loader).
   *
   * Concurrent calls for the same parentId+page+size share a single in-flight
   * request, so a row click that both selects and expands a folder can't fire
   * two identical fetches.
   */
  const handleLoadChildren = useCallback(async (parentId, page = 0, size = PAGE_SIZE) => {
    const key = `${parentId}|${page}|${size}`;
    const inflight = inflightChildrenRef.current;
    if (inflight.has(key)) return inflight.get(key);

    const promise = (async () => {
      try {
        const paged = await api.fetchChildren(parentId, page, size);
        setTree((prev) => applyChildren(prev, parentId, paged, { replace: page === 0 }));
        return paged;
      } catch {
        // Пометка на родителе: раскрытая папка иначе молча выглядела бы пустой,
        // и перечитать её было бы нечем. Снимает пометку удачный ответ
        // (spliceChildren). Корень сюда не попадает — его читает loadTree.
        setTree((prev) => updateNodeInTree(prev, parentId, { _childrenError: true }));
        return null;
      } finally {
        inflight.delete(key);
      }
    })();

    inflight.set(key, promise);
    return promise;
  }, []);

  /** Reloads a parent's children scope after a mutation (create/delete). */
  const refreshScope = useCallback(
    (parentId) => {
      if (parentId === null) return loadTree();
      return api
        .fetchChildren(parentId, 0, PAGE_SIZE)
        .then((paged) => setTree((prev) => applyChildren(prev, parentId, paged, { replace: true })));
    },
    [loadTree],
  );

  /**
   * Ensures `targetId` is present in the tree by loading the FULL child list of
   * every ancestor (and the root, for a first-pageless root node), marking each
   * ancestor `_openOnLoad` so the tree auto-expands the path. Threads the
   * growing tree through a local variable AND pushes each step to state so the
   * UI expands progressively. Returns the final tree.
   *
   * Shared by direct-link navigation and manual refresh.
   *
   * Throws if api.fetchAncestors fails (caller decides how to recover).
   */
  const materializePathTo = useCallback(async (targetId, baseTree) => {
    let cur = baseTree;
    const ancestorIds = (await api.fetchAncestors(targetId)) || [];

    for (const ancestorId of ancestorIds) {
      const paged = await api.fetchChildren(ancestorId, 0, FULL_PAGE);
      cur = applyChildren(cur, ancestorId, paged, { replace: true, open: true });
      setTree(cur);
    }

    // A root-level target beyond the first page has no ancestors, so reload the
    // full root list to bring it into the tree.
    if (ancestorIds.length === 0 && !findNodeById(cur, targetId)) {
      const fullRoot = await api.fetchChildren(null, 0, FULL_PAGE);
      cur = rootItems(fullRoot).length ? rootItems(fullRoot) : cur;
      setTree(cur);
    }

    return cur;
  }, []);

  // ── Search ─────────────────────────────────────────────────────────────────

  const performSearch = useCallback(async (query, mode) => {
    if (!query.trim()) {
      setSearchResults([]);
      return;
    }
    try {
      const data = await api.search(query, mode);
      setSearchResults(Array.isArray(data) ? data : []);
    } catch {
      setSearchResults([]);
    }
  }, []);

  // ── Selection ──────────────────────────────────────────────────────────────

  /**
   * Core selection logic — expects a full DocumentNode with `type` populated.
   * Separated from the fetch wrapper so it can be called after async enrichment.
   *
   * `_full` marks this as a complete document (from GET /documents/{id}), so the
   * tree-sync effect won't later overwrite its description with a tree stub
   * (which carries only a ≤150-char snippet).
   */
  const applySelectNode = useCallback(
    (node, { notify = true } = {}) => {
      setSelectedNode({ ...node, _full: true });
      setSearchResults([]);
      setSearchQuery('');
      setNotFoundDocId(null);
      setDocLoadError(null);
      // Сообщаем навигации (она пишет URL). notify=false, когда выбор пришёл
      // ИЗ навигации (prop docId) — иначе была бы петля.
      if (notify && onOpenDoc) onOpenDoc(node.id);

      // NOTE: folder children are loaded off the selected node, by the
      // useFolderChildren the panel mounts in KnowledgeBase.jsx, through the
      // shared (deduplicated) loader. We intentionally do NOT fetch them here:
      // a second, differently-sized request (size=10 here vs size=1000 there)
      // is one the dedup map cannot merge.
    },
    [onOpenDoc],
  );

  /**
   * Fetches the COMPLETE document via GET /api/documents/{id} and selects it.
   * Used by every selection path (tree click, cross-component navigation, direct
   * link, refresh) because tree/search nodes carry only a ≤150-char snippet of
   * the description — never the full content the Summary/Content tabs need.
   *
   * The full data is also patched back into the tree cache so the tree-sync
   * effect can't later overwrite the detail with a stale stub.
   */
  const fetchFullAndSelect = useCallback(
    (idOrNode, opts = {}) => {
      const id = typeof idOrNode === 'object' ? idOrNode.id : idOrNode;
      return api
        .fetchById(id)
        .then((full) => {
          applySelectNode(full, opts);
          setTree((prev) =>
            updateNodeInTree(prev, full.id, {
              description: full.description,
              updatedAt: full.updatedAt,
              system: full.system,
            }),
          );
          return full;
        })
        .catch((err) => {
          if (err.status === 404) setNotFoundDocId(id);
          else setDocLoadError({ status: err.status || 'network', docId: id });
          return null;
        });
    },
    [applySelectNode],
  );

  const handleSearch = useCallback(async () => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      if (onSearch) onSearch('', searchMode);
      return;
    }
    setSelectedNode(null);
    if (onSearch) onSearch(searchQuery, searchMode);
    await performSearch(searchQuery, searchMode);
  }, [searchQuery, searchMode, performSearch, onSearch]);

  // ── Navigate to a specific doc by ID (cross-component navigation / links) ──

  const navigateToDocById = useCallback(
    async (docId, opts = {}) => {
      if (!docId) return;
      // docId can arrive as a string (URL ?doc=N, doc-link href) or a number
      // (tree/selection). ids are numeric end-to-end now, so normalize once
      // here — every tree lookup below is then number↔number.
      const id = Number(docId);

      // If the doc is already in the tree, still fetch the full document — the
      // tree node holds only a snippet, not the full description.
      const existing = findNodeById(tree, id);
      if (existing) {
        fetchFullAndSelect(existing, opts);
        return;
      }

      try {
        // Seed the root if the tree is empty, then materialize the path.
        let baseTree = tree;
        if (baseTree.length === 0) {
          baseTree = await loadTree();
        }
        const cur = await materializePathTo(id, baseTree);

        const target = findNodeById(cur, id);
        if (target) {
          // Fetch the full document (the tree stub has only a snippet).
          // Folder children are loaded separately off the selected node
          // (deduplicated); no child fetch needed here.
          fetchFullAndSelect(target, opts);
        } else {
          setNotFoundDocId(id);
        }
      } catch (err) {
        if (err.status === 404) setNotFoundDocId(id);
        else setDocLoadError({ status: err.status || 'network', docId: id });
      }
    },
    [tree, fetchFullAndSelect, loadTree, materializePathTo],
  );

  /**
   * Выбор узла из дерева/результатов поиска, ИЛИ навигация по id (doc-ссылка).
   *   • Пришёл объект-узел → выбираем напрямую (он уже в дереве).
   *   • Пришёл id и узел есть в дереве → выбираем напрямую.
   *   • Пришёл id, узла в дереве нет → navigateToDocById грузит цепочку
   *     предков, раскрывает дерево и выбирает документ.
   * Во всех случаях notify:true — пользовательское действие, навигация
   * обновит URL.
   */
  const selectNode = useCallback(
    (nodeOrId) => {
      if (nodeOrId && typeof nodeOrId === 'object') {
        fetchFullAndSelect(nodeOrId, { notify: true });
        return;
      }
      const id = Number(nodeOrId);
      const existing = findNodeById(tree, id);
      if (existing) {
        fetchFullAndSelect(existing, { notify: true });
      } else {
        navigateToDocById(id, { notify: true });
      }
    },
    [tree, fetchFullAndSelect, navigateToDocById],
  );

  // ── Предупреждение при закрытии вкладки с несохранёнными правками ─────────
  useEffect(() => {
    const onBeforeUnload = (e) => {
      if (!isEditorDirty()) return undefined;
      e.preventDefault();
      e.returnValue = ''; // required for the native prompt in most browsers
      return '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, []);

  // ── Однократная загрузка корня дерева ────────────────────────────────────
  useEffect(() => {
    if (didInitRef.current) return;
    didInitRef.current = true;
    loadTree();
  }, [loadTree]);

  // ── Реакция на навигацию (props из useAppNavigation) ─────────────────────
  // Единственный вход для «показать документ N» / «показать поиск Q».
  // Срабатывает при: открытии doc-ссылки в чате, клике вкладки «База знаний»
  // с последним docId, popstate (App обновляет props), прямой ссылке.
  // notify:false — выбор пришёл ИЗ навигации, обратно уведомлять не нужно.
  // Разбор адреса идёт в рендере: состояние, которое перестало к нему
  // относиться, обязано смениться до отрисовки, иначе кадр между сменой адреса
  // и реакцией на неё показывает прошлый документ. Асинхронную часть — загрузку
  // документа и поиск — исполняет эффект ниже по заявке в navTask.
  //
  // appliedNav — адрес, на который уже отреагировали. Именно он, а не сам факт
  // изменения пропов, решает: сменившийся один только navMode не должен
  // перезапускать тот же поиск.
  const [appliedNav, setAppliedNav] = useState({ doc: undefined, search: undefined });
  const [navTask, setNavTask] = useState(null); // { doc } | { search, mode } | null

  if (navDocId) {
    // Тот же документ — заявку не создаём: он уже показан, а повторная загрузка
    // затёрла бы несохранённые правки редактора при возврате из чата (см. ветку
    // ухода в chat-view ниже).
    if (appliedNav.doc !== navDocId) {
      setAppliedNav({ doc: navDocId, search: undefined });
      setNavTask({ doc: navDocId });
    }
  } else if (navSearch) {
    if (appliedNav.search !== navSearch) {
      setAppliedNav({ doc: undefined, search: navSearch });
      setSelectedNode(null);
      setSearchQuery(navSearch);
      setSearchMode(navMode || SEARCH_MODE.HYBRID);
      setNavTask({ search: navSearch, mode: navMode || SEARCH_MODE.HYBRID });
    } else if (appliedNav.doc !== undefined) {
      setAppliedNav({ doc: undefined, search: navSearch });
    }
  } else if (appliedNav.doc !== undefined || appliedNav.search !== undefined) {
    // Уход в chat-view приходит сюда как docId=null/search='' (App обнуляет
    // их, пока активна вкладка чата). Если в редакторе есть несохранённые
    // изменения — НЕ сбрасываем выбор: и selectedNode, и appliedNav остаются,
    // поэтому DocumentDetail с редактором не размонтируется (он лишь скрыт
    // через CSS), а возврат в KB пройдёт по ветке «уже показан» и не
    // перезагрузит документ по API, сохранив правки.
    if (!isEditorDirty()) {
      setAppliedNav({ doc: undefined, search: undefined });
      setNavTask(null);
      setSelectedNode(null);
      setSearchResults([]);
      setSearchQuery('');
    }
  }

  useEffect(() => {
    if (!navTask) return;
    // set-state-in-effect читает тело async-функции как синхронное, поэтому
    // видит здесь каскадный рендер, которого нет: внутри navigateToDocById
    // состояние ставится только после await'ов и в колбэках fetchFullAndSelect.
    // Разворачивать её в цепочку промисов ради этого (как loadTree, где вышло
    // короче) — значит сделать три последовательных запроса нечитаемыми.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (navTask.doc != null) navigateToDocById(navTask.doc, { notify: false });
    else performSearch(navTask.search, navTask.mode);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navTask]);

  // Keep selectedNode in sync when the tree updates after CRUD.
  //
  // The tree holds only stubs (description is a ≤150-char snippet), so we must
  // NOT blindly replace the selected node with the tree version: the detail
  // would show the document full and then collapse to the truncated snippet.
  // Instead we merge the tree's structural fields (title, children, flags,
  // updatedAt) into the current selection while keeping the full `description`
  // whenever the current selection is a complete document.
  //
  // Слияние идёт в рендере, а не эффектом: иначе после каждой правки дерева
  // выделенный документ один кадр показывается ещё в прежнем виде.
  const [prevTree, setPrevTree] = useState(tree);
  if (prevTree !== tree) {
    setPrevTree(tree);
    const fromTree = selectedNode && findNodeById(tree, selectedNode.id);
    if (fromTree) {
      setSelectedNode((prev) => (prev && prev.id === selectedNode.id ? mergeStubIntoSelection(prev, fromTree) : prev));
    }
  }

  const afterDeletion = useCallback(
    (id, preserveDraft = false) => {
      const node = findNodeById(tree, id);
      // Сервер удаляет узел вместе с поддеревом, поэтому выбор снимаем и с
      // потомка: иначе деталь осталась бы показывать удалённый документ, а
      // сохранение правки в нём ушло бы в 404. Путь считаем до refreshScope —
      // после него удалённой ветки в дереве уже нет.
      const selectionRemoved =
        selectedNode &&
        (selectedNode.id === id || (findPath(tree, selectedNode.id) ?? []).some((ancestor) => ancestor.id === id));
      if (selectionRemoved && !(preserveDraft && isEditorDirty())) {
        // Правки удалённого документа сохранять некуда, а адрес и память
        // раздела ведут на него, пока навигации об этом не сказали.
        clearEditorDirty();
        setSelectedNode(null);
        if (onDocDeleted) onDocDeleted(selectedNode.id);
      }
      return refreshScope(node?.parentId ?? null);
    },
    [tree, selectedNode, onDocDeleted, refreshScope],
  );

  // ── Реакция на doc-мутации из чата (createDocument/updateDocument/...) ──────
  // KB смонтирована всегда (в отличие от Files, у которой размонтирование само
  // сбрасывает устаревшее состояние), поэтому единственный способ подхватить
  // правку, сделанную инструментом ассистента, — среагировать на неё сразу, а
  // не ждать открытия вкладки. mutatedDocs — весь список мутаций ОДНОГО прогона
  // (см. App.jsx/useChatEventStream) и приходит новым массивом на каждый прогон,
  // поэтому дедуп по ссылке достаточен и не срабатывает повторно из-за того, что
  // selectedNode тоже в зависимостях. Перебираем ВЕСЬ список (не только
  // последний элемент) — один прогон может создать/поменять несколько
  // документов сразу, каждый требует своего refreshScope/select.
  const lastMutationBatchRef = useRef(null);
  useEffect(() => {
    if (!mutatedDocs || mutatedDocs === lastMutationBatchRef.current) return;
    lastMutationBatchRef.current = mutatedDocs;

    for (const m of mutatedDocs) {
      if (m.action === 'deleteDocument') {
        queueMicrotask(() => afterDeletion(m.id, true).catch(() => loadTree()));
      } else if (selectedNode?.id === m.id) {
        // Не отбираем несохранённый черновик того же документа: тихий фоновый
        // рефреш не должен идти через guard()/discard-confirm — это диалог для
        // ДЕЙСТВИЙ пользователя, а не для побочного эффекта чужого прогона.
        if (!isEditorDirty()) fetchFullAndSelect(m.id, { notify: false });
      } else if (m.action === 'createDocument') {
        refreshScope(m.parentId ?? null);
      }
    }
  }, [mutatedDocs, selectedNode, fetchFullAndSelect, refreshScope, afterDeletion, loadTree]);

  // ── CRUD ─────────────────────────────────────────────────────────────────────

  const handleCreate = async (body) => {
    try {
      const res = await api.create(body);
      if (res.ok) {
        const created = await res.json();
        setShowAddModal(false);
        await refreshScope(body.parentId ?? null);
        // Созданное открываем сразу — его для того и создавали. Через guard:
        // модалку можно открыть и поверх несохранённых правок другого документа.
        if (created?.id != null) guard(() => selectNode(created.id));
      }
    } catch {
      /* noop */
    }
  };

  const handleUpdate = async (id, patch) => {
    // Optimistically update the local tree…
    setTree((prev) => updateNodeInTree(prev, id, patch));
    // …and the selected node directly, so the full-content detail reflects the
    // edit immediately. (The tree-sync effect preserves prev.description for a
    // fully-loaded doc, so it won't pick up the patch on its own.)
    setSelectedNode((prev) => (prev && prev.id === id ? { ...prev, ...patch } : prev));
    try {
      const res = await api.update(id, patch);
      if (!res.ok) throw new Error('Update failed');
      // Otherwise a hover on this doc's link elsewhere (chat, another KB tab)
      // would keep showing the pre-edit description/summary from the module
      // cache until a full page reload.
      invalidateDocPreviewCache(id);
    } catch (err) {
      console.error('Update error:', err);
      // Do NOT roll back — keep the user's edits in the UI, surface an error
      setSaveError({ message: t('loadError.saveErrorMessage'), id });
    }
  };

  const handleRename = (id, title) => {
    if (title?.trim()) handleUpdate(id, { title: title.trim() });
  };

  const handleSummarize = useCallback(
    async (id) => {
      try {
        const updated = await api.summarize(id);
        const patch = {
          summary: updated.summary,
          summaryStale: updated.summaryStale,
          summarySourceVersion: updated.summarySourceVersion,
        };
        setSelectedNode((prev) => (prev && prev.id === id ? { ...prev, ...patch } : prev));
        setTree((prev) => updateNodeInTree(prev, id, patch));
        invalidateDocPreviewCache(id);
      } catch (err) {
        setSaveError({ message: err.message || t('summary.generateError') });
      }
    },
    [t],
  );

  // Открывает модалку подтверждения удаления (вместо window.confirm).
  const handleDelete = (id) => {
    const node = findNodeById(tree, id);
    setDeleteConfirm({ id, title: node?.title ?? '', type: node?.type ?? 'document' });
  };

  // Реальное удаление — после подтверждения в модалке.
  const handleDeleteConfirm = async () => {
    const target = deleteConfirm;
    setDeleteConfirm(null);
    if (!target) return;
    try {
      const res = await api.delete(target.id);
      if (res.ok) {
        await afterDeletion(target.id);
      }
    } catch {
      /* noop */
    }
  };

  const handleDeleteCancel = () => setDeleteConfirm(null);

  // ── Reorder ───────────────────────────────────────────────────────────────────

  /**
   * Optimistic UI update → single PATCH /{id}/move → rollback on error.
   *
   * The server resolves the exact slot itself: we only send the new parent and
   * `afterId` — the sibling sitting right BEFORE the dragged node in its new
   * level of the optimistically updated tree (null = first). One rule covers
   * all drop positions ('before' → the node before the target, 'after' → the
   * target itself, 'inside' → the last loaded child or null), so a partially
   * loaded sibling list cannot corrupt the order: the FULL level is never
   * needed.
   */
  const executeReorder = useCallback(
    async (dropInfo) => {
      const { draggedId, targetId, targetParent, position } = dropInfo;

      const newTree = applyReorder(tree, dropInfo);
      if (newTree === tree) return; // invalid drop (applyReorder bailed) — nothing to persist
      setTree(newTree);

      const newParentId = position === 'inside' ? targetId : targetParent;

      // Neighbour right before the dragged node in its NEW sibling list.
      const siblings = getSiblings(newTree, newParentId);
      const idx = siblings.findIndex((n) => n.id === draggedId);
      const afterId = idx > 0 ? siblings[idx - 1].id : null;

      try {
        const res = await api.move(draggedId, newParentId ?? null, afterId);
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(body.message || `Move failed: ${res.status}`);
        }
        // Приёмник раскрываем только теперь. В момент броска переноса ещё нет
        // (смена родителя спрашивает подтверждение), а его список до ответа —
        // оптимистичная догадка: страница, прочитанная параллельно с PATCH,
        // вернулась бы без перенесённого узла и затёрла бы его.
        if (position === 'inside') {
          if (!findNodeById(newTree, targetId)?._childrenLoaded) {
            await handleLoadChildren(targetId, 0, PAGE_SIZE);
          }
          setTree((prev) => markOpenOnLoad(prev, targetId));
        }
      } catch (err) {
        console.error('Move error, rolling back:', err);
        setSaveError({ message: err.message || t('loadError.moveErrorMessage') });
        loadTree();
      }
    },
    [tree, loadTree, handleLoadChildren, t],
  );

  /** Called by TreeNode on drop — confirms first if the parent changes. */
  const handleReorder = useCallback(
    (dropInfo) => {
      if (isParentChange(dropInfo)) {
        const newParentId = dropInfo.position === 'inside' ? dropInfo.targetId : dropInfo.targetParent;
        setMoveConfirm({
          dropInfo,
          fromTitle: parentTitle(tree, dropInfo.draggedParent, t),
          toTitle: parentTitle(tree, newParentId, t),
        });
      } else {
        executeReorder(dropInfo);
      }
    },
    [tree, executeReorder, t],
  );

  const handleMoveConfirm = () => {
    if (moveConfirm) executeReorder(moveConfirm.dropInfo);
    setMoveConfirm(null);
  };

  const handleMoveCancel = () => setMoveConfirm(null);

  // ── Refresh ─────────────────────────────────────────────────────────────────
  // Re-fetches the root, restores the path to the selected node, then re-selects
  // the FULL document. Shares materializePathTo with direct-link navigation.
  const handleRefresh = useCallback(async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      let cur = await loadTree();
      if (!selectedNode) return;

      try {
        cur = await materializePathTo(selectedNode.id, cur);

        const target = findNodeById(cur, selectedNode.id);
        if (!target) {
          setSelectedNode(null);
          return;
        }

        // For folders, also reload children (full list, so the tree shows them
        // all without a stray "load more").
        if (target.type === 'folder') {
          const folderPaged = await api.fetchChildren(selectedNode.id, 0, FULL_PAGE);
          cur = applyChildren(cur, selectedNode.id, folderPaged, { replace: true });
          setTree(cur);
        }

        // Re-fetch the FULL document and re-select it. The tree reload replaced
        // the node with a snippet-only stub; without this the tree-sync effect
        // would push that stub into the detail and the description would appear
        // truncated after a manual refresh.
        await fetchFullAndSelect(target);
      } catch {
        // If ancestors fail (deleted node?), just clear selection.
        setSelectedNode(null);
      }
    } catch {
      // Tree reload failed — leave current state.
    } finally {
      setRefreshing(false);
    }
  }, [refreshing, selectedNode, loadTree, materializePathTo, fetchFullAndSelect]);

  // ── Derived ────────────────────────────────────────────────────────────────
  const path = selectedNode ? findPath(tree, selectedNode.id) || [] : [];

  // ── Guarded navigation ─────────────────────────────────────────────────────
  // Public navigation entry points are wrapped so that, with unsaved editor
  // changes, the action is deferred behind the discard-confirm modal.
  const guardedSelectNode = useCallback((nodeOrId) => guard(() => selectNode(nodeOrId)), [guard, selectNode]);
  const guardedSearch = useCallback(() => guard(() => handleSearch()), [guard, handleSearch]);
  // Refresh re-fetches the selected document from the API and remounts the
  // editor, so unsaved edits ARE discarded — hence the same discard-confirm.
  const guardedRefresh = useCallback(() => guard(() => handleRefresh()), [guard, handleRefresh]);

  return {
    // state
    tree,
    treeLoaded,
    selectedNode,
    searchQuery,
    searchMode,
    searchResults,
    showAddModal,
    notFoundDocId,
    docLoadError,
    saveError,
    refreshing,
    moveConfirm,
    deleteConfirm,
    discardConfirm,
    path,
    // setters used directly by the view
    setSearchQuery,
    setSearchMode,
    setShowAddModal,
    setNotFoundDocId,
    setDocLoadError,
    setSaveError,
    // handlers
    handleLoadChildren,
    handleSearch: guardedSearch,
    selectNode: guardedSelectNode,
    handleCreate,
    handleUpdate,
    handleRename,
    handleSummarize,
    handleDelete,
    handleDeleteConfirm,
    handleDeleteCancel,
    handleReorder,
    handleMoveConfirm,
    handleMoveCancel,
    handleRefresh: guardedRefresh,
    handleDiscardConfirm,
    handleDiscardCancel,
    guard,
  };
}
