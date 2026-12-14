import { ImageResponse } from 'next/og'

export const alt = 'DesignIndex — The curated toolbox for designers'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          padding: '80px',
          backgroundColor: '#0a0a0a',
          color: '#ededed',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', fontSize: '32px', fontWeight: 600 }}>
          <div
            style={{
              width: '40px',
              height: '40px',
              borderRadius: '10px',
              backgroundColor: '#ededed',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <div
              style={{
                width: '16px',
                height: '16px',
                borderRadius: '3px',
                backgroundColor: '#0a0a0a',
                transform: 'rotate(45deg)',
              }}
            />
          </div>
          DesignIndex
        </div>
        <div style={{ marginTop: '48px', fontSize: '72px', fontWeight: 600, lineHeight: 1.05, letterSpacing: '-2px' }}>
          Every tool a designer needs, in one index.
        </div>
        <div style={{ marginTop: '32px', fontSize: '30px', color: '#a1a1a1' }}>
          1,355 tools · 28 categories · curated by hand
        </div>
      </div>
    ),
    size,
  )
}
