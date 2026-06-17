import { Button, Result } from 'antd'

interface Props {
  error: string
  onRetry?: () => void
}

function describe(error: string): { title: string; subTitle: string } {
  const lower = error.toLowerCase()
  if (lower.includes('missing studio_sid') || lower.includes('access_token')) {
    return {
      title: 'Invalid link',
      subTitle: 'This page is missing the required parameters. Please open a complete link.',
    }
  }
  if (lower.includes('401') || lower.includes('403')) {
    return {
      title: 'Access denied',
      subTitle: 'This link has expired or you do not have access. Please request a new link.',
    }
  }
  if (lower.includes('failed to fetch') || lower.includes('network')) {
    return {
      title: 'Network error',
      subTitle: 'Cannot reach the server. Please check your connection and try again.',
    }
  }
  return {
    title: 'Unable to load',
    subTitle: 'Something went wrong while loading this page. Please try again.',
  }
}

export function ErrorScreen({ error, onRetry }: Props) {
  const { title, subTitle } = describe(error)
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        background: 'rgba(255,255,255,0.96)',
        zIndex: 100,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Result
        status="warning"
        title={title}
        subTitle={subTitle}
        extra={
          <>
            {onRetry ? (
              <Button type="primary" onClick={onRetry}>
                Retry
              </Button>
            ) : null}
            {/* <details
              style={{
                marginTop: 16,
                fontSize: 12,
                color: '#999',
                textAlign: 'left',
                maxWidth: 480,
              }}
            >
              <summary style={{ cursor: 'pointer' }}>Show error details</summary>
              <pre style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>{error}</pre>
            </details> */}
          </>
        }
      />
    </div>
  )
}
