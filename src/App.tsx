import { useState, useEffect } from 'react';
import { Routes, Route } from 'react-router-dom';
import './styles/global.css';
import './styles/tokens.css';

function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  useEffect(() => {
    const saved = localStorage.getItem('theme') as 'light' | 'dark' | null;
    if (saved) {
      setTheme(saved);
    } else if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
      setTheme('dark');
    }
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  return (
    <div style={{ minHeight: '100vh' }}>
      <header style={{
        borderBottom: '1px solid var(--color-border)',
        background: 'var(--color-surface)',
        position: 'sticky',
        top: 0,
        zIndex: 'var(--z-sticky)',
      }}>
        <div className="container" style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          height: '64px',
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 'var(--space-3)',
          }}>
            <svg width="32" height="32" viewBox="0 0 32 32" fill="none" style={{ flexShrink: 0 }}>
              <rect width="32" height="32" rx="6" fill="var(--color-base-900)"/>
              <path d="M10 22V10M10 10L6 6M10 10L14 6M22 22V10M22 10L18 6M22 10L26 6" stroke="var(--color-accent)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
              <circle cx="16" cy="16" r="4" fill="var(--color-accent)"/>
            </svg>
            <span style={{
              fontFamily: 'var(--font-display)',
              fontWeight: 'var(--font-bold)',
              fontSize: 'var(--text-xl)',
              color: 'var(--color-text-primary)',
            }}>
              CLUTCH
            </span>
          </div>
          <button
            onClick={() => setTheme(t => t === 'light' ? 'dark' : 'light')}
            style={{
              padding: 'var(--space-2) var(--space-3)',
              borderRadius: 'var(--radius-md)',
              background: 'var(--color-bg-secondary)',
              border: '1px solid var(--color-border)',
              color: 'var(--color-text-primary)',
              fontSize: 'var(--text-sm)',
              cursor: 'pointer',
              transition: 'background var(--transition-fast), border-color var(--transition-fast)',
            }}
            onMouseEnter={(e) => e.currentTarget.style.background = 'var(--color-bg-hover)'}
            onMouseLeave={(e) => e.currentTarget.style.background = 'var(--color-bg-secondary)'}
          >
            {theme === 'light' ? '🌙 Dark' : '☀️ Light'}
          </button>
        </div>
      </header>

      <main className="container" style={{ paddingTop: 'var(--space-10)', paddingBottom: 'var(--space-16)' }}>
        <Routes>
          <Route path="/" element={<TokenPreview />} />
        </Routes>
      </main>

      <footer style={{
        borderTop: '1px solid var(--color-border)',
        background: 'var(--color-surface)',
        padding: 'var(--space-8) 0',
        marginTop: 'var(--space-16)',
      }}>
        <div className="container" style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          color: 'var(--color-text-tertiary)',
          fontSize: 'var(--text-sm)',
        }}>
          <span>CLUTCH — Milestone 0: Foundation</span>
          <span>React + TypeScript + Vite + Supabase</span>
        </div>
      </footer>
    </div>
  );
}

function TokenPreview() {
  return (
    <div>
      {/* Hero */}
      <section style={{ marginBottom: 'var(--space-16)' }}>
        <h1 style={{
          fontSize: 'var(--text-5xl)',
          marginBottom: 'var(--space-4)',
          background: 'linear-gradient(135deg, var(--color-text-primary), var(--color-accent))',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          backgroundClip: 'text',
        }}>
          Design Tokens Preview
        </h1>
        <p style={{
          fontSize: 'var(--text-lg)',
          color: 'var(--color-text-secondary)',
          maxWidth: '600px',
        }}>
          This page demonstrates the CLUTCH design token system. Toggle the theme in the header
          to see light/dark mode. All colors, spacing, typography, and shadows are defined in
          <code>src/styles/tokens.css</code> as CSS custom properties.
        </p>
      </section>

      {/* Color Palette */}
      <section style={{ marginBottom: 'var(--space-16)' }}>
        <h2 style={{ marginBottom: 'var(--space-6)' }}>Color Scale</h2>
        <div style={{ display: 'grid', gap: 'var(--space-6)' }}>
          {[
            { name: 'Base (Slate)', prefix: 'base' },
            { name: 'Accent (Cyan)', prefix: 'accent' },
            { name: 'Success', prefix: 'success' },
            { name: 'Warning', prefix: 'warning' },
            { name: 'Error', prefix: 'error' },
          ].map(({ name, prefix }) => (
            <div key={prefix} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
              <h3 style={{
                fontSize: 'var(--text-sm)',
                fontWeight: 'var(--font-semibold)',
                textTransform: 'uppercase',
                letterSpacing: 'var(--tracking-wide)',
                color: 'var(--color-text-tertiary)',
              }}>{name}</h3>
              <div style={{
                display: 'flex',
                gap: 'var(--space-2)',
                flexWrap: 'wrap',
              }}>
                {['50', '100', '200', '300', '400', '500', '600', '700', '800', '900', '950'].map(step => (
                  <div
                    key={step}
                    style={{
                      width: '48px',
                      height: '48px',
                      borderRadius: 'var(--radius-md)',
                      backgroundColor: `var(--color-${prefix}-${step})`,
                      border: '1px solid var(--color-border)',
                      position: 'relative',
                      display: 'flex',
                      alignItems: 'flex-end',
                      justifyContent: 'center',
                      padding: 'var(--space-1)',
                    }}
                    title={`${prefix}-${step}`}
                  >
                    <span style={{
                      fontSize: 'var(--text-xs)',
                      fontFamily: 'var(--font-mono)',
                      color: parseInt(step) >= 600 ? 'white' : 'var(--color-base-900)',
                      textShadow: parseInt(step) >= 600 ? '0 1px 2px rgba(0,0,0,0.5)' : 'none',
                    }}>
                      {step}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Semantic Colors */}
      <section style={{ marginBottom: 'var(--space-16)' }}>
        <h2 style={{ marginBottom: 'var(--space-6)' }}>Semantic Colors</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 'var(--space-4)' }}>
          {[
            { label: 'Background Primary', value: 'var(--color-bg-primary)', text: 'var(--color-text-primary)' },
            { label: 'Background Secondary', value: 'var(--color-bg-secondary)', text: 'var(--color-text-primary)' },
            { label: 'Background Tertiary', value: 'var(--color-bg-tertiary)', text: 'var(--color-text-primary)' },
            { label: 'Surface', value: 'var(--color-surface)', text: 'var(--color-text-primary)', border: 'var(--color-surface-border)' },
            { label: 'Accent', value: 'var(--color-accent)', text: 'white' },
            { label: 'Accent Subtle', value: 'var(--color-accent-subtle)', text: 'var(--color-accent-text)' },
            { label: 'Success', value: 'var(--color-success-bg)', text: 'var(--color-success-text)', border: 'var(--color-success)' },
            { label: 'Warning', value: 'var(--color-warning-bg)', text: 'var(--color-warning-text)', border: 'var(--color-warning)' },
            { label: 'Error', value: 'var(--color-error-bg)', text: 'var(--color-error-text)', border: 'var(--color-error)' },
          ].map(({ label, value, text, border }) => (
            <div
              key={label}
              style={{
                padding: 'var(--space-4)',
                borderRadius: 'var(--radius-md)',
                backgroundColor: value,
                color: text,
                border: border ? '2px solid ' + border : '1px solid var(--color-border)',
                fontFamily: 'var(--font-mono)',
                fontSize: 'var(--text-sm)',
                display: 'flex',
                flexDirection: 'column',
                gap: 'var(--space-1)',
              }}
            >
              <span style={{ fontFamily: 'var(--font-sans)', fontWeight: 'var(--font-medium)', opacity: 0.8 }}>{label}</span>
              <span style={{ opacity: 0.6 }}>{value}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Typography */}
      <section style={{ marginBottom: 'var(--space-16)' }}>
        <h2 style={{ marginBottom: 'var(--space-6)' }}>Typography</h2>
        <div style={{ display: 'grid', gap: 'var(--space-6)' }}>
          {[
            { tag: 'h1', size: 'var(--text-6xl)', weight: 'var(--font-bold)' },
            { tag: 'h2', size: 'var(--text-4xl)', weight: 'var(--font-bold)' },
            { tag: 'h3', size: 'var(--text-3xl)', weight: 'var(--font-semibold)' },
            { tag: 'h4', size: 'var(--text-2xl)', weight: 'var(--font-semibold)' },
            { tag: 'h5', size: 'var(--text-xl)', weight: 'var(--font-semibold)' },
            { tag: 'h6', size: 'var(--text-lg)', weight: 'var(--font-medium)' },
          ].map(({ tag, size, weight }) => (
            <div key={tag} style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-4)', flexWrap: 'wrap' }}>
              <span style={{
                fontFamily: 'var(--font-display)',
                fontSize: size,
                fontWeight: weight,
                lineHeight: 'var(--leading-tight)',
                letterSpacing: 'var(--tracking-tight)',
              }}>
                {tag.toUpperCase()} Heading
              </span>
              <code style={{
                fontSize: 'var(--text-sm)',
                color: 'var(--color-text-tertiary)',
                background: 'var(--color-bg-tertiary)',
                padding: 'var(--space-1) var(--space-2)',
                borderRadius: 'var(--radius-sm)',
              }}>
                {size} / {weight}
              </code>
            </div>
          ))}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-4)', alignItems: 'center' }}>
            <p style={{ maxWidth: '500px' }}>
              Body text at <code>var(--text-base)</code> (16px) with line-height <code>var(--leading-normal)</code> (1.5).
              Secondary text uses <code>var(--color-text-secondary)</code>.
            </p>
            <code style={{ color: 'var(--color-accent-text)', background: 'var(--color-accent-subtle)' }}>
              Monospace: var(--font-mono)
            </code>
          </div>
        </div>
      </section>

      {/* Spacing */}
      <section style={{ marginBottom: 'var(--space-16)' }}>
        <h2 style={{ marginBottom: 'var(--space-6)' }}>Spacing Scale (4px base)</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
          {[
            { token: 'space-0', value: '0' },
            { token: 'space-1', value: '4px' },
            { token: 'space-2', value: '8px' },
            { token: 'space-3', value: '12px' },
            { token: 'space-4', value: '16px' },
            { token: 'space-5', value: '20px' },
            { token: 'space-6', value: '24px' },
            { token: 'space-8', value: '32px' },
            { token: 'space-10', value: '40px' },
            { token: 'space-12', value: '48px' },
            { token: 'space-16', value: '64px' },
          ].map(({ token, value }) => (
            <div key={token} style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-4)' }}>
              <code style={{
                minWidth: '100px',
                fontSize: 'var(--text-sm)',
                color: 'var(--color-text-tertiary)',
                background: 'var(--color-bg-tertiary)',
                padding: 'var(--space-1) var(--space-2)',
                borderRadius: 'var(--radius-sm)',
              }}>
                var(--{token})
              </code>
              <div style={{
                height: '8px',
                background: 'var(--color-accent)',
                borderRadius: 'var(--radius-full)',
                flex: 1,
                maxWidth: '400px',
              }} />
              <span style={{
                fontSize: 'var(--text-sm)',
                color: 'var(--color-text-secondary)',
                fontFamily: 'var(--font-mono)',
                minWidth: '50px',
              }}>
                {value}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Shadows */}
      <section style={{ marginBottom: 'var(--space-16)' }}>
        <h2 style={{ marginBottom: 'var(--space-6)' }}>Shadows</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 'var(--space-6)' }}>
          {[
            { token: 'shadow-xs', label: 'xs' },
            { token: 'shadow-sm', label: 'sm' },
            { token: 'shadow-md', label: 'md' },
            { token: 'shadow-lg', label: 'lg' },
            { token: 'shadow-xl', label: 'xl' },
            { token: 'shadow-2xl', label: '2xl' },
          ].map(({ token, label }) => (
            <div key={token} style={{ textAlign: 'center' }}>
              <div style={{
                width: '100%',
                aspectRatio: '1',
                background: 'var(--color-surface)',
                borderRadius: 'var(--radius-lg)',
                boxShadow: `var(--${token})`,
                border: '1px solid var(--color-border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
                <code style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-tertiary)' }}>{label}</code>
              </div>
              <code style={{
                display: 'block',
                marginTop: 'var(--space-2)',
                fontSize: 'var(--text-xs)',
                color: 'var(--color-text-tertiary)',
              }}>
                var(--{token})
              </code>
            </div>
          ))}
        </div>
      </section>

      {/* Border Radius */}
      <section style={{ marginBottom: 'var(--space-16)' }}>
        <h2 style={{ marginBottom: 'var(--space-6)' }}>Border Radius</h2>
        <div style={{ display: 'flex', gap: 'var(--space-4)', flexWrap: 'wrap' }}>
          {[
            { token: 'radius-none', label: 'none' },
            { token: 'radius-sm', label: 'sm (4px)' },
            { token: 'radius-md', label: 'md (8px)' },
            { token: 'radius-lg', label: 'lg (12px)' },
            { token: 'radius-xl', label: 'xl (16px)' },
            { token: 'radius-2xl', label: '2xl (24px)' },
            { token: 'radius-full', label: 'full' },
          ].map(({ token, label }) => (
            <div key={token} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--space-2)' }}>
              <div style={{
                width: '80px',
                height: '80px',
                background: 'var(--color-accent-subtle)',
                border: '2px solid var(--color-accent)',
                borderRadius: `var(--${token})`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
                <code style={{ color: 'var(--color-accent-text)', fontSize: 'var(--text-xs)' }}>{label}</code>
              </div>
              <code style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-tertiary)' }}>
                var(--{token})
              </code>
            </div>
          ))}
        </div>
      </section>

      {/* Interactive Elements */}
      <section style={{ marginBottom: 'var(--space-16)' }}>
        <h2 style={{ marginBottom: 'var(--space-6)' }}>Interactive Elements</h2>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-4)', alignItems: 'center' }}>
          <button style={{
            padding: 'var(--space-3) var(--space-6)',
            background: 'var(--color-accent)',
            color: 'white',
            borderRadius: 'var(--radius-md)',
            fontWeight: 'var(--font-medium)',
            fontSize: 'var(--text-sm)',
          }}>
            Primary
          </button>
          <button style={{
            padding: 'var(--space-3) var(--space-6)',
            background: 'var(--color-surface)',
            color: 'var(--color-text-primary)',
            border: '1px solid var(--color-border)',
            borderRadius: 'var(--radius-md)',
            fontWeight: 'var(--font-medium)',
            fontSize: 'var(--text-sm)',
          }}>
            Secondary
          </button>
          <button style={{
            padding: 'var(--space-3) var(--space-6)',
            background: 'var(--color-accent-subtle)',
            color: 'var(--color-accent-text)',
            borderRadius: 'var(--radius-md)',
            fontWeight: 'var(--font-medium)',
            fontSize: 'var(--text-sm)',
          }}>
            Accent
          </button>
          <button style={{
            padding: 'var(--space-3) var(--space-6)',
            background: 'var(--color-bg-tertiary)',
            color: 'var(--color-text-tertiary)',
            borderRadius: 'var(--radius-md)',
            fontWeight: 'var(--font-medium)',
            fontSize: 'var(--text-sm)',
          }}
          disabled>
            Disabled
          </button>
        </div>
        <div style={{ marginTop: 'var(--space-6)', display: 'flex', flexWrap: 'wrap', gap: 'var(--space-4)', alignItems: 'center' }}>
          <input type="text" placeholder="Text input" style={{ width: '200px' }} />
          <input type="text" placeholder="Disabled" disabled style={{ width: '200px' }} />
          <select style={{ width: '200px' }}>
            <option>Select option</option>
            <option>Option 1</option>
            <option>Option 2</option>
          </select>
        </div>
      </section>

      {/* Cards */}
      <section>
        <h2 style={{ marginBottom: 'var(--space-6)' }}>Card Examples</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 'var(--space-6)' }}>
          <div style={{
            background: 'var(--color-surface)',
            border: '1px solid var(--color-surface-border)',
            borderRadius: 'var(--radius-lg)',
            padding: 'var(--space-6)',
            boxShadow: 'var(--shadow-sm)',
            transition: 'box-shadow var(--transition-normal), transform var(--transition-normal)',
          }}>
            <h3 style={{ marginBottom: 'var(--space-2)' }}>Tournament Card</h3>
            <p style={{ color: 'var(--color-text-secondary)', marginBottom: 'var(--space-4)' }}>
              Box Cricket Championship 2024
            </p>
            <div style={{ display: 'flex', gap: 'var(--space-4)', fontSize: 'var(--text-sm)' }}>
              <span style={{ color: 'var(--color-accent-text)', background: 'var(--color-accent-subtle)', padding: 'var(--space-1) var(--space-2)', borderRadius: 'var(--radius-full)' }}>
                Live
              </span>
              <span style={{ color: 'var(--color-text-tertiary)' }}>8 teams · 120 players</span>
            </div>
          </div>
          <div style={{
            background: 'var(--color-surface)',
            border: '1px solid var(--color-surface-border)',
            borderRadius: 'var(--radius-lg)',
            padding: 'var(--space-6)',
            boxShadow: 'var(--shadow-sm)',
          }}>
            <h3 style={{ marginBottom: 'var(--space-2)' }}>Player Card</h3>
            <p style={{ color: 'var(--color-text-secondary)', marginBottom: 'var(--space-4)' }}>
              Rahul Sharma — All-rounder
            </p>
            <div style={{ display: 'flex', gap: 'var(--space-4)', fontSize: 'var(--text-sm)' }}>
              <span style={{ color: 'var(--color-success-text)', background: 'var(--color-success-bg)', padding: 'var(--space-1) var(--space-2)', borderRadius: 'var(--radius-full)' }}>
                Available
              </span>
              <span style={{ color: 'var(--color-text-tertiary)' }}>Base: ₹50,000</span>
            </div>
          </div>
          <div style={{
            background: 'var(--color-surface)',
            border: '1px solid var(--color-surface-border)',
            borderRadius: 'var(--radius-lg)',
            padding: 'var(--space-6)',
            boxShadow: 'var(--shadow-sm)',
          }}>
            <h3 style={{ marginBottom: 'var(--space-2)' }}>Team Purse</h3>
            <div style={{ fontSize: 'var(--text-4xl)', fontWeight: 'var(--font-bold)', fontFamily: 'var(--font-display)', color: 'var(--color-accent)', lineHeight: 'var(--leading-tight)' }}>
              ₹42,50,000
            </div>
            <p style={{ color: 'var(--color-text-tertiary)', fontSize: 'var(--text-sm)' }}>
              7 players remaining
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

export default App;