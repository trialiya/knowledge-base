import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import DeleteConfirmation from '@/components/chatPanel/center/DeleteConfirmation';
import ChatHeader from '@/components/chatPanel/center/ChatHeader';
import MessageList from '@/components/chatPanel/messages/MessageList';
import { transformPage } from '@/components/chatPanel/run/messagesPage';
import FindBar from '@/components/common/search/FindBar';
import ChatUsage from '@/components/chatPanel/center/ChatUsage';
import ComposerToolbar from '@/components/chatPanel/composer/ComposerToolbar';
import MessageInput from '@/components/chatPanel/composer/MessageInput';
import PhraseFillModal from '@/components/chatPanel/composer/PhraseFillModal';
import Phrases from '@/components/chatPanel/composer/Phrases';
import RunStatus from '@/components/chatPanel/composer/RunStatus';
import ChatRepoPanel from '@/components/chatPanel/git/ChatRepoPanel';
import CommitDialog from '@/components/common/git/CommitDialog';
import PushDialog from '@/components/common/git/PushDialog';
import GitOutputCard from '@/components/common/git/GitOutputCard';
import CompactNotice from '@/components/chatPanel/messages/CompactNotice';
import FileChangeBlock from '@/components/chatPanel/messages/FileChangeBlock';
import ToolCallDetailModal from '@/components/chatPanel/messages/ToolCallDetailModal';
import ToolCallNotifications from '@/components/chatPanel/messages/ToolCallNotifications';
import CommitDetailModal from '@/components/filesPanel/history/CommitDetailModal';
import GitBranchBar from '@/components/filesPanel/git/GitBranchBar';
import Breadcrumb from '@/components/filesPanel/Breadcrumb';
import FileContent from '@/components/filesPanel/FileContent';
import DetailHeader from '@/components/knowledgeBasePanel/detail/DetailHeader';
import DocumentDetail from '@/components/knowledgeBasePanel/detail/DocumentDetail';
import HeaderMenu from '@/components/common/layout/HeaderMenu';
import { buildDetailTabs } from '@/components/knowledgeBasePanel/detail/detailSidebar';
import AttachmentModal from '@/components/common/attachments/AttachmentModal';
import AddModal from '@/components/knowledgeBasePanel/modals/AddModal';
import MarkdownEditor from '@/components/knowledgeBasePanel/editor/MarkdownEditor';
import RightPanel from '@/components/common/layout/RightPanel';
import InfoList from '@/components/common/ui/InfoList';
import OperationRow from '@/components/common/ui/OperationRow';
import ModelsSettings from '@/components/settingsPanel/ModelsSettings';
import SearchSettings from '@/components/settingsPanel/SearchSettings';
import ToolsSettings from '@/components/settingsPanel/ToolsSettings';
import ScriptsSettings from '@/components/settingsPanel/ScriptsSettings';
import ToolCatalog from '@/components/settingsPanel/ToolCatalog';
import SearchScopeList from '@/components/searchPanel/SearchScopeList';
import SearchFilters from '@/components/searchPanel/SearchFilters';
import ResultList from '@/components/searchPanel/results/ResultList';
import FileResults from '@/components/searchPanel/results/FileResults';
import CommitResults from '@/components/searchPanel/results/CommitResults';
import DocResults from '@/components/searchPanel/results/DocResults';
import ChatResults from '@/components/searchPanel/results/ChatResults';
import SystemInfo from '@/components/adminPanel/SystemInfo';
import IndexOperations from '@/components/adminPanel/IndexOperations';
import SyncDiffList from '@/components/adminPanel/SyncDiffList';
import SyncLog from '@/components/adminPanel/SyncLog';
import { DOC_TAB } from '@/constants/docTabs';
import { SEARCH_SCOPE, SEARCH_SCOPES } from '@/constants/searchScope';
import { IconRefresh, IconUpload } from '@/icons/index';
import * as aiConfig from '../fixtures/aiConfig';
import * as chatCodeBlocks from '../fixtures/chatCodeBlocks';
import * as chatCommandMessage from '../fixtures/chatCommandMessage';
import * as deleteConfirmation from '../fixtures/deleteConfirmation';
import * as chatFailedAnswer from '../fixtures/chatFailedAnswer';
import * as chatUnansweredQueued from '../fixtures/chatUnansweredQueued';
import * as commitDetail from '../fixtures/commitDetail';
import * as chatInterruptedRun from '../fixtures/chatInterruptedRun';
import * as chatFind from '../fixtures/chatFind';
import * as chatHeader from '../fixtures/chatHeader';
import * as chatRepo from '../fixtures/chatRepo';
import * as chatUsage from '../fixtures/chatUsage';
import * as compactNotice from '../fixtures/compactNotice';
import * as composerCommand from '../fixtures/composerCommand';
import * as composerToolbar from '../fixtures/composerToolbar';
import * as detailHeader from '../fixtures/detailHeader';
import * as fileChangeBlock from '../fixtures/fileChangeBlock';
import * as detailPanel from '../fixtures/detailPanel';
import * as docFind from '../fixtures/docFind';
import * as fileBlame from '../fixtures/fileBlame';
import * as fileFind from '../fixtures/fileFind';
import * as filesBreadcrumb from '../fixtures/filesBreadcrumb';
import * as gitMenu from '../fixtures/gitMenu';
import * as headerMenu from '../fixtures/headerMenu';
import * as infoList from '../fixtures/infoList';
import * as modalFind from '../fixtures/modalFind';
import * as operationRow from '../fixtures/operationRow';
import * as addModal from '../fixtures/addModal';
import * as markdownEditor from '../fixtures/markdownEditor';
import * as phraseFill from '../fixtures/phraseFill';
import * as phrases from '../fixtures/phrases';
import * as projects from '../fixtures/projects';
import * as runStatus from '../fixtures/runStatus';
import * as searchResults from '../fixtures/searchResults';
import * as syncDiff from '../fixtures/syncDiff';
import * as systemInfo from '../fixtures/systemInfo';
import * as toolCallDetail from '../fixtures/toolCallDetail';
import * as toolCallNotifications from '../fixtures/toolCallNotifications';
import * as toolCatalog from '../fixtures/toolCatalog';

/**
 * Что стенд умеет показать: фикстура из `../fixtures/` плюс компонент, которым
 * её рисуют, плюс рамка, в которой этот компонент живёт в приложении.
 *
 * Список явный, а не выведенный из `cases.yaml`: не всякая фикстура рисуется
 * в одиночку — часть кейсов про целые экраны (раздел со стором и роутером,
 * `kb-empty-no-selection`), и им нужен поднятый бэкенд (`./run/test.sh smoke`).
 * Здесь только то, чему хватает пропсов и заявленных ответов сервера.
 *
 * И не всё, чему хватает. Запись стоит двух эталонов (светлый и тёмный) и
 * своей доли прогона, а окупается только тем, что её diff поймает то, чего
 * не поймает diff ни одной другой. Заводится, когда снимок показывает
 * компонент, которого в реестре ещё нет; состояние, в которое только эта
 * фикстура его и приводит (незавершённый merge, упавший ответ, «скопировано»);
 * или сочетание, в котором уже снятые части могут столкнуться — длинное имя
 * против крошек, список вверх над узким полем. НЕ заводится под фикстуру,
 * которая целиком входит в другую (список без одной строки), под тот же
 * компонент с другой подписью, числом или флагом, вид которых уже есть на
 * соседнем снимке, и под сборку из общих компонентов — кнопок, бейджей, строк
 * InfoList — в уже снятой рамке: каждая из частей снята, а их встреча ничего
 * нового не рисует. Проверка перед добавлением: «что этот снимок покажет
 * сломанным, чего не покажет никакой другой?» Нет ответа — кейс в cases.yaml
 * описывается, а снимка не получает. Сомнение решается в пользу снимка, но с
 * комментарием, ради чего он: без него следующий разбор реестра его же и
 * снимет.
 *
 * `id` совпадает с ссылкой на фикстуру в `cases.yaml` — `<модуль>#<экспорт>`,
 * — чтобы кейс и снимок находились друг по другу без второго имени. Совпадение
 * сторожит `../registry.test.js`: заведённая здесь запись, которую ни один кейс
 * не описывает, и ссылка из кейса в никуда одинаково роняют фронтовые тесты. Одну и ту
 * же фикстуру рисуют разные компоненты (снимок конфигурации читают три группы
 * «Настроек»), поэтому у записи есть необязательный вариант через `@`:
 * `aiConfig.js#defaultAiConfig@search`. Экспорт берётся до `@`.
 *
 * `frame` — во что обернуть:
 *   `panel`    — тело правой панели, 320px (иначе компонент растечётся на всё
 *                окно, и всё, что решает ширина, окажется непроверенным);
 *   `right`    — правая панель целиком, со своей шапкой и вкладками;
 *   `center`   — центр раздела: там живут шапки и содержимое под ними;
 *   `settings` — тело группы «Настроек»/«Администрирования» (отступы колонки);
 *   `feed`     — колонка ленты чата: она flex, и элемент без `flex: none` в ней
 *                схлопывается — ровно так однажды пропала карточка вывода;
 *   `bare`     — сам себе рамка (модалка: у неё свой оверлей на всё окно);
 *   `headerRight` — правая зона шапки вкладок: меню открывается влево от своей
 *                кнопки, и в одинокой рамке уехало бы за кромку кадра;
 *   `left`     — колонка левой панели и центр рядом с ней: её выпадающие списки
 *                уходят порталом поверх центра, и без него не видно ни куда они
 *                попадают, ни сколько места им осталось;
 *   `leftBody` — то же место, но тело панели, а не её тулбар: отступы у этих
 *                двух обёрток разные.
 *
 * `api` — ответы сервера кейсу: `{ '<начало url>': данные }` или функция от
 * пропсов. Экран, который сам идёт за данными (группы «Настроек» и
 * «Администрирования», детали вызова инструмента), без них показал бы
 * «Загрузка…». Незаявленный запрос не подменяется и попадает в консольные
 * ошибки кейса — см. main.jsx.
 *
 * `steps` — что сделать перед снимком: `{ click }`, `{ hover }`, `{ press }`,
 * `{ type }`, `{ unhover: true }`. Состояние, которое компонент открывает сам (меню,
 * find-бар, набранный запрос), пропсами не задаётся вовсе. После клика
 * указатель остаётся на кнопке, и снимок показывает её наведённой: кейсу, где
 * важно именно состояние (кнопка держит вид, пока её меню открыто), `unhover`
 * указатель уводит — иначе снимок «доказывает» то, чего в правилах нет.
 *
 * `viewport` — `[ширина, высота]` вместо стандартных 1440×900. Рамки высотой в
 * экран прокручиваются внутри себя, поэтому длинная колонка настроек попадает в
 * кадр ровно настолько, насколько заказано высоты — ни fullPage, ни прокрутка
 * её не добирают. Ширина задаётся, когда кейс именно про тесноту: цепочка
 * крошек схлопывается только там, где она не влезает.
 */
const noop = () => {};

/** Правая панель узла базы знаний целиком: набор вкладок решает buildDetailTabs. */
const DetailTabs = ({ node, activeKey, folderChildren = [] }) => {
  const { t } = useTranslation('knowledgeBase');
  const tabs = buildDetailTabs({
    node,
    t,
    onNavigate: noop,
    onSummarize: noop,
    attachmentCount: 0,
    onAttachmentCountChange: noop,
    folderChildren,
  });
  // Вкладки переключает рельс WorkspaceLayout, стенд же рисует одну панель —
  // поэтому кейс сразу выбирает вкладку, которую снимает.
  return <RightPanel tab={tabs.find((tab) => tab.key === activeKey) || tabs[0]} onClose={noop} />;
};

/**
 * Одна и та же строка-операция во всех четырёх состояниях: кейс про то, что
 * различаются они только бейджем результата и подписью кнопки.
 */
const OperationStates = ({ props, icon }) => (
  <>
    {operationRow.operationStates.map((state) => (
      <OperationRow key={state} {...props} icon={icon} state={state} onRun={noop} />
    ))}
  </>
);

/**
 * Детали вызова инструмента: модалка сама идёт за ними в чат, а `tc` (плашка,
 * из которой её открыли) — это имя и статус того же вызова.
 */
const toolCallCase = ([name, viewport]) => ({
  id: `toolCallDetail.js#${name}`,
  frame: 'bare',
  viewport,
  api: (p) => ({ '/api/chats/': p }),
  render: (p) => (
    <ToolCallDetailModal
      conversationId="1"
      callId="call-1"
      // resultMeta прокидывается: строку цены вызова (модель инструмента и её токены) рисуют
      // именно из неё, а не из ответа — модели эти числа не показывают.
      tc={{ name: p.name, status: p.status, resultMeta: p.resultMeta }}
      onClose={noop}
    />
  ),
});

/**
 * Лента плашек, перестраивающаяся под идущий ответ: клик по плашке открывает
 * детали, а следующим тиком приходит второй вызов того же инструмента —
 * одиночная плашка становится группой. Ждать этого от живого приложения
 * нечего: момент длится один шаг tool-цикла, а от того, что показывают в этот
 * момент, кейс и зависит.
 */
const LiveToolCalls = ({ calls, next }) => {
  const [items, setItems] = useState(calls);
  const deliver = () => setTimeout(() => setItems((prev) => (prev.length > calls.length ? prev : [...prev, next])), 0);
  return (
    <div onClickCapture={deliver}>
      <ToolCallNotifications toolCalls={items} conversationId="1" />
    </div>
  );
};

/** Ни одна категория не ищет: у кейса про фильтры счётчики должны быть видны. */
const NOTHING_PENDING = { files: false, commits: false, docs: false, chats: false };

/**
 * Левая панель поиска целиком: категории со счётчиками и наборы фильтров всех
 * категорий подряд. В приложении виден набор ровно одной — кейс про то,
 * чем они различаются, и стенд единственный, где их видно рядом.
 */
const SearchSidebar = ({ counts, pending = NOTHING_PENDING, filters }) => (
  <>
    <SearchScopeList scope={SEARCH_SCOPE.FILES} counts={counts} pending={pending} onSelect={noop} />
    {SEARCH_SCOPES.map((scope) => (
      <SearchFilters key={scope} scope={scope} {...filters} onProjectChange={noop} onRefine={noop} />
    ))}
  </>
);

/**
 * Все формы карточки результата разом. Обёртка одна на все: `.search-results`
 * — растягивающаяся колонка со своей прокруткой, и несколько таких рядом
 * поделили бы высоту центра между собой.
 */
const ResultCards = ({ query, files, commits, docs, chats }) => (
  <div className="search-results">
    <div className="search-results__list">
      <FileResults result={files.data} query={query} regex={false} rev="" project="" onOpenFile={noop} />
      <CommitResults result={commits.data} query={query} project="" />
      <DocResults result={docs.data} query={query} onOpenDoc={noop} />
      <ChatResults result={chats.data} query={query} onOpenChat={noop} />
    </div>
  </div>
);

/**
 * Центр без результатов — все четыре причины подряд, включая недостижимый вживую
 * тайм-аут. Каждое состояние в своей обёртке: «ничего не нашлось» рисует
 * растягивающуюся колонку `.search-results`, и без обёртки оно развело бы
 * остальные три по краям кадра.
 */
const EmptyStates = ({ query, states }) => (
  <>
    {states.map((state) => (
      <div key={state.key}>
        <ResultList
          scope={SEARCH_SCOPE.FILES}
          query={state.query === undefined ? query : state.query}
          loading={false}
          entry={state.entry}
          regex={false}
          rev=""
          project=""
          onOpenFile={noop}
        />
      </div>
    ))}
  </>
);

// Центр чата с открытым find-баром — так его складывает ChatCenter. Счётчик и
// активное сообщение приходят из фикстуры, а не заданы числом: иначе снимок
// уверенно показывал бы «3/3» при любой правке её текстов.
const ChatFeedWithFind = ({ messages, activeIndex = chatFind.activeIndex, activeMid = chatFind.activeMid }) => {
  const { t } = useTranslation('chat');
  return (
    <>
      <FindBar
        className="find-bar--chat"
        placeholder={t('inChatSearch.placeholder')}
        query={chatFind.query}
        onQueryChange={noop}
        total={chatFind.total}
        activeIndex={activeIndex}
        onPrev={noop}
        onNext={noop}
        onClose={noop}
      />
      <MessageList
        conversationId="chat-1"
        messages={messages}
        searchQuery={chatFind.query}
        activeSearchMid={activeMid}
      />
    </>
  );
};

const LIGHT = [
  // ── Чат ──
  {
    id: 'deleteConfirmation.js#pendingDeletion',
    frame: 'center',
    viewport: [900, 650],
    render: (p) => <DeleteConfirmation {...p} />,
  },
  {
    id: 'chatHeader.js#activeChatProps',
    frame: 'center',
    render: (p) => <ChatHeader {...p} onToggleSearch={noop} onRename={noop} onDelete={noop} />,
  },
  {
    id: 'chatHeader.js#activeChatWithContextProps',
    frame: 'center',
    render: (p) => <ChatHeader {...p} onToggleSearch={noop} onRename={noop} onDelete={noop} />,
  },
  // Все формы блока кода в одном ответе: шапка с языком и копированием положена
  // каждому, а рамка у блока одна — CodeBlock ставится вместо `pre` разметки.
  {
    id: 'chatCodeBlocks.js#variants',
    frame: 'center',
    render: (p) => <MessageList conversationId="chat-1" messages={p} />,
  },
  // Команда в ленте: выделена плашкой, соседний вопрос со слэшем внутри — нет.
  {
    id: 'chatCommandMessage.js#sentCommand',
    frame: 'center',
    render: (p) => <MessageList conversationId="chat-1" messages={p} />,
  },
  // Переход к найденному: чат открыт из единого поиска, запрос стоит в адресе.
  // Проверяемое — что бар подставлен, а активное совпадение подсвечено целым
  // сообщением, а не одним вхождением: `steps` тут нет намеренно.
  {
    id: 'chatFind.js#openedFromSearch',
    frame: 'center',
    render: (p) => <ChatFeedWithFind messages={p} />,
  },
  // Ссылка на конкретное сообщение (?msg=): активно НЕ самое свежее совпадение,
  // а то, по строке которого кликнули в карточке результата.
  {
    id: 'chatFind.js#openedOnMessage',
    frame: 'center',
    render: (p) => (
      <ChatFeedWithFind messages={p} activeIndex={chatFind.messageIndex} activeMid={chatFind.messageMid} />
    ),
  },
  { id: 'chatUsage.js#measuredChat', frame: 'panel', render: (p) => <ChatUsage {...p} /> },
  { id: 'chatUsage.js#subagentSpending', frame: 'panel', render: (p) => <ChatUsage {...p} /> },
  { id: 'chatRepo.js#repoTabIdle', frame: 'panel', render: (p) => <ChatRepoPanel {...p} /> },
  { id: 'chatRepo.js#repoTabBusy', frame: 'panel', render: (p) => <ChatRepoPanel {...p} /> },
  { id: 'chatRepo.js#repoTabMerging', frame: 'panel', render: (p) => <ChatRepoPanel {...p} /> },
  { id: 'chatRepo.js#repoTabManyChanges', frame: 'panel', render: (p) => <ChatRepoPanel {...p} /> },
  // Патч выбранной строки окно спрашивает само (useChangeDiff → GET /api/git/status):
  // без ответа стенда правая половина показала бы «Загрузка…».
  {
    id: 'chatRepo.js#commitDialogDirty',
    frame: 'bare',
    api: { '/api/git/status': chatRepo.commitDialogPatch },
    render: (p) => <CommitDialog {...p} />,
  },
  {
    id: 'chatRepo.js#commitDialogBusy',
    frame: 'bare',
    api: { '/api/git/status': chatRepo.commitDialogPatch },
    render: (p) => <CommitDialog {...p} />,
  },
  {
    id: 'chatRepo.js#pushDialogAhead',
    frame: 'bare',
    api: { '/api/git/outgoing': chatRepo.pushDialogCommits },
    render: (p) => <PushDialog {...p} />,
  },
  {
    id: 'chatRepo.js#pushDialogNewBranch',
    frame: 'bare',
    api: { '/api/git/outgoing': chatRepo.pushDialogCommits },
    render: (p) => <PushDialog {...p} />,
  },
  // Строки переименования в узком столбце списка: старый путь длиннее строки и
  // не должен ни съедать имя, ни выталкивать счётчики, ни прокручивать список
  // вбок. Сводку и патч стенд отдаёт одним ответом на GET /api/git/commit.
  {
    id: 'commitDetail.js#renamedFiles',
    frame: 'bare',
    api: (p) => ({ '/api/git/commit': p }),
    render: () => <CommitDetailModal hash={commitDetail.hash} onClose={noop} onOpenSnapshot={noop} />,
  },
  { id: 'chatRepo.js#outputCardOk', frame: 'feed', render: (p) => <GitOutputCard {...p} /> },
  { id: 'chatRepo.js#outputCardRefused', frame: 'feed', render: (p) => <GitOutputCard {...p} /> },
  { id: 'chatRepo.js#outputCardSilent', frame: 'feed', render: (p) => <GitOutputCard {...p} /> },

  // Упавший ответ: под ним кнопка «повторить» — единственная кнопка ленты,
  // которая показывается только на ошибке. Соседний удачный ответ в кадре ради
  // сравнения: у него той же кнопки нет.
  {
    id: 'chatFailedAnswer.js#failedAnswer',
    frame: 'center',
    render: (p) => <MessageList conversationId="chat-1" messages={p} onRetry={noop} />,
  },

  // Вопрос из очереди, доставленный за упавшим прогоном: без ответа, и кнопка ответа под ним —
  // единственная кнопка ленты на пузыре пользователя. Два кадра: ответ успел начаться (у ошибки
  // повтора нет) и не успел (у ошибки повтор был бы, но он ответил бы на последний вопрос).
  // Без тёмного двойника: пузыри и ошибку в тёмной теме держит chatFailedAnswer, а кнопка —
  // общая .btn--xs .btn--ghost, как «Исходник» под каждым ответом.
  {
    id: 'chatUnansweredQueued.js#afterPartialAnswer',
    frame: 'center',
    dark: false,
    render: (p) => <MessageList conversationId="chat-1" messages={p} onRetry={noop} />,
  },
  {
    id: 'chatUnansweredQueued.js#beforeFirstToken',
    frame: 'center',
    dark: false,
    render: (p) => <MessageList conversationId="chat-1" messages={p} onRetry={noop} />,
  },
  // Прогоны, оборванные после работы инструментов, как их показывает перезагрузка: фикстура —
  // сырые ряды истории, и через transformPage проходит и перевод служебной метки в подпись. Заодно
  // единственный кадр плашки итога прогона под ответом — в ленте её больше не снимает никто.
  // Без тёмного двойника: пузыри, ошибку и плашки вызовов в тёмной теме держат chatFailedAnswer и
  // toolCallSegments; сама плашка итога набрана как время под ответом — приглушённым текстом.
  {
    id: 'chatInterruptedRun.js#stoppedAndFailedAfterTools',
    frame: 'center',
    dark: false,
    render: (p) => <MessageList conversationId="chat-1" messages={transformPage(p).bubbles} onRetry={noop} />,
  },

  // Ряд категорий и сетка фраз над полем ввода. Библиотеку блок грузит сам
  // (GET /api/phrases), поэтому ответ отдаём через `api`. Рамка `feed`: блок
  // живёт в колонке ленты и меряется её шириной.
  {
    id: 'phrases.js#phraseLibrary',
    frame: 'feed',
    api: (p) => ({ '/api/phrases': p }),
    render: () => <Phrases onSelect={noop} />,
  },

  // Тот же блок в узкой колонке: названия категорий пишет пользователь, и
  // только здесь видно, уходит ли длинное на следующую строку таблеткой целиком
  // или ломается внутри неё. В ленте на 860px ряд помещается весь.
  {
    id: 'phrases.js#phraseLibrary@narrow',
    frame: 'composerNarrow',
    api: (p) => ({ '/api/phrases': p }),
    render: () => <Phrases onSelect={noop} />,
  },

  // Меню в шапке: кнопка-триггер (значок в рамке) и раскрытое меню — в нём же
  // видно, что кнопка держит вид наведения, пока меню открыто.
  ...[
    ['', undefined],
    ['@open', [{ click: '.header-menu__trigger' }, { unhover: true }]],
  ].map(([variant, steps]) => ({
    id: `headerMenu.js#knowledgeBaseMenu${variant}`,
    frame: 'headerRight',
    steps,
    render: (p) => <HeaderMenu {...p} onRefresh={noop} onOpenAdmin={noop} onOpenSettings={noop} />,
  })),

  // Окно «Добавить» базы знаний: переключатель типа — пара кнопок-тумблеров,
  // в кадре видно и выбранную, и невыбранную половину.
  {
    id: 'addModal.js#folderTree',
    frame: 'bare',
    render: (p) => <AddModal tree={p} defaultParentId={null} onClose={noop} onCreate={noop} />,
  },

  // Панель инструментов редактора: полтора десятка кнопок-значков в ряд.
  // Рамка `center`: панель тянется во всю ширину колонки документа.
  {
    id: 'markdownEditor.js#shortDocument',
    frame: 'center',
    render: (p) => <MarkdownEditor value={p} savedValue={p} onChange={noop} onSave={noop} />,
  },

  // Диалог заполнения плейсхолдеров. Без `phraseLabel` — фраза из библиотеки
  // может быть безымянной, и тогда у диалога общий заголовок.
  {
    id: 'phraseFill.js#allTypesPhrase',
    frame: 'bare',
    render: (p) => <PhraseFillModal phraseText={p} onSubmit={noop} onCancel={noop} />,
  },
  {
    id: 'phraseFill.js#edgeCasesPhrase',
    frame: 'bare',
    render: (p) => <PhraseFillModal phraseText={p} onSubmit={noop} onCancel={noop} />,
  },

  // Строка идущего прогона над полем ввода: таймер (в фикстуре укрощён в 0:00) и прирост input.
  {
    id: 'runStatus.js#generatingRun',
    frame: 'feed',
    render: (p) => <RunStatus startedAt={p.startedAt} inputGrowth={p.inputGrowth} />,
  },

  // Блок «изменённые файлы» последнего ответа: свёрнут по умолчанию, снимается раскрытым —
  // кнопки отката видны только у строк.
  {
    id: 'fileChangeBlock.js#lastAnswer',
    frame: 'feed',
    render: (p) => <FileChangeBlock {...p} />,
    steps: [{ click: '.change-block-summary' }],
  },

  // Плашка сжатия — по состоянию экономии на кейс. Рамка `feed`: плашка живёт разделителем
  // в ленте и меряется её шириной.
  ...['measured', 'estimated', 'unmeasured'].map((name) => ({
    id: `compactNotice.js#${name}`,
    frame: 'feed',
    render: (p) => <CompactNotice {...p} />,
  })),

  // Нижняя панель композера — по состоянию занятости чата на кейс. Рамка `feed`:
  // панель живёт в колонке ленты, и ряд селекторов меряется её шириной.
  ...['idleComposer', 'generatingComposer', 'compactingComposer', 'projectGoneComposer'].map((name) => ({
    id: `composerToolbar.js#${name}`,
    frame: 'feed',
    render: (p) => <ComposerToolbar {...p} onAttach={noop} onSend={noop} onStop={noop} />,
  })),

  // Селектор рассуждений — четвёртый в ряду, со списком открытым вверх: проверяет, что ряд
  // не переносится и что подписи уровней (словарь, конфиг, «по умолчанию») читаются. Рамка
  // `composer`: списку над полем нужно то же место, что в приложении даёт лента.
  {
    id: 'composerToolbar.js#reasoningComposer',
    frame: 'composer',
    render: (p) => <ComposerToolbar {...p} onAttach={noop} onSend={noop} onStop={noop} />,
    steps: [{ click: 'button[aria-label="Рассуждения"]' }, { unhover: true }],
  },

  // Композер в режиме команды и без него. Рамка `feed`: поле ввода живёт в
  // колонке ленты и меряется её шириной.
  ...['command', 'question', 'commandBlocked', 'foreignChips'].map((name) => ({
    id: `composerCommand.js#${name}`,
    frame: 'feed',
    render: (p) => <MessageInput {...p} onSend={noop} onStop={noop} onAttach={noop} />,
  })),

  // Список со слэша. Рамка `composer`: список открывается вверх, и над полем ему
  // нужно то же место, что в приложении даёт лента.
  ...['slashMenu', 'slashMenuBlocked', 'slashMenuFiltered'].map((name) => ({
    id: `composerCommand.js#${name}`,
    frame: 'composer',
    render: (p) => <MessageInput {...p} onSend={noop} onStop={noop} onAttach={noop} />,
  })),

  // Тот же список в узкой колонке: описание пункта перестаёт помещаться, и видно,
  // с какого конца оно режется.
  {
    id: 'composerCommand.js#slashMenuNarrow',
    frame: 'composerNarrow',
    render: (p) => <MessageInput {...p} onSend={noop} onStop={noop} onAttach={noop} />,
  },

  // Детали вызова инструмента — по виду результата на кейс (см. cases.yaml,
  // tool-call-detail-*).
  // Окно выше стандартного там, где результат длиннее модалки: тело модалки
  // 85vh, и на 900px хвост списка правок остаётся за нижней кромкой.
  ...[
    ['fileContentCall'],
    ['documentCall'],
    ['attachmentsCall'],
    ['mcpCall'],
    ['editFileCall'],
    ['uncommittedChangesCall', [1440, 1100]],
    ['commitDiffCall'],
    // Единственный инструмент со строкой цены: он сам ходит в модель (см. фикстуру).
    ['searchCodebaseCall'],
    ['searchDocumentsCall'],
    ['attachmentListCall'],
    ['dateTimeCall'],
    ['documentOutlineCall'],
    ['fileOutlineCall'],
    // Четвёртый файл (вне git) добавляет блок, который в 900 не помещается.
    ['grepCall', [1440, 1000]],
    // Сетка ханков: столбцы хеша, автора и даты при длинном описании и строке без коммита.
    ['blameCall'],
    // Новый вид: коммит-ответ, «стало»/«было» с подсветкой запроса и путь строки,
    // самая старая версия — под старым путём и с длинным описанием.
    ['originCall'],
    ['docMutationCall'],
    ['scriptRunCall', [1440, 1350]],
    ['scriptFailedCall'],
    // Кросс-проектные вызовы: те же три ответа, но из другого репозитория.
    ['fileContentForeignCall'],
    ['grepForeignCall', [1440, 1000]],
    ['scriptRunForeignCall', [1440, 1350]],
  ].map(toolCallCase),
  // Единственный вызов с двумя версиями ответа: переключатель «Полный ответ | Что видела
  // модель» и пометки урезанной версии (счётчик «5 из 12», resultLimit над значением)
  // есть только здесь. Снимок — в версии для модели, секция файлов раскрыта.
  {
    ...toolCallCase(['scriptRunTrimmedCall', [1440, 1100]]),
    id: 'toolCallDetail.js#scriptRunTrimmedCall@model',
    steps: [
      { click: '.segment-switch button:has-text("Что видела модель")' },
      // Секция файлов — последняя в виде скрипта (правок у прогона нет).
      { click: '.tool-script > section.tool-script__panel:last-of-type > .tool-script__panel-head' },
      { unhover: true },
    ],
  },

  // Плашки вызовов под ответом. Рамка `feed`: ширина ленты решает, что в плашке
  // поместится, а модалка деталей уходит порталом поверх неё — как в чате.
  ...[
    // Ответ дошёл до первого вызова: одиночная плашка, деталей никто не открывал.
    ['', undefined],
    // По плашке кликнули, и ровно тогда модель позвала тот же инструмент снова.
    ['@detail', [{ click: '.tool-call-item' }]],
    // Детали закрыли: группа осталась развёрнутой, кликнутая плашка на виду.
    ['@expanded', [{ click: '.tool-call-item' }, { click: '.tool-call-detail__header .icon-btn' }]],
  ].map(([variant, steps]) => ({
    id: `toolCallNotifications.js#editFileTwice${variant}`,
    frame: 'feed',
    steps,
    api: (p) => ({ '/api/chats/': p.detail }),
    render: (p) => <LiveToolCalls calls={p.calls} next={p.next} />,
  })),

  // Исходы вызова рядом: успех, провал и несохранённый исход (см. cases.yaml,
  // tool-call-outcomes). Рамка `feed` — плашки живут в колонке ленты.
  {
    id: 'toolCallNotifications.js#callOutcomes',
    frame: 'feed',
    render: (p) => <ToolCallNotifications toolCalls={p} conversationId="1" />,
  },
  {
    // Наводка на плашке. Кейс осмыслен ровно на этой фикстуре: у плашек здесь
    // свои цвета исхода, и видно, что наводка ложится поверх них, а не
    // подменяет их. Наведено на среднюю — соседние рядом для сравнения.
    id: 'toolCallNotifications.js#callOutcomes@hover',
    frame: 'feed',
    steps: [{ hover: '.tool-call-item:nth-child(2)' }],
    render: (p) => <ToolCallNotifications toolCalls={p} conversationId="1" />,
  },

  // Два ряда подряд из одних вызовов — лента целиком, а не блок плашек: кейс про
  // границу между ними и про длину списка (см. cases.yaml, chat-tool-calls-one-feed).
  {
    id: 'toolCallNotifications.js#toolCallSegments',
    frame: 'center',
    render: (p) => <MessageList conversationId="chat-1" messages={p} />,
  },

  // ── База знаний ──
  {
    id: 'detailHeader.js#documentInFolder',
    frame: 'center',
    render: (p) => <DetailHeader {...p} onNavigate={noop} onRename={noop} onDelete={noop} />,
  },
  {
    id: 'detailHeader.js#documentDeepPath',
    frame: 'center',
    // Кейс ровно про тесноту: на 1440px этот путь помещается целиком, и ни «…»,
    // ни спора крошек с именем узла за ширину не видно.
    viewport: [1150, 700],
    render: (p) => <DetailHeader {...p} onNavigate={noop} onRename={noop} onDelete={noop} />,
  },
  {
    id: 'detailHeader.js#documentInFolder@rename',
    frame: 'center',
    steps: [{ click: '.detail-header__title' }],
    render: (p) => <DetailHeader {...p} onNavigate={noop} onRename={noop} onDelete={noop} />,
  },
  // Проекты — не для экрана: за ними идёт подсказка ссылки на файл внутри
  // документа (DocLinkTooltip), и без ответа кейс писал бы 404 в консоль.
  {
    id: 'detailPanel.js#documentWithContent',
    frame: 'center',
    api: { '/api/chats/projects': projects.singleDefaultProject },
    render: (p) => (
      <DocumentDetail
        node={p.node}
        path={p.path}
        contentDraft={p.node.description}
        setContentDraft={noop}
        onUpdate={noop}
        onDelete={noop}
        onNavigate={noop}
        onRename={noop}
        onExpandContent={noop}
        onHistory={noop}
      />
    ),
  },
  {
    id: 'detailPanel.js#documentWithContent@sidebar',
    frame: 'right',
    render: (p) => <DetailTabs node={p.node} activeKey={DOC_TAB.SUMMARY} />,
  },
  {
    id: 'detailPanel.js#documentWithSummary@sidebar',
    frame: 'right',
    render: (p) => <DetailTabs node={p.node} activeKey={DOC_TAB.SUMMARY} />,
  },
  // Состав папки, который не влез на страницу: ради листалки под таблицей.
  {
    id: 'detailPanel.js#folderWithManyChildren@sidebar',
    frame: 'right',
    render: (p) => <DetailTabs node={p.node} folderChildren={p.children} activeKey={DOC_TAB.CONTENTS} />,
  },
  {
    id: 'detailPanel.js#folderWithChildren@sidebar',
    frame: 'right',
    render: (p) => <DetailTabs node={p.node} folderChildren={p.children} activeKey={DOC_TAB.CONTENTS} />,
  },

  // ── Файлы ──
  {
    id: 'filesBreadcrumb.js#deepJavaPath',
    frame: 'center',
    // Кейс ровно про то, что делает теснота: на 1440px этот путь влезает целиком
    // и ни «…», ни прокрутки к концу не показывает.
    viewport: [1150, 900],
    render: (p) => <Breadcrumb path={p} onNavigate={noop} />,
  },
  {
    id: 'filesBreadcrumb.js#missingPath',
    frame: 'center',
    render: (p) => <Breadcrumb path={p} onNavigate={noop} />,
  },
  {
    id: 'gitMenu.js#branchMenuLongNames',
    frame: 'left',
    steps: [{ click: '.git-menu .icon-btn' }],
    render: (p) => <GitBranchBar {...p} />,
  },

  // ── Поиск ──
  { id: 'searchResults.js#scopePanel', frame: 'leftBody', render: (p) => <SearchSidebar {...p} /> },
  // Без тёмного двойника: те же карточки, что в resultCards@expanded, чья тёмная
  // тема показывает и свёрнутые строки, и все остальные; отличается только кнопка «ещё N».
  // Кадр выше экрана: четыре формы карточек подряд в 900px не помещаются, и
  // обрезанная снизу карточка чата не попала бы в эталон вовсе.
  {
    id: 'searchResults.js#resultCards',
    frame: 'center',
    dark: false,
    viewport: [1440, 1250],
    render: (p) => <ResultCards {...p} />,
  },
  // «Ещё N» раскрыто: строки сверх пятой видно только так, а свернувшая их
  // карточка — то, как выдача выглядит по умолчанию.
  {
    id: 'searchResults.js#resultCards@expanded',
    frame: 'center',
    viewport: [1440, 1350],
    steps: [{ click: '.search-group__more' }],
    render: (p) => <ResultCards {...p} />,
  },
  { id: 'searchResults.js#emptyAndRefusal', frame: 'center', render: (p) => <EmptyStates {...p} /> },
  // «Когда появилось» открыто у второй строки и раскрыт путь строки: панель под строкой
  // и её ссылки есть только здесь, ответ бэкенда заявлен маршрутом.
  {
    id: 'searchResults.js#lineOriginCard',
    frame: 'center',
    api: (p) => ({ '/api/git/files/origin': p.origin }),
    steps: [
      { click: '.search-group__row:nth-child(2) .search-line__origin' },
      { click: '.search-origin__toggle' },
      { unhover: true },
    ],
    render: (p) => (
      <div className="search-results">
        <div className="search-results__list">
          <FileResults result={p.files.data} query={p.query} regex={false} rev="" project="" onOpenFile={noop} />
        </div>
      </div>
    ),
  },

  // Переход к найденному: файл открыт из единого поиска, запрос стоит в адресе.
  // Проверяемое — что бар подставлен и центр промотан к первому совпадению без
  // единого шага: `steps` тут нет намеренно.
  {
    id: 'fileFind.js#openedFromSearch',
    frame: 'center',
    render: (p) => (
      <FileContent
        content={{ type: 'file', path: p.path, file: p.file }}
        path={p.path}
        loading={false}
        onNavigate={noop}
        find={fileFind.query}
        onFindChange={noop}
      />
    ),
  },

  // Колонка blame рядом со строками, выделенными адресом: ширина колонки и
  // многоточие длинного описания, дата столбиком, растянутая ячейка ханка, и что
  // подсветка `?lines=` ложится на номер и текст, но не на подпись ханка.
  {
    id: 'fileBlame.js#blameColumn',
    frame: 'center',
    api: (p) => ({ '/api/git/files/blame': p.blame }),
    render: (p) => (
      <FileContent
        content={{ type: 'file', path: p.path, file: p.file }}
        path={p.path}
        loading={false}
        onNavigate={noop}
        blame
        onToggleBlame={noop}
        lines={fileBlame.lines}
      />
    ),
  },

  // Документ открыт из поиска по разделу: бар подставлен, активно первое
  // совпадение в названном разделе, а не в документе — без шагов.
  {
    id: 'docFind.js#openedFromSearch',
    frame: 'center',
    render: (p) => (
      <DocumentDetail
        node={p.node}
        path={p.path}
        contentDraft={p.node.description}
        setContentDraft={noop}
        onUpdate={noop}
        onDelete={noop}
        onNavigate={noop}
        onRename={noop}
        find={docFind.query}
        section={docFind.section}
        onFindChange={noop}
      />
    ),
  },

  // ── Общее: правая панель и модалки ──
  { id: 'infoList.js#chatRows', frame: 'panel', render: (p) => <InfoList rows={p} /> },
  { id: 'infoList.js#chatRowsProjectGone', frame: 'panel', render: (p) => <InfoList rows={p} /> },
  { id: 'infoList.js#fileRows', frame: 'panel', render: (p) => <InfoList rows={p} /> },
  {
    // «Скопировано» держится COPY_DONE_MS и гаснет само, поэтому снимать его
    // надо сразу после клика — снимок успевает: между шагами и кадром ждут
    // 200мс. Строка выбрана по номеру, а не по подписи: подписи переводятся.
    id: 'infoList.js#fileRows@copied',
    frame: 'panel',
    steps: [{ click: '.info-list__list > :nth-child(7) .info-list__copy-btn' }, { unhover: true }],
    render: (p) => <InfoList rows={p} />,
  },
  // Find-бар модалки: открывается только с клавиатуры, и счётчик появляется
  // лишь на набранном запросе — отсюда шаги. Текст под оверлеем в кадр не
  // попадает: доказательство «ищет по диалогу, а не по странице» остаётся за
  // прогоном по живому приложению.
  {
    id: 'modalFind.js#dialogContent',
    frame: 'bare',
    api: (p) => ({ '/api/attachments/': p.body }),
    steps: [{ press: 'Control+f' }, { type: modalFind.query }],
    render: (p) => <AttachmentModal attachment={{ id: 1, fileName: p.title }} mode="content" onClose={noop} />,
  },

  // ── Настройки ──
  // Без тёмного двойника: строки, пояснения и пилюли «Моделей» — общие ConfigBoolRow,
  // .config-note и .config-badge, их тёмную тему держат @tools и @scripts.
  {
    id: 'aiConfig.js#defaultAiConfig',
    frame: 'center',
    dark: false,
    viewport: [1440, 1560],
    api: (p) => ({ '/api/settings/ai-config': p }),
    render: () => <ModelsSettings />,
  },
  {
    id: 'aiConfig.js#defaultAiConfig@search',
    frame: 'center',
    api: (p) => ({ '/api/settings/ai-config': p }),
    render: () => <SearchSettings />,
  },
  {
    id: 'aiConfig.js#defaultAiConfig@tools',
    frame: 'center',
    viewport: [1440, 1160],
    api: (p) => ({ '/api/settings/ai-config': p, '/api/settings/tools': toolCatalog.builtinTools }),
    render: () => <ToolsSettings />,
  },
  // Стенд сохранённых скриптов ходит за манифестом сам, всегда — и с выключенной
  // песочницей тоже: ответ нужен ему, чтобы сказать, из чего выбирать было бы.
  {
    id: 'aiConfig.js#defaultAiConfig@scripts',
    frame: 'center',
    viewport: [1440, 1660],
    api: (p) => ({ '/api/settings/ai-config': p, '/api/settings/script/saved': aiConfig.savedScripts }),
    render: () => <ScriptsSettings />,
  },
  {
    id: 'aiConfig.js#editEnabledButReadOnlyTree@tools',
    frame: 'center',
    viewport: [1440, 1210],
    api: (p) => ({ '/api/settings/ai-config': p, '/api/settings/tools': toolCatalog.builtinTools }),
    render: () => <ToolsSettings />,
  },
  {
    id: 'aiConfig.js#mcpEnabledButToolCallbacksOff@tools',
    frame: 'center',
    viewport: [1440, 1090],
    api: (p) => ({ '/api/settings/ai-config': p, '/api/settings/tools': toolCatalog.builtinTools }),
    render: () => <ToolsSettings />,
  },
  // Без тёмного двойника — по той же причине, что и у aiConfig.js#defaultAiConfig.
  {
    id: 'aiConfig.js#strongAndWeakModels',
    frame: 'center',
    dark: false,
    viewport: [1440, 1760],
    api: (p) => ({ '/api/settings/ai-config': p }),
    render: () => <ModelsSettings />,
  },
  // Единственный кейс, где видно обе нижние секции группы разом: стенд сохранённых
  // скриптов и расписание развёртки (оно рисуется только при script.schedules > 0).
  // Скрипт в стенде не выбран — выбор в родном `<select>` не снимается: его список
  // рисует система, а не страница.
  {
    id: 'aiConfig.js#scriptEnabled@scripts',
    frame: 'center',
    viewport: [1440, 1800],
    api: (p) => ({
      '/api/settings/ai-config': p,
      '/api/settings/script/saved': aiConfig.savedScripts,
      '/api/settings/script/schedules': aiConfig.scriptSchedules,
    }),
    render: () => <ScriptsSettings />,
  },
  {
    id: 'toolCatalog.js#builtinTools',
    frame: 'settings',
    api: (p) => ({ '/api/settings/tools': p }),
    render: () => <ToolCatalog />,
  },
  // Инструмент внешнего MCP-сервера показывается только выбранным — до выбора в
  // карточке стоит первый пункт списка, а пилюля MCP и есть то, ради чего кейс.
  {
    id: 'toolCatalog.js#withMcpTool',
    frame: 'settings',
    api: (p) => ({ '/api/settings/tools': p }),
    steps: [{ click: '.lb-select__trigger' }, { click: '.lb-select__option-label:has-text("fetch_pages")' }],
    render: () => <ToolCatalog />,
  },
  // Тот же инструмент, пока его сервер недоступен: из каталога он не исчезает
  // (иначе рвался бы кэш промпта), и весь кейс — про бейдж рядом с пилюлей MCP.
  {
    id: 'toolCatalog.js#withUnavailableMcpTool',
    frame: 'settings',
    api: (p) => ({ '/api/settings/tools': p }),
    steps: [{ click: '.lb-select__trigger' }, { click: '.lb-select__option-label:has-text("fetch_pages")' }],
    render: () => <ToolCatalog />,
  },

  // ── Администрирование ──
  {
    id: 'systemInfo.js#h2SystemInfo',
    frame: 'center',
    // Высота подобрана под всю карточку целиком: снимок обязан доходить до примечания
    // под «Доступом» — ради него кейс и заведён. Появилась секция «Сборка» — выросла и она.
    viewport: [1440, 1300],
    api: (p) => ({ '/api/admin/system': p }),
    render: () => <SystemInfo />,
  },
  {
    id: 'systemInfo.js#h2SystemInfo@index',
    frame: 'center',
    api: (p) => ({ '/api/admin/system': p }),
    render: () => <IndexOperations />,
  },
  {
    id: 'operationRow.js#reindexOperation',
    frame: 'settings',
    render: (p) => <OperationStates props={p} icon={<IconRefresh />} />,
  },
  {
    id: 'operationRow.js#exportOperation',
    frame: 'settings',
    render: (p) => <OperationStates props={p} icon={<IconUpload size={14} />} />,
  },
  // Список различий: смешанный список плюс удалённый с диска узел — единственный
  // статус, который может что-то стереть; в живом прогоне он не наблюдался,
  // поэтому и рисуется только здесь. `showUnchanged` выключен, как после
  // сравнения, — совпавшие записи прячутся, и в шапке остаётся счётчик скрытых.
  // Отдельного снимка одного смешанного списка нет: он целиком входит в этот.
  {
    id: 'syncDiff.js#missingEntry',
    frame: 'settings',
    render: (p) => (
      <SyncDiffList
        entries={[...syncDiff.mixedDiffEntries, p]}
        selected={new Set()}
        onToggle={noop}
        showUnchanged={false}
        onShowUnchanged={noop}
      />
    ),
  },
  { id: 'syncDiff.js#importLog', frame: 'settings', render: (p) => <SyncLog log={p} running={false} /> },
];

// Тёмный двойник каждого светлого кейса: тот же компонент, та же фикстура, те же
// шаги — меняется только тема. Пара снимков расходится ровно на её вклад, а не на
// разницу сценариев, и `<кейс>-dark.png` рядом с `<кейс>.png` читается как «вот
// то же самое в тёмной».
//
// Двойник заводится всем экранам по умолчанию, а не избранным: список «где тёмная
// тема важна» ветшает молча — новый экран в него просто не попадает, и никто об
// этом не узнает. Платим вдвое большим набором эталонов и вдвое более долгим
// прогоном. Взамен покрыто то, чего не видит styles/tokens.test.js: тот ловит
// роль, забытую в одной из тем, но не то, как выбранные оттенки ложатся друг на
// друга — светлый текст на бледной заливке проходит любой тест на роли и не читается.
//
// `dark: false` в записи снимает двойник с одного кейса — когда тёмная тема в нём
// ничего не добавляет к тому, что уже снято у соседей. Список исключений, а не
// включений: новый экран по-прежнему попадает в тёмную тему сам. Рядом с флагом —
// комментарий, какой кейс уже держит тёмную тему этих элементов.
const REGISTRY = [
  ...LIGHT,
  ...LIGHT.filter((entry) => entry.dark !== false).map(({ dark: _drop, ...entry }) => ({
    ...entry,
    id: `${entry.id}@dark`,
    theme: 'dark',
  })),
];

const MODULES = {
  'aiConfig.js': aiConfig,
  'chatHeader.js': chatHeader,
  'deleteConfirmation.js': deleteConfirmation,
  'chatFailedAnswer.js': chatFailedAnswer,
  'chatUnansweredQueued.js': chatUnansweredQueued,
  'chatInterruptedRun.js': chatInterruptedRun,
  'chatFind.js': chatFind,
  'chatCodeBlocks.js': chatCodeBlocks,
  'chatCommandMessage.js': chatCommandMessage,
  'chatRepo.js': chatRepo,
  'detailHeader.js': detailHeader,
  'detailPanel.js': detailPanel,
  'fileChangeBlock.js': fileChangeBlock,
  'filesBreadcrumb.js': filesBreadcrumb,
  'gitMenu.js': gitMenu,
  'headerMenu.js': headerMenu,
  'chatUsage.js': chatUsage,
  'infoList.js': infoList,
  'docFind.js': docFind,
  'fileBlame.js': fileBlame,
  'fileFind.js': fileFind,
  'modalFind.js': modalFind,
  'operationRow.js': operationRow,
  'composerCommand.js': composerCommand,
  'composerToolbar.js': composerToolbar,
  'addModal.js': addModal,
  'markdownEditor.js': markdownEditor,
  'phraseFill.js': phraseFill,
  'phrases.js': phrases,
  'compactNotice.js': compactNotice,
  'runStatus.js': runStatus,
  'searchResults.js': searchResults,
  'syncDiff.js': syncDiff,
  'systemInfo.js': systemInfo,
  'toolCallDetail.js': toolCallDetail,
  'commitDetail.js': commitDetail,
  'toolCallNotifications.js': toolCallNotifications,
  'toolCatalog.js': toolCatalog,
};

/** Все кейсы стенда с уже разрешёнными пропсами. Незнакомый экспорт — ошибка сборки кейса. */
export const cases = REGISTRY.map((entry) => {
  const [module, ref] = entry.id.split('#');
  const props = MODULES[module]?.[ref.split('@')[0]];
  const api = props && typeof entry.api === 'function' ? entry.api(props) : entry.api;
  return { ...entry, props, api, missing: !props };
});

export const findCase = (id) => cases.find((c) => c.id === id);
