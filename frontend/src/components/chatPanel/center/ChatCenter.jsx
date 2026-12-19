import DeleteConfirmation from './DeleteConfirmation';
import { useMemo, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { UPLOAD_ACCEPT } from '@/constants/uploadAccept';
import ChatHeader from './ChatHeader';
import FindBar from '@/components/common/search/FindBar';
import MessageList from '../messages/MessageList';
import { runInputGrowth } from '../messages/tokenUsage';
import MessageInput from '../composer/MessageInput';

/**
 * Центральная колонка чата: шапка, find-бар, лента сообщений и композер.
 *
 * Состояния здесь нет — всё приходит пропами из ChatWindow, который и владеет
 * чатами. Исключение — ref скрытого файлового input: он существует только чтобы
 * скрепка в композере открыла системный диалог, и наверх ему не за чем.
 *
 * @param {object} p
 * @param {object} p.usage   токены чата (useChatUsage) — счётчику в шапке нужен только `current`
 * @param {object} p.search  результат useInChatSearch плюс `inputRef` и `canSearch`
 * @param {object} p.model   { config, options, selected, onChange } для селектора модели
 * @param {object} p.mode    { options, selected, onChange } для селектора режима
 * @param {object} p.reasoning { levels, selected, onChange } для селектора рассуждений
 * @param {object} p.project { options, defaultId, selected, inLinks, missing, onChange } для селектора проекта
 */
const ChatCenter = ({
  chat,
  chatId,
  messages,
  loadingMessages,
  isStreaming,
  isComposerBusy,
  isOperation,
  isChatEmpty,
  isActive,
  usage,
  search,
  staged,
  initialText,
  composerDraftSignal,
  model,
  mode,
  reasoning,
  project,
  onRename,
  onDelete,
  onNavigateToDoc,
  onLoadOlder,
  onRetry,
  onSend,
  onStop,
  onAttachFile,
  onUnstage,
  onTextChange,
}) => {
  const { t } = useTranslation('chat');
  const fileInputRef = useRef(null);

  // Чат недоступен: битая ссылка (notFound) либо отказ сервера при загрузке.
  // В обоих случаях ленты нет, а вместо композера — пояснение, почему нельзя писать.
  const unavailable = !!(chat?.notFound || chat?.loadError);

  // Строка над полем ввода на время занятости — и у генерации, и у сжатия: ждать приходится
  // одинаково, а сжатие ещё и дольше. Прироста input у операции при этом нет: он считается по
  // живым замерам прогона, а раунд сжатия — одно обращение, которое меряется только по концу.
  // Остаётся таймер, и это ровно то, чего плашке «сжимаю…» не хватало.
  const runId = chat?.runId;
  const runStartedAt = chat?.runStartedAt;
  const run = useMemo(
    () =>
      isStreaming
        ? {
            startedAt: runStartedAt ?? null,
            inputGrowth: isOperation ? null : runInputGrowth(messages, runId),
          }
        : null,
    [isStreaming, isOperation, runStartedAt, runId, messages],
  );

  return (
    <>
      {chat && (
        <ChatHeader
          chat={chat}
          contextUsage={usage?.current ?? null}
          canSearch={search.canSearch}
          searchOpen={search.open}
          onToggleSearch={() => (search.open ? search.close() : search.openBar())}
          onRename={onRename}
          onDelete={onDelete}
        />
      )}

      {search.open && search.canSearch && (
        <FindBar
          className="find-bar--chat"
          placeholder={t('inChatSearch.placeholder')}
          inputRef={search.inputRef}
          query={search.query}
          onQueryChange={search.setQuery}
          total={search.total}
          activeIndex={search.activeIndex}
          loading={search.loading}
          onCommit={search.commitQuery}
          onPrev={search.goPrev}
          onNext={search.goNext}
          onClose={search.close}
        />
      )}

      {loadingMessages ? (
        <div className="loading-messages">{t('window.loadingMessages')}</div>
      ) : unavailable ? (
        <div className="chat-unavailable">
          <span className="chat-unavailable__icon">{chat?.notFound ? '🔍' : '⚠️'}</span>
          <span>{chat?.notFound ? t('window.notFoundTitle') : t('window.loadErrorTitle')}</span>
          <span className="chat-unavailable__desc">
            {chat?.notFound ? t('window.notFoundDesc') : t('window.loadErrorDesc', { status: chat?.loadError })}
          </span>
        </div>
      ) : (
        <MessageList
          key={chatId}
          conversationId={chatId}
          project={project?.inLinks}
          projectOptions={project?.options}
          // Подписи моделей под ответами — тот же список, что и в селекторе.
          modelOptions={model?.options}
          messages={messages}
          onNavigateToDoc={onNavigateToDoc}
          onLoadMore={onLoadOlder}
          onRetry={onRetry}
          hasMore={!!chat?.hasMore}
          canLoadMore={!isStreaming}
          isStreaming={isStreaming}
          activeSearchMid={search.activeMatchMid}
          searchQuery={search.open ? search.query.trim() : ''}
        />
      )}

      <input
        ref={fileInputRef}
        type="file"
        hidden
        accept={UPLOAD_ACCEPT}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onAttachFile(file);
          e.target.value = '';
        }}
      />
      {chat?.runId && chat.deletion?.runId === chat.runId && (
        <DeleteConfirmation key={chat.deletion.token} chatId={chatId} question={chat.deletion} />
      )}
      {unavailable ? (
        <div className="message-input-wrapper message-input-wrapper--disabled">
          <span className="message-input-disabled-note">
            {chat?.notFound ? t('window.notFoundInputNote') : t('window.loadErrorInputNote')}
          </span>
        </div>
      ) : (
        <MessageInput
          onSend={onSend}
          onStop={onStop}
          busy={isComposerBusy}
          generating={isStreaming}
          stoppable={!!runId && !isOperation}
          onAttach={() => fileInputRef.current?.click()}
          staged={staged}
          onUnstage={onUnstage}
          isEmpty={isChatEmpty}
          loadingMessages={loadingMessages}
          draftSignal={composerDraftSignal}
          active={isActive}
          chatId={chatId}
          initialText={initialText}
          onTextChange={onTextChange}
          model={model}
          mode={mode}
          reasoning={reasoning}
          project={project}
          run={run}
        />
      )}
    </>
  );
};

export default ChatCenter;
