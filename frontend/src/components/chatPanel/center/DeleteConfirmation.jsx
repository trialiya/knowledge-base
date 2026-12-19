import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import chatApi from '@/api/chatApi';
import './DeleteConfirmation.css';

export default function DeleteConfirmation({ chatId, question }) {
  const { t } = useTranslation('chat');
  const [state, setState] = useState('ready');
  const { token, runId, title, id } = question;
  const decide = async (allow) => {
    setState('sending');
    try {
      await chatApi.decideDeletion(chatId, runId, token, allow);
      setState('done');
    } catch (e) {
      setState(e.status === 409 ? 'closed' : 'error');
    }
  };
  if (state === 'done') return null;
  if (state === 'closed') return <p role="status">{t('deletion.closed')}</p>;
  return (
    <section className="delete-confirmation" aria-live="polite">
      <strong>{t('deletion.question', { title, id })}</strong>
      <div>{t('deletion.warning')}</div>
      {state === 'error' && <div role="alert">{t('deletion.error')}</div>}
      <div className="delete-confirmation__actions">
        <button type="button" className="btn btn--sm" disabled={state === 'sending'} onClick={() => decide(false)}>
          {t('deletion.deny')}
        </button>
        <button
          type="button"
          className="btn btn--sm btn--danger"
          disabled={state === 'sending'}
          onClick={() => decide(true)}
        >
          {t('deletion.allow')}
        </button>
      </div>
    </section>
  );
}
