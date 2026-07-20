import { useState, useEffect, useCallback } from 'react'
import './App.css'

function App() {
  // --- Tab state ---
  const [activeTab, setActiveTab] = useState('login')

  // --- Banner state ---
  const [banner, setBanner] = useState({ text: '', kind: '' })

  // --- Dashboard state ---
  const [signedIn, setSignedIn] = useState(false)
  const [account, setAccount] = useState(null)
  const [acctCount, setAcctCount] = useState(0)

  // --- Login form state ---
  const [liEmail, setLiEmail] = useState('')
  const [liPass, setLiPass] = useState('')
  const [liErrors, setLiErrors] = useState({ email: '', pass: '' })

  // --- Signup form state ---
  const [suName, setSuName] = useState('')
  const [suEmail, setSuEmail] = useState('')
  const [suPass, setSuPass] = useState('')
  const [suConfirm, setSuConfirm] = useState('')
  const [suErrors, setSuErrors] = useState({ name: '', email: '', pass: '', confirm: '' })

  // --- Password visibility ---
  const [showPass, setShowPass] = useState({ li: false, su: false, confirm: false })

  // --- Loading states ---
  const [loginLoading, setLoginLoading] = useState(false)
  const [signupLoading, setSignupLoading] = useState(false)

  // --- Password strength ---
  const [strength, setStrength] = useState({ pct: 0, color: '#D97757' })

  // --- localStorage fallback ---
  const memoryStore = {}
  let hasLocalStorage = true
  try {
    const t = '__pk_test__'
    localStorage.setItem(t, '1')
    localStorage.removeItem(t)
  } catch (e) {
    hasLocalStorage = false
  }

  const storeGet = useCallback((key) => {
    if (hasLocalStorage) return localStorage.getItem(key)
    return Object.prototype.hasOwnProperty.call(memoryStore, key) ? memoryStore[key] : null
  }, [hasLocalStorage, memoryStore])

  const storeSet = useCallback((key, value) => {
    if (hasLocalStorage) { localStorage.setItem(key, value); return }
    memoryStore[key] = value
  }, [hasLocalStorage, memoryStore])

  const storeKeys = useCallback((prefix) => {
    if (hasLocalStorage) {
      return Object.keys(localStorage).filter(k => k.startsWith(prefix))
    }
    return Object.keys(memoryStore).filter(k => k.startsWith(prefix))
  }, [hasLocalStorage, memoryStore])

  // --- Helper functions ---
  const emailValid = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)

  const sha256 = async (str) => {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str))
    return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('')
  }

  const strengthScore = (v) => {
    let s = 0
    if (v.length >= 8) s++
    if (v.length >= 12) s++
    if (/[A-Z]/.test(v) && /[a-z]/.test(v)) s++
    if (/[0-9]/.test(v)) s++
    if (/[^A-Za-z0-9]/.test(v)) s++
    return s
  }

  const getAccount = async (email) => {
    const raw = storeGet('account:' + email.toLowerCase())
    return raw ? JSON.parse(raw) : null
  }

  const setAccountHelper = async (email, data) => {
    storeSet('account:' + email.toLowerCase(), JSON.stringify(data))
  }

  const refreshCount = useCallback(() => {
    const keys = storeKeys('account:')
    setAcctCount(keys.length)
  }, [storeKeys])

  useEffect(() => {
    refreshCount()
    if (!hasLocalStorage) {
      setBanner({ text: 'Your browser is blocking local storage, so accounts will only last for this tab session.', kind: 'err' })
    }
  }, [])

  const formatDate = (iso) => {
    const d = new Date(iso)
    return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) +
      ' · ' + d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
  }

  const signOut = () => {
    setSignedIn(false)
    setAccount(null)
    setActiveTab('login')
    setBanner({ text: '', kind: '' })
  }

  const handleSignup = async (e) => {
    e.preventDefault()
    setBanner({ text: '', kind: '' })
    const errs = { name: '', email: '', pass: '', confirm: '' }
    let ok = true

    if (suName.trim().length < 2) { errs.name = 'Enter your full name.'; ok = false }
    if (!emailValid(suEmail.trim())) { errs.email = 'Enter a valid email address.'; ok = false }
    if (suPass.length < 8) { errs.pass = 'Use at least 8 characters.'; ok = false }
    if (suConfirm !== suPass || suConfirm.length === 0) { errs.confirm = 'Passwords don\u2019t match.'; ok = false }

    setSuErrors(errs)
    if (!ok) return

    setSignupLoading(true)
    try {
      const existing = await getAccount(suEmail.trim())
      if (existing) {
        setSuErrors(prev => ({ ...prev, email: 'That email is already registered.' }))
        return
      }

      const passwordHash = await sha256(suPass)
      const record = {
        name: suName.trim(),
        email: suEmail.trim(),
        passwordHash,
        createdAt: new Date().toISOString(),
        lastLogin: new Date().toISOString()
      }
      await setAccountHelper(suEmail.trim(), record)
      refreshCount()

      setBanner({ text: 'Account created. Signing you in\u2026', kind: 'ok' })
      setTimeout(() => {
        setAccount(record)
        setSignedIn(true)
        setBanner({ text: '', kind: '' })
        setSuName(''); setSuEmail(''); setSuPass(''); setSuConfirm('')
        setStrength({ pct: 0, color: '#D97757' })
        setSuErrors({ name: '', email: '', pass: '', confirm: '' })
      }, 500)
    } catch (err) {
      setBanner({ text: 'Something went wrong creating your account. Please try again.', kind: 'err' })
    } finally {
      setSignupLoading(false)
    }
  }

  const handleLogin = async (e) => {
    e.preventDefault()
    setBanner({ text: '', kind: '' })
    const errs = { email: '', pass: '' }
    let ok = true

    if (!emailValid(liEmail.trim())) { errs.email = 'Enter a valid email address.'; ok = false }
    if (liPass.length === 0) { errs.pass = 'Enter your password.'; ok = false }

    setLiErrors(errs)
    if (!ok) return

    setLoginLoading(true)
    try {
      const acct = await getAccount(liEmail.trim())
      if (!acct) {
        setBanner({ text: 'No account found for that email.', kind: 'err' })
        return
      }
      const hash = await sha256(liPass)
      if (hash !== acct.passwordHash) {
        setBanner({ text: 'Incorrect password. Try again.', kind: 'err' })
        return
      }

      acct.lastLogin = new Date().toISOString()
      await setAccountHelper(liEmail.trim(), acct)
      setAccount(acct)
      setSignedIn(true)
      setLiEmail(''); setLiPass('')
      setLiErrors({ email: '', pass: '' })
      setBanner({ text: '', kind: '' })
    } catch (err) {
      setBanner({ text: 'Something went wrong signing you in. Please try again.', kind: 'err' })
    } finally {
      setLoginLoading(false)
    }
  }

  const handleStrengthChange = (value) => {
    setSuPass(value)
    const s = strengthScore(value)
    const pct = Math.min(100, (s / 5) * 100)
    const color = s <= 1 ? '#D97757' : s <= 3 ? '#C9A15A' : '#6FAE8C'
    setStrength({ pct, color })
  }

  const togglePassword = (field) => {
    setShowPass(prev => ({ ...prev, [field]: !prev[field] }))
  }

  // --- Determine session state text ---
  const sessionState = signedIn && account ? account.email : 'not signed in'
  const ledgerSuffix = acctCount === 1 ? '' : 's'

  return (
    <div className="stage">
      {/* ---- LEFT: identity panel ---- */}
      <div className="side">
        <div className="mark">
          <svg viewBox="0 0 24 24" fill="none" stroke="#C9A15A" strokeWidth="1.4">
            <circle cx="12" cy="8" r="4.4" />
            <path d="M12 12.4 12 20 M9.2 16.5 14.8 16.5 M9.6 18.2 14.4 18.2" />
          </svg>
          <span>Passkeep</span>
        </div>
        <div className="quote">
          Every account starts as <em>a promise</em> — that what&apos;s yours stays yours.
        </div>
        <div className="ledger">
          <div className="row"><span>Storage</span><span>{acctCount} account{ledgerSuffix} on file</span></div>
          <div className="row"><span>Hashing</span><span>SHA-256, client-side</span></div>
          <div className="row"><span>Session</span><span>{sessionState}</span></div>
        </div>
      </div>

      {/* ---- RIGHT: form panel ---- */}
      <div className="panel">
        {!signedIn ? (
          <div id="authView">
            <div className="tabs">
              <button
                className={'tab' + (activeTab === 'login' ? ' active' : '')}
                onClick={() => setActiveTab('login')}
              >
                Sign in
              </button>
              <button
                className={'tab' + (activeTab === 'signup' ? ' active' : '')}
                onClick={() => setActiveTab('signup')}
              >
                Create account
              </button>
            </div>

            {/* Banner */}
            {banner.text && (
              <div className={'banner show ' + banner.kind}>{banner.text}</div>
            )}

            {/* LOGIN FORM */}
            <form
              className={'active'}
              style={{ display: activeTab === 'login' ? 'flex' : 'none' }}
              onSubmit={handleLogin}
              noValidate
            >
              <h1>Welcome back</h1>
              <p className="sub">Sign in with the email and password you registered.</p>

              <div className={'field' + (liErrors.email ? ' invalid' : '')}>
                <label htmlFor="li-email">Email</label>
                <input
                  id="li-email"
                  type="email"
                  placeholder="name@company.com"
                  autoComplete="username"
                  value={liEmail}
                  onChange={(e) => { setLiEmail(e.target.value); setLiErrors(prev => ({ ...prev, email: '' })); setBanner({ text: '', kind: '' }) }}
                />
                <div className="hint">{liErrors.email}</div>
              </div>

              <div className={'field' + (liErrors.pass ? ' invalid' : '')}>
                <label htmlFor="li-pass">Password</label>
                <div className="input-wrap">
                  <input
                    id="li-pass"
                    type={showPass.li ? 'text' : 'password'}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    value={liPass}
                    onChange={(e) => { setLiPass(e.target.value); setLiErrors(prev => ({ ...prev, pass: '' })) }}
                  />
                  <button type="button" className="toggle-eye" onClick={() => togglePassword('li')}>
                    {showPass.li ? 'Hide' : 'Show'}
                  </button>
                </div>
                <div className="hint">{liErrors.pass}</div>
              </div>

              <button type="submit" className="submit" disabled={loginLoading}>
                {loginLoading ? <><span className="spinner"></span>Signing in\u2026</> : 'Sign in'}
              </button>

              <div className="switch-line">
                No account yet? <a onClick={() => setActiveTab('signup')}>Create one</a>
              </div>
            </form>

            {/* SIGNUP FORM */}
            <form
              style={{ display: activeTab === 'signup' ? 'flex' : 'none' }}
              onSubmit={handleSignup}
              noValidate
            >
              <h1>Create your account</h1>
              <p className="sub">Takes about fifteen seconds. Nothing leaves your browser.</p>

              <div className={'field' + (suErrors.name ? ' invalid' : '')}>
                <label htmlFor="su-name">Full name</label>
                <input
                  id="su-name"
                  type="text"
                  placeholder="Jordan Ellis"
                  autoComplete="name"
                  value={suName}
                  onChange={(e) => { setSuName(e.target.value); setSuErrors(prev => ({ ...prev, name: '' })) }}
                />
                <div className="hint">{suErrors.name}</div>
              </div>

              <div className={'field' + (suErrors.email ? ' invalid' : '')}>
                <label htmlFor="su-email">Email</label>
                <input
                  id="su-email"
                  type="email"
                  placeholder="name@company.com"
                  autoComplete="username"
                  value={suEmail}
                  onChange={(e) => { setSuEmail(e.target.value); setSuErrors(prev => ({ ...prev, email: '' })) }}
                />
                <div className="hint">{suErrors.email}</div>
              </div>

              <div className={'field' + (suErrors.pass ? ' invalid' : '')}>
                <label htmlFor="su-pass">Password</label>
                <div className="input-wrap">
                  <input
                    id="su-pass"
                    type={showPass.su ? 'text' : 'password'}
                    placeholder="At least 8 characters"
                    autoComplete="new-password"
                    value={suPass}
                    onChange={(e) => handleStrengthChange(e.target.value)}
                  />
                  <button type="button" className="toggle-eye" onClick={() => togglePassword('su')}>
                    {showPass.su ? 'Hide' : 'Show'}
                  </button>
                </div>
                <div className="strength"><i style={{ width: strength.pct + '%', background: strength.color }}></i></div>
                <div className="hint">{suErrors.pass}</div>
              </div>

              <div className={'field' + (suErrors.confirm ? ' invalid' : '')}>
                <label htmlFor="su-confirm">Confirm password</label>
                <div className="input-wrap">
                  <input
                    id="su-confirm"
                    type={showPass.confirm ? 'text' : 'password'}
                    placeholder="Re-enter your password"
                    autoComplete="new-password"
                    value={suConfirm}
                    onChange={(e) => { setSuConfirm(e.target.value); setSuErrors(prev => ({ ...prev, confirm: '' })) }}
                  />
                  <button type="button" className="toggle-eye" onClick={() => togglePassword('confirm')}>
                    {showPass.confirm ? 'Hide' : 'Show'}
                  </button>
                </div>
                <div className="hint">{suErrors.confirm}</div>
              </div>

              <button type="submit" className="submit" disabled={signupLoading}>
                {signupLoading ? <><span className="spinner"></span>Creating\u2026</> : 'Create account'}
              </button>

              <div className="switch-line">
                Already have an account? <a onClick={() => setActiveTab('login')}>Sign in</a>
              </div>
            </form>
          </div>
        ) : (
          /* DASHBOARD */
          <div className="dash active">
            <div className="stamp">Signed in</div>
            <div className="panel-title">
              <h1>Welcome, {account?.name?.split(' ')[0]}</h1>
              <p className="sub">You&apos;re signed in to Passkeep.</p>
            </div>
            <div className="dash-card">
              <div className="r"><span>Account</span><span>{account?.email}</span></div>
              <div className="r"><span>Registered</span><span>{account?.createdAt ? formatDate(account.createdAt) : '—'}</span></div>
              <div className="r"><span>Last sign in</span><span>{account?.lastLogin ? formatDate(account.lastLogin) : '—'}</span></div>
            </div>
            <button className="logout" onClick={signOut}>Sign out</button>
          </div>
        )}
      </div>
    </div>
  )
}

export default App
