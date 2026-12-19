import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { vi } from 'vitest';
import chatApi from '@/api/chatApi';
import DeleteConfirmation from './DeleteConfirmation';

vi.mock('@/api/chatApi', () => ({ default: { decideDeletion: vi.fn() } }));
vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key, params) => (params ? params.title + ' ' + params.id : key) }),
}));

test.each([true, false])('sends the decision once for the displayed target (%s)', async (allow) => {
  chatApi.decideDeletion.mockReset().mockResolvedValue(null);
  const question = { title: 'Target', id: '42', token: 'token', runId: 'run' };
  render(<DeleteConfirmation chatId="chat" question={question} />);
  expect(screen.getByText('Target 42')).toBeTruthy();
  const button = screen.getByRole('button', { name: allow ? 'deletion.allow' : 'deletion.deny' });
  fireEvent.click(button);
  fireEvent.click(button);
  expect(chatApi.decideDeletion).toHaveBeenCalledExactlyOnceWith('chat', 'run', 'token', allow);
  await waitFor(() => expect(screen.queryByText('Target 42')).toBeNull());
});
