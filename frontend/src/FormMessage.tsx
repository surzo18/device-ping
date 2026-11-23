export type Submission =
  | { state: 'idle' | 'sending' | 'success' }
  | { state: 'error'; message: string };

export function FormMessage({ submission }: { submission: Submission }) {
  return (
    <>
      <p role="status" className={submission.state === 'success' ? 'message success' : 'visually-hidden'}>
        {submission.state === 'sending' && 'Sending the ping.'}
        {submission.state === 'success' && 'Data sent successfully'}
      </p>
      {submission.state === 'error' && (
        <p role="alert" className="message error">{submission.message}</p>
      )}
    </>
  );
}
