import { preview } from '../../demo';

export type Submission =
  | { state: 'idle' | 'sending' }
  | { state: 'success'; uuid: string }
  | { state: 'error'; message: string };

export function FormMessage({ submission }: { submission: Submission }) {
  if (import.meta.env.MODE === 'demo' && submission.state === 'success') {
    const { name, history } = preview(submission.uuid);
    return (
      <div role="status" className="message success">
        <strong>{name} · {history[0]}% saved in this tab</strong>
        <p>Latest first · {history.map(level => level + '%').join(' → ')}</p>
      </div>
    );
  }
  return (
    <>
      <div className={submission.state === 'success' ? 'message success' : 'visually-hidden'}>
        <p role="status">
          {submission.state === 'sending' && 'Sending the ping.'}
          {submission.state === 'success' && 'Data sent successfully'}
        </p>
        {submission.state === 'success' && (
          <a
            href={`/api/devices/${encodeURIComponent(submission.uuid)}`}
            target="_blank" rel="noopener noreferrer" aria-description="Opens in a new tab"
          >
            View saved device
          </a>
        )}
      </div>
      {submission.state === 'error' && (
        <p role="alert" className="message error">{submission.message}</p>
      )}
    </>
  );
}
